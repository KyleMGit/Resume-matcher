import re

# Rewrites a short list of computing tool names into single tokens BEFORE the text
# reaches the tokenizer.
#
# Why this exists. The Assignment 1 tokenizer defines a word as a run of letters and
# digits, and the Assignment 1 stopword list contains every single letter. Both are
# reasonable for news text. In this collection they erase the names of programming
# languages:
#
#     "c++"   -> token "c"        -> stopword, dropped
#     "c#"    -> token "c"        -> stopword, dropped
#     ".net"  -> token "net"      -> same term as a fishing net or net income
#     "r"     -> token "r"        -> stopword, dropped
#
# Measured on the resume collection: C++ appears in 64 resumes, C# in 38, .NET in 30,
# ASP.NET in 21, PL/SQL in 17, and R as a language in about 14. None of them could be
# matched by a query. For a system whose purpose is finding computing skills, those
# are not acceptable losses.
#
# What it does. Unit 2 slide 25 calls it normalizing common variants to "one
# authoritative token", and slide 43 calls the method dictionary lookup, noting it is
# "most effective in a limited domain". This is that: a fixed table, a limited domain.
# Because the rewrite happens when the text is read, before indexing, it is the
# precoordinate choice of slide 48 (the phrase is recognized at indexing time and
# enters the index as one term, the way "white house" becomes "white_house").
#
# It runs inside TermPipeline, so resumes and queries are rewritten identically. The
# Assignment 1 classes are not modified.
#
# The letter R is the hard case, because a lone "r" is usually not the language: it is
# an initial ("r. geneve"), "a/r" (accounts receivable) or "r&d". It is only rewritten
# where the surrounding words make the language reading safe: "r studio", "r
# programming", "r language", or an "r" standing as its own item in a list of tools.

# (pattern, replacement). Order matters: asp.net and vb.net must be tried before .net.
_TABLE = [
    (r'(?<![a-z0-9])c\+\+', ' cplusplus '),
    (r'(?<![a-z0-9])c#', ' csharp '),
    (r'(?<![a-z0-9])f#', ' fsharp '),
    (r'\basp\.net\b', ' aspnet '),
    (r'\bvb\.net\b', ' vbnet '),
    (r'(?<![a-z0-9])\.net\b', ' dotnet '),
    (r'\bnode\.?js\b', ' nodejs '),
    (r'\bpl/sql\b', ' plsql '),
    (r'\bt-sql\b', ' tsql '),
    (r'\bobjective-c\b', ' objectivec '),
    (r'\br\s?studio\b', ' rstudio '),
    (r'\br\s+(?=programming\b|language\b)', ' rlang '),
    # "r" as its own item in a list of tools: after a comma or and/in/using/with,
    # and followed by a comma, "and", a closing bracket, a semicolon or the end.
    (r'(?<=,)\s*r(?=\s*(?:,|\band\b|\)|;|$))', ' rlang '),
    (r'(?<=\band)\s+r(?=\s*(?:,|\)|;|$))', ' rlang '),
    (r'(?<=\bin)\s+r(?=\s*(?:,|\band\b|\)|;|$))', ' rlang '),
    (r'(?<=\bwith)\s+r(?=\s*(?:,|\band\b|\)|;|$))', ' rlang '),
    (r'(?<=\busing)\s+r(?=\s*(?:,|\band\b|\)|;|$))', ' rlang '),
]


class DomainTermNormalizer:

    def __init__(self):
        # Compile once. IGNORECASE because queries typed by a person are not lowercased yet.
        self.table = [(re.compile(pattern, re.IGNORECASE), replacement)
                      for pattern, replacement in _TABLE]
        self.rewrites = 0       # how many rewrites were made, for the build report

    def rewrite(self, content):
        # Return the text with each listed tool name replaced by its single token.
        for pattern, replacement in self.table:
            content, n = pattern.subn(replacement, content)
            self.rewrites += n
        return content
