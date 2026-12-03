import json
import re

import Classes.Path as Path

# Reads the resume collection one document at a time.
#
# Same contract as TrectextCollection and TrecwebCollection in Assignment 1:
# nextDocument() returns [docNo, content] for one document, and None when the
# collection is exhausted. Only one document is ever held in memory.
#
# The collection file is the cleaned store written by clean_resumes.py: one JSON
# record per line, already PII-scrubbed and lowercased.

# The PII scrubber leaves a marker where it removed something: [email], [phone],
# [url], [ssn], [address], [zip], [name], [dob], [personal]. They tell a human reader that text was
# removed. They are not words the candidate wrote, so they must not become index terms.
PLACEHOLDER = re.compile(r'\[(?:email|phone|url|ssn|address|zip|name|dob|personal)\]', re.IGNORECASE)


class ResumeCollection:

    def __init__(self):
        # 1. Open the cleaned resume store.
        # 2. Make preparation for function nextDocument().
        # NT: the file is read line by line, never loaded whole.
        self.file = open(Path.DataResumeDir, 'r', encoding='utf8')

    def _strip_placeholders(self, s):
        # Remove the PII markers before the text is tokenized.
        # This is part of document reading, the same place _strip_html sat in
        # Assignment 1: deciding what the content of a document is happens here,
        # not in the tokenizer. Each marker is replaced with a space so the words
        # on either side of it do not merge.
        return PLACEHOLDER.sub(' ', s)

    def nextDocument(self):
        # 1. When called, this API processes one resume, and returns its id and content.
        # 2. When no resume is left, return None, and close the file.
        for line in self.file:                  # resumes where the last call stopped
            line = line.strip()
            if not line:
                continue
            record = json.loads(line)
            return [record["id"], self._strip_placeholders(record["text"])]

        self.file.close()
        return None     # None rather than ["", ""], as in Assignment 1
