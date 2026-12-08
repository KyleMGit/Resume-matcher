"""The text of a file someone uploads, so it can be read the way pasted text is.

Plain text and Word (.docx) need nothing beyond Python. PDF needs the pypdf package;
where it is not installed, the person is told to paste the text instead. Nothing is kept.
"""

import base64
import binascii
import io
import zipfile
from xml.etree import ElementTree

MAX_FILE = 4_000_000            # bytes of the file itself
MAX_XML = 20_000_000            # bytes of a Word file's document once unzipped
MAX_PAGES = 30
WORD = '{http://schemas.openxmlformats.org/wordprocessingml/2006/main}'


def _plain(raw):
    for bom, encoding in ((b'\xef\xbb\xbf', 'utf-8-sig'), (b'\xff\xfe', 'utf-16'), (b'\xfe\xff', 'utf-16')):
        if raw.startswith(bom):
            return raw.decode(encoding, 'replace')
    if b'\x00' in raw[:4000]:
        raise ValueError('That file is not text. Upload a .pdf, .docx or .txt file, or paste the text.')
    return raw.decode('utf-8', 'replace')


def _word(raw):
    try:
        with zipfile.ZipFile(io.BytesIO(raw)) as archive:
            if archive.getinfo('word/document.xml').file_size > MAX_XML:
                raise ValueError('That Word file is too large to read.')
            root = ElementTree.fromstring(archive.read('word/document.xml'))
    except (zipfile.BadZipFile, KeyError, ElementTree.ParseError):
        raise ValueError('That Word file could not be read. Save it as .docx again, or paste the text.')
    lines = []
    for paragraph in root.iter(WORD + 'p'):
        parts = []
        for node in paragraph.iter():
            if node.tag == WORD + 't':
                parts.append(node.text or '')
            elif node.tag == WORD + 'tab':
                parts.append('\t')
            elif node.tag in (WORD + 'br', WORD + 'cr'):
                parts.append('\n')
        lines.append(''.join(parts))
    return '\n'.join(lines)


def _pdf(raw):
    try:
        from pypdf import PdfReader
    except ImportError:
        raise ValueError('This copy cannot read PDF files yet. Upload a .docx or .txt file, or paste the text.')
    try:
        pages = [page.extract_text() or '' for page in PdfReader(io.BytesIO(raw)).pages[:MAX_PAGES]]
    except Exception:
        raise ValueError('That PDF could not be read. Paste the text instead.')
    return '\n\n'.join(pages)


def read(name, data):
    """name is the file's name; data is its bytes in base64. Returns the text and what kind of file it was."""
    try:
        raw = base64.b64decode(data, validate=True)
    except (binascii.Error, ValueError):
        raise ValueError('That file did not arrive whole. Try again.')
    if not raw:
        raise ValueError('That file is empty.')
    if len(raw) > MAX_FILE:
        raise ValueError('That file is too large (4 MB at most).')
    ending = name.rsplit('.', 1)[-1].lower() if '.' in name else ''
    if raw.startswith(b'%PDF') or ending == 'pdf':
        kind, text = 'pdf', _pdf(raw)
    elif ending == 'docx' or (raw.startswith(b'PK') and ending not in ('txt', 'md', 'text')):
        kind, text = 'docx', _word(raw)
    elif ending in ('txt', 'md', 'text', ''):
        kind, text = 'text', _plain(raw)
    else:
        raise ValueError('Only .pdf, .docx and .txt files can be read. Paste the text instead.')
    text = text.replace('\r\n', '\n').replace('\r', '\n').strip()
    if not text:
        raise ValueError('No text was found in that file. If it is a scan, paste the text instead.')
    return {'name': name[:120], 'kind': kind, 'text': text[:200_000], 'words': len(text.split())}
