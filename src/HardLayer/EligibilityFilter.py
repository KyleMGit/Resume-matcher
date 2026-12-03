import HardLayer.ProjectGate as ProjectGate
import HardLayer.ResumeGate as ResumeGate
import HardLayer.GateRules as GateRules

# The hard layer: the two gates combined into one yes-or-no answer for a
# (project, resume) pair, with the reason.
#
# Where it sits. The system is two retrieval models in a row (Unit 3 slide 65):
#
#     hard layer   exact match   a resume is in or out            (this class)
#     soft layer   best match    the resumes that are in, ranked  (BM25, embeddings)
#
# Unit 4 slides 58-61 use the same arrangement to make ranking cheaper: first find a
# small set of contenders with a Boolean condition, then rank only those. The lecture
# notes call it Boolean retrieval coming back as a candidate filter. Here the filter is
# not about speed. It encodes a requirement that ranking alone cannot guarantee: a
# resume about clinical nursing shares many words with a clinical grant, and BM25
# would rank it highly. The hard layer is what keeps it out.
#
# It filters at query time. No resume is ever deleted from the collection because it
# fails. All 2,483 stay indexed; the filter decides which of them a given project may
# be ranked against. That keeps the collection at its full size, and it means the
# thresholds can be changed without rebuilding anything.
#
# Every answer carries a reason code, never a bare False:
#
#     PASS                        eligible
#     PASS_DEGREE_UNKNOWN         default mode only: no degree found, allowed to rank
#     PASS_SKILL_EVIDENCE         lenient mode only: no STEM degree, three or more tools
#     PROJECT_NOT_COMPUTATIONAL   the grant fails gate 1, so nothing is ranked for it
#     RESUME_NO_STEM_DEGREE       degree found, but no computational field detected
#     RESUME_NO_DEGREE_FOUND      no degree found in strict mode, or no assessment

DEFAULT_MODE = ResumeGate.DEFAULT_MODE

class EligibilityFilter:

    def __init__(self, mode=DEFAULT_MODE, minProjectSignals=1):
        self.projectGate = ProjectGate.ProjectGate(minProjectSignals)
        self.resumeGate = ResumeGate.ResumeGate(mode)

    def isEligible(self, projectRecord, resumeRecord):
        # Return [True, "PASS"] or [False, reasonCode] for one pair.
        # Both records are the stored ones, each carrying its gate assessment under
        # the key "hard_layer", so nothing is re-read or re-matched here.
        #
        # Gate 1 is checked first: if the grant has no computational need there is
        # no point looking at the resume.
        if not self.projectGate.passes(projectRecord.get("hard_layer", {})):
            return [False, GateRules.PROJECT_NOT_COMPUTATIONAL]
        assessment = resumeRecord.get("hard_layer", {})
        return [self.resumeGate.passes(assessment), self.resumeGate.reason(assessment)]
