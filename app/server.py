"""The web app. From the project root: python -B -m app.server [--port 8765]

Serves app/static and a small JSON API over app/engine.py.

Local (the default): listens on this machine only (127.0.0.1) and sends no cross-origin
headers, because the resume text it serves is scrubbed, not anonymous.

Hosted (--hosted, or RM_HOSTED=1): listens on every interface, behind a TLS-terminating
proxy, and answers nothing but the sign-in page until the shared password is given.
It needs RM_PASSWORD (12 characters or more) and RM_HOSTS (the host names it may answer
as, comma separated), and refuses to start without them. See app/DEPLOY.md.
"""
import argparse
import base64
import hmac
import importlib.util
import json
import mimetypes
import os
import re
import secrets
import sys
import threading
import time
import traceback
import webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse

from app import files
from app.engine import Engine, NotFound

STATIC = Path(__file__).resolve().parent / 'static'
ENGINE = None
READY = threading.Event()
FAILED = []

HOSTED = False
PASSWORD = b''
HOSTS = set()
SESSIONS = {}                    # token -> expiry time; in memory, so a restart signs everyone out
SESSION_SECONDS = 12 * 60 * 60
FAILURES = []                    # times of recent wrong passwords, across all visitors
MAX_FAILURES, FAILURE_WINDOW = 10, 5 * 60
GUARD = threading.Lock()
MAX_MATCHES = 200                # pasted descriptions kept by a hosted server
HOLDER = re.compile(r'[A-Za-z0-9_-]{8,64}')   # the shape of a browser's holder token
STARTED = secrets.token_hex(4)   # names this run of the server; pasted items do not outlive it

LOGIN_PAGE = """<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow"><title>Resume Matcher</title>
<style>
/*font*/
*, *::before, *::after { box-sizing: border-box; }
html { color-scheme: light; }
body { margin: 0; min-height: 100vh; background: #fff; color: #2b323c; font: 400 16px/1.5 "Hanken Grotesk", ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif; -webkit-font-smoothing: antialiased; }
main { max-width: 668px; margin: 0 auto; padding: 18vh 24px 72px; }
h1 { display: flex; align-items: center; gap: 14px; margin: 0; color: #12161c; font-size: 38px; font-weight: 600; line-height: 1.12; letter-spacing: -0.028em; }
h1 span { display: flex; flex: none; gap: 3px; width: 34px; height: 19px; } h1 i { flex: 1 1 0; background: #2563eb; } h1 i + i { flex-grow: 3; background: #dd5a06; }
p { margin: 14px 0 0; font-size: 18px; color: #5b6370; }
form { margin-top: 30px; padding-top: 24px; border-top: 1px solid #e4e7eb; }
p.err { max-width: 460px; margin: 0 0 18px; padding: 12px 14px 12px 42px; border-radius: 6px; background: #fdeeec url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23b42318' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3'/%3E%3Cpath d='M12 9v4'/%3E%3Cpath d='M12 17h.01'/%3E%3C/svg%3E") 14px 15px / 16px 16px no-repeat; color: #5c1a12; font-size: 16px; }
label { display: block; margin-bottom: 6px; color: #12161c; font-size: 14px; font-weight: 600; }
div { display: flex; gap: 10px; max-width: 460px; }
input { flex: 1; min-width: 0; height: 44px; padding: 0 12px; border: 1px solid #cfd4da; border-radius: 6px; background: #fff; color: #12161c; font: inherit; }
button { flex: none; height: 44px; padding: 0 20px; border: 1px solid #12161c; border-radius: 6px; background: #12161c; color: #fff; font: inherit; font-weight: 600; cursor: pointer; }
button:hover { background: #2b323c; border-color: #2b323c; }
:focus-visible { outline: 2px solid #2563eb; outline-offset: 2px; }
@media (max-width: 520px) { main { padding-top: 56px; } h1 { font-size: 30px; gap: 11px; } h1 span { width: 27px; height: 15px; } div { display: grid; max-width: none; } }
</style></head><body><main>
<h1><span aria-hidden="true"><i></i><i></i></span>Resume Matcher</h1>
<p>Ranks resumes against Pitt’s NIH research projects and shows why each one ranked where it did.</p>
<form method="post" action="/login">
<!--note-->
<label for="p">Password for the class demo</label>
<div><input id="p" name="password" type="password" autocomplete="current-password" required autofocus>
<button type="submit">Sign in</button></div>
</form></main></body></html>"""


def login_font():
    """The app's typeface, carried inside the sign-in page: before sign-in no other file is served."""
    if not hasattr(login_font, 'css'):
        try:
            data = base64.b64encode((STATIC / 'fonts' / 'hanken-grotesk-latin-wght-normal.woff2').read_bytes()).decode('ascii')
            login_font.css = '@font-face { font-family: "Hanken Grotesk"; src: url(data:font/woff2;base64,' + data + ') format("woff2"); font-weight: 100 900; }'
        except OSError:
            login_font.css = ''
    return login_font.css


def load():
    global ENGINE
    try:
        ENGINE = Engine()
        # Loads the encoder, so the first pasted text is not the slow one, and measures whether
        # this machine's encoder agrees with the stored vectors (the page says so when it does not).
        agreement = ENGINE.encoder_agreement()
        print(f'Encoder against the stored vectors on this machine: {agreement:.3f}', flush=True)
        READY.set()
        # The scores a pasted resume is placed against, so the first one does not wait for them.
        ENGINE._tables()
    except Exception as exc:        # shown to the person on the page, not swallowed
        FAILED.append(f'{type(exc).__name__}: {exc}')
        traceback.print_exc()


def locked_out():
    now = time.time()
    with GUARD:
        FAILURES[:] = [t for t in FAILURES if now - t < FAILURE_WINDOW]
        return len(FAILURES) >= MAX_FAILURES


class Handler(BaseHTTPRequestHandler):
    server_version = 'ResumeMatcher'

    def log_message(self, *args):
        pass

    def guard_headers(self):
        self.send_header('X-Content-Type-Options', 'nosniff')
        self.send_header('X-Frame-Options', 'DENY')
        # Not 'no-referrer': under that policy a browser sends the sign-in form with "Origin: null".
        self.send_header('Referrer-Policy', 'same-origin')
        if HOSTED:
            self.send_header('X-Robots-Tag', 'noindex, nofollow, noarchive')
            self.send_header('Strict-Transport-Security', 'max-age=31536000')
            self.send_header('Content-Security-Policy', "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; frame-ancestors 'none'; form-action 'self'; base-uri 'none'")

    def send_body(self, data, content_type, status=200, cache='no-store', extra=()):
        self.send_response(status)
        self.send_header('Content-Type', content_type)
        self.send_header('Content-Length', str(len(data)))
        self.send_header('Cache-Control', cache)
        self.guard_headers()
        for name, value in extra:
            self.send_header(name, value)
        self.end_headers()
        self.wfile.write(data)

    def send_json(self, body, status=200):
        # Every answer names this run of the server, so an open page can tell that it was restarted
        # (and so holds nothing the page added) without being reloaded.
        self.send_body(json.dumps(body).encode('utf-8'), 'application/json; charset=utf-8', status, extra=(('X-Started', STARTED),))

    def redirect(self, where, extra=()):
        self.send_response(303)
        self.send_header('Location', where)
        self.send_header('Content-Length', '0')
        self.send_header('Cache-Control', 'no-store')
        self.guard_headers()
        for name, value in extra:
            self.send_header(name, value)
        self.end_headers()

    def allowed_host(self):
        host = (self.headers.get('Host') or '').rsplit(':', 1)[0].lower()
        if host in (HOSTS if HOSTED else ('127.0.0.1', 'localhost')):
            return True
        self.send_json({'error': 'This app does not answer at that address.'}, 403)
        return False

    def same_origin(self):
        """A form or script on another site cannot post here."""
        origin = self.headers.get('Origin')
        if not origin:
            return True
        if origin == 'null':      # a page still open from before the policy changed; the browser's own word decides
            return self.headers.get('Sec-Fetch-Site') == 'same-origin'
        return (urlparse(origin).hostname or '').lower() in (HOSTS if HOSTED else ('127.0.0.1', 'localhost'))

    def signed_in(self):
        if not HOSTED:
            return True
        token = ''
        for part in (self.headers.get('Cookie') or '').split(';'):
            name, _, value = part.strip().partition('=')
            if name == 'rm_session':
                token = value
        now = time.time()
        with GUARD:
            for old in [t for t, until in SESSIONS.items() if until < now]:
                del SESSIONS[old]
            return bool(token) and token in SESSIONS

    def login_page(self, note='', status=200):
        page = LOGIN_PAGE.replace('<!--note-->', f'<p class="err" role="alert">{note}</p>' if note else '').replace('/*font*/', login_font())
        self.send_body(page.encode('utf-8'), 'text/html; charset=utf-8', status)

    def sign_in(self):
        if locked_out():
            return self.login_page('Too many wrong passwords. Try again in a few minutes.', 429)
        try:
            length = min(int(self.headers.get('Content-Length') or 0), 4_000)
            given = parse_qs(self.rfile.read(length).decode('utf-8', 'replace')).get('password', [''])[0]
        except ValueError:
            given = ''
        if not hmac.compare_digest(given.encode('utf-8'), PASSWORD):
            with GUARD:
                FAILURES.append(time.time())
            time.sleep(1)
            return self.login_page('That password is not right.', 401)
        token = secrets.token_urlsafe(32)
        with GUARD:
            SESSIONS[token] = time.time() + SESSION_SECONDS
        self.redirect('/', [('Set-Cookie', f'rm_session={token}; Path=/; Max-Age={SESSION_SECONDS}; HttpOnly; Secure; SameSite=Strict')])

    def sign_out(self):
        for part in (self.headers.get('Cookie') or '').split(';'):
            name, _, value = part.strip().partition('=')
            if name == 'rm_session':
                with GUARD:
                    SESSIONS.pop(value, None)
        self.redirect('/login', [('Set-Cookie', 'rm_session=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Strict')])

    def api(self, name, q, body=None):
        if FAILED:
            return self.send_json({'error': 'The ranking data did not load.' + ('' if HOSTED else ' ' + FAILED[0])}, 503)
        if name == 'status':
            return self.send_json({'ready': READY.is_set()})
        if not READY.is_set():
            return self.send_json({'error': 'Still loading the index and vectors.', 'loading': True}, 503)
        get = lambda key, default=None: q.get(key, [default])[0]
        # The browser's own random token, kept in its local storage. It says who holds a pasted item, so
        # that one person's Remove leaves the copy another person added. It is not a sign-in and grants nothing.
        holder = str((body or {}).get('holder') or get('holder') or '')
        holder = holder if HOLDER.fullmatch(holder) else ''
        try:
            if name == 'overview':
                # pdf: whether this copy can read PDF uploads, so the page offers only what it reads.
                return self.send_json(dict(ENGINE.overview(), hosted=HOSTED, pdf=importlib.util.find_spec('pypdf') is not None))
            if name == 'projects':
                return self.send_json(ENGINE.list_projects())
            if name == 'find':                              # the projects a typed query means, with the asker's own pasted ones
                return self.send_json(ENGINE.find(get('q', ''), [i for i in (get('mine') or '').split(',') if i][:60]))
            if name == 'subject':
                return self.send_json(ENGINE.subject(get('id')))
            if name == 'rank':
                return self.send_json(ENGINE.rank(get('id'), max(1, min(50, int(get('top', 5)))),
                                                  get('mode', 'allow_unknown'), float(get('w', 0.25)), get('include'), get('extra')))
            if name == 'fit':
                return self.send_json(ENGINE.fit(get('id'), max(1, min(50, int(get('top', 5)))),
                                                 get('mode', 'allow_unknown'), float(get('w', 0.25)), get('all') == '1'))
            if name == 'resume-read' and body is not None:
                return self.send_json(ENGINE.read_resume(str(body.get('text', ''))))
            if name == 'resume-add' and body is not None:
                return self.send_json(ENGINE.add_resume(str(body.get('text', '')), holder))
            if name == 'resume-remove' and body is not None:
                ENGINE.remove_resume(str(body.get('id', '')), holder)
                return self.send_json({})
            if name == 'resume':
                return self.send_json(ENGINE.resume(get('id'), get('subject'), get('mode', 'allow_unknown')))
            if name == 'passages':
                return self.send_json(ENGINE.passages(get('id'), get('subject')))
            if name == 'extract' and body is not None:      # an uploaded file's text; nothing is kept
                return self.send_json(files.read(str(body.get('name', '')), str(body.get('data', ''))))
            if name == 'mine':                              # which pasted items this server still holds
                return self.send_json(ENGINE.mine([i for i in (get('ids') or '').split(',') if i], holder))
            if name == 'match' and body is not None:
                if HOSTED and sum(1 for p in ENGINE.list_projects() if p.get('yours')) >= MAX_MATCHES:
                    return self.send_json({'error': 'This demo is holding as many pasted descriptions as it keeps. Ask for it to be restarted.'}, 400)
                return self.send_json(ENGINE.add_match(str(body.get('text', '')), holder))
            if name == 'read' and body is not None:
                return self.send_json(ENGINE.read(str(body.get('text', ''))))
            if name == 'match-remove' and body is not None:
                ENGINE.remove_match(str(body.get('id', '')), holder)
                return self.send_json({})
        except NotFound:
            return self.send_json({'error': 'Not found.', 'missing': True}, 404)
        except ValueError as exc:
            return self.send_json({'error': str(exc)}, 400)
        except Exception as exc:
            traceback.print_exc()
            return self.send_json({'error': 'Something went wrong on the server.' if HOSTED else f'{type(exc).__name__}: {exc}'}, 500)
        self.send_json({'error': 'Not found.'}, 404)

    def do_GET(self):
        url = urlparse(self.path)
        if HOSTED and url.path == '/healthz':        # for the host's health check; says nothing else
            return self.send_body(b'ok', 'text/plain')
        if not self.allowed_host():
            return
        if HOSTED and url.path == '/login':
            return self.redirect('/') if self.signed_in() else self.login_page()
        if HOSTED and url.path == '/robots.txt':
            return self.send_body(b'User-agent: *\nDisallow: /\n', 'text/plain')
        if not self.signed_in():
            if url.path.startswith('/api/'):
                return self.send_json({'error': 'Sign in first.', 'signin': True}, 401)
            return self.redirect('/login')
        if url.path.startswith('/api/'):
            return self.api(url.path[5:], parse_qs(url.query))
        target = (STATIC / (url.path.lstrip('/') or 'index.html')).resolve()
        if STATIC not in target.parents or not target.is_file():
            self.send_error(404)
            return
        self.send_body(target.read_bytes(), mimetypes.guess_type(target.name)[0] or 'application/octet-stream', cache='no-cache')

    def do_POST(self):
        if not self.allowed_host():
            return
        url = urlparse(self.path)
        if not self.same_origin():
            return self.send_json({'error': 'That request came from another site.'}, 403)
        if HOSTED and url.path == '/login':
            return self.sign_in()
        if HOSTED and url.path == '/logout':
            return self.sign_out()
        if not self.signed_in():
            return self.send_json({'error': 'Sign in first.', 'signin': True}, 401)
        # A JSON content type cannot be sent by another site's page without permission.
        if not url.path.startswith('/api/') or 'application/json' not in (self.headers.get('Content-Type') or ''):
            self.send_error(400)
            return
        try:
            length = int(self.headers.get('Content-Length') or 0)
            if url.path == '/api/extract':                  # a file in base64 is a third larger than the file
                if length > 6_000_000:
                    return self.send_json({'error': 'That file is too large (4 MB at most).'}, 413)
            else:
                length = min(length, 400_000)
            body = json.loads(self.rfile.read(length) or b'{}')
        except ValueError:
            return self.send_json({'error': 'Unreadable request.'}, 400)
        self.api(url.path[5:], {}, body if isinstance(body, dict) else {})


def main():
    global HOSTED, PASSWORD, HOSTS
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('--port', type=int, default=int(os.environ.get('PORT') or 8765))
    parser.add_argument('--no-browser', action='store_true')
    parser.add_argument('--hosted', action='store_true', default=os.environ.get('RM_HOSTED') == '1')
    args = parser.parse_args()
    if args.hosted:
        PASSWORD = (os.environ.get('RM_PASSWORD') or '').encode('utf-8')
        HOSTS = {h.strip().lower() for h in (os.environ.get('RM_HOSTS') or '').split(',') if h.strip()}
        if len(PASSWORD) < 12 or not HOSTS:
            sys.exit('Hosted mode needs RM_PASSWORD (12 characters or more) and RM_HOSTS (the host names to answer as). Not starting.')
        HOSTED = True
    threading.Thread(target=load, daemon=True).start()
    server = ThreadingHTTPServer(('0.0.0.0' if HOSTED else '127.0.0.1', args.port), Handler)
    if HOSTED:
        print(f'Resume Matcher, hosted, password required, on port {args.port} as {", ".join(sorted(HOSTS))}', flush=True)
    else:
        address = f'http://127.0.0.1:{args.port}/'
        print(f'Resume Matcher is at {address}  (Ctrl+C to stop)', flush=True)
        if not args.no_browser:
            webbrowser.open(address)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == '__main__':
    main()
