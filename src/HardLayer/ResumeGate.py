import HardLayer.GateRules as GateRules

# Gate 2 of the hard layer: does this resume state a degree in a computational STEM
# field? This is the "education field requirement" agreed in the team meeting.
#
# What it is, in course terms. A fielded proximity query, answered exactly.
#
#   Field. A resume is not one undivided text; it has sections. Unit 2 slide 63 calls
#   a span inside a document an extent ("Body, Title; useful for documents with
#   fields"). The gate looks only inside the education extent, because the word
#   "engineering" in a job description says nothing about a degree.
#
#   Proximity. Inside that extent it asks for a degree word (bachelor, b.s., master,
#   ph.d., associate ...) and a field word (computer science, engineering,
#   statistics ...) close together. That is the window operator of Unit 2 slide 68
#   (#UWn: at most n apart), which is why "bachelor of science : computer science"
#   passes and a resume with "bachelor of arts : marketing" in one place and
#   "engineering" three lines later does not. One change the audit forced: the window
#   is not the same size both ways. The field may follow the degree word by up to 120
#   characters and precede it by 45 ("electrical engineering bsee"). Looking 120 back
#   paired a degree with a field from the entry above it.
#
#   What the operator cannot know is what a nearby word is doing there. So two guards
#   sit on top of it. A degree word that is not a degree ("ms office", "scrum master")
#   is skipped. A field word that belongs to a course, a certificate, a minor or an
#   exam is not taken for the degree's field.
#
# Finding the extent is the hard part. Resume text has no markup, so the education
# section is located by its heading. The first version took the first place the word
# "education" appeared, which is often job text ("general education elementary school
# students"). It now takes the heading that is actually followed by a degree. That one
# change moved the number of passing resumes from 318 to 361. The audit then removed
# 19 that should not have passed and added 9 that should: 351.
#
# Three outcomes, each with a reason code:
#
#     PASS                     a degree paired with a computational STEM field      351
#     RESUME_NO_STEM_DEGREE    a degree is stated; no computing field detected   1,702
#     RESUME_NO_DEGREE_FOUND   no degree found at all                               430
#
# The field list was checked against the collection twice. Of the degree fields
# resumes state most often, the computational ones were counted from the start. The
# category report then found five computing fields written in words the list did not
# have (cybersecurity, computer networking systems and three more), now added. See
# data/reports/gate_report.json and category_report.json.
#
# This gate is pattern matching over text with no punctuation left in it, so it makes
# mistakes in both directions. audit_gate.py measures how many: on a blind sample of
# 100 resumes, 39 of the 40 it let through stated such a degree, and none of the 60 it
# kept out did. DESIGN.md has both rounds and what they do not prove.
#
# The degree and field tables and the matching live in HardLayer/GateRules.py (DEGREE_LEVELS,
# STEM_FIELDS, assess_resume). This class is the name the rest of the system calls
# them by.


DEFAULT_MODE = "allow_unknown"


class ResumeGate:

    def __init__(self, mode=DEFAULT_MODE):
        # Keep strict and lenient for comparison with the original gate audit.
        if mode not in (DEFAULT_MODE, "strict", "lenient"):
            raise ValueError("mode must be allow_unknown, strict or lenient")
        self.mode = mode

    def assess(self, content):
        # Return what the gate found in one resume: the degree levels and fields it
        # paired, the tools it saw, and the verdict with its reason code.
        return GateRules.assess_resume(content)

    def passes(self, assessment):
        # Return True if an assessment (from assess, or the one stored with the
        # resume record under "hard_layer") passes in this gate's mode.
        if self.mode == DEFAULT_MODE:
            return self.reason(assessment) in (GateRules.PASS, GateRules.PASS_DEGREE_UNKNOWN)
        return bool(assessment.get("eligible_" + self.mode))

    def reason(self, assessment):
        # Return the reason code for this gate's mode.
        if self.mode == DEFAULT_MODE:
            # Only an explicit stored assessment of no degree is allowed through.
            # A missing assessment is not evidence that the cleaner found no degree.
            reason = assessment.get("reason_strict")
            if reason == GateRules.RESUME_NO_DEGREE_FOUND:
                return GateRules.PASS_DEGREE_UNKNOWN
            return reason or GateRules.RESUME_NO_DEGREE_FOUND
        return assessment.get("reason_" + self.mode, GateRules.RESUME_NO_DEGREE_FOUND)
