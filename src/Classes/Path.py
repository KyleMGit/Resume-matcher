# Addresses of all input and output files, under the names the Assignment 1 skeleton
# uses, so the Assignment 1 classes run here unchanged.
#
# Difference from Assignment 1: nothing here is an absolute path. Every address comes
# from config.py, which works them out from where the project folder is, so the project
# runs on any machine without editing. (The absolute paths were the first limitation
# listed in the Assignment 1 how-to.)

import config

# address of the stopword list (the 525-entry list provided with Assignment 1).
StopwordDir = str(config.DATA / "input" / "stopword.txt")

# address of the cleaned, PII-scrubbed resume collection (the documents).
DataResumeDir = str(config.RESUMES_JSONL)

# address of the cleaned project collection (the queries).
DataProjectDir = str(config.PROJECTS_JSONL)

# address of the generated resume index: dictionary, postings, document table, statistics.
IndexResumeDir = str(config.INDEX / "resumes") + "/"

# address of the reports written while building (corpus statistics, vocabulary overlap).
ReportDir = str(config.REPORTS) + "/"
