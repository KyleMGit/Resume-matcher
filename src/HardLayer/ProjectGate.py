import HardLayer.GateRules as GateRules

# Gate 1 of the hard layer: does this grant describe a computational need?
#
# What it is, in course terms. An exact-match test, not a ranking (Unit 3 slide 65:
# exact match models versus best match models). The grant's title, abstract and
# thesaurus terms are checked against nine groups of phrases, each group standing for
# one kind of computational work:
#
#     machine_learning   statistics            informatics_data
#     nlp_ehr            imaging               omics_pipeline
#     modeling_simulation   software_engineering   signal_timeseries
#
# Within a group the phrases are alternatives (a Boolean OR: "machine learning" OR
# "deep learning" OR "neural network" ...). A grant passes when at least
# minProjectSignals of the nine groups match. That is the "soft conjunction" of
# Unit 4 slide 60: require k of the n conditions instead of all of them.
#
# The threshold is a parameter, not a fact. Measured on the 2,242 projects:
#
#     at least 1 group    1,116 projects   49.8%
#     at least 2 groups     431 projects   19.2%
#     at least 3 groups     183 projects    8.2%
#
# One group is cheap to hit: the single most common trigger is the word
# "transcriptomics" (203 projects), which says the grant produces data of a kind that
# needs analysis, not that it is hiring an analyst. Two groups is the more defensible
# setting. Report results at more than one.
#
# The answer is never a bare yes or no. assess() also returns which groups matched
# and the exact words that matched, so the interface can show why a grant passed.
#
# The phrase tables and the matching live in HardLayer/GateRules.py (PROJECT_SIGNALS,
# assess_project). This class is the name the rest of the system calls them by.


class ProjectGate:

    def __init__(self, minProjectSignals=1):
        # minProjectSignals: how many of the nine groups a grant must match to pass.
        self.minProjectSignals = max(1, minProjectSignals)

    def assess(self, title, abstract, terms):
        # Return what the gate found in one grant:
        #   signals        the groups that matched
        #   signal_count   how many groups matched
        #   evidence       group -> the words in the grant that matched it
        # title and abstract are strings; terms is the list of thesaurus terms.
        return GateRules.assess_project(abstract, " ; ".join(terms), title)

    def passes(self, assessment):
        # Return True if an assessment (from assess, or the one stored with the
        # project record under "hard_layer") clears the threshold.
        return assessment.get("signal_count", 0) >= self.minProjectSignals
