import Classes.Query as Query

# Turns a project (or any typed text) into a Query object for the soft layer.
#
# In this system the queries are NIH projects. A project offers three texts that
# could each serve as the query, at increasing length, the same way a TREC topic
# offers a title, a description and a narrative (Unit 2 slides 67-68):
#
#     title      a few words                        like a TREC <title>
#     terms      the RePORTER thesaurus terms       like a keyword query
#     abstract   a paragraph                        like a TREC <narrative>
#
# Whichever is used, it goes through the SAME TermPipeline object that built the
# index (Unit 2 slide 54), so a query term and a document term that mean the same
# word are the same string.
#
# The Query class is the one provided with the course assignments: topicId holds
# the project number, queryContent holds the index terms separated by spaces.
# Repeats are kept, so a term that occurs twice in the source text occurs twice in
# queryContent. That is the query term frequency BM25 uses (Unit 2 slide 66:
# "George Bush, Bush White House" becomes 1 George, 2 Bush, 1 White, 1 House).
#
# RePORTER terms are often phrases ("machine learning", "animal model"). They are
# split into their words here and not kept as phrases. That is the postcoordinate
# choice of Unit 2 slide 48: nothing about phrases is decided at index time. The
# cost is that "machine learning" matches a resume containing "machine" and
# "learning" far apart; the benefit is that it also matches "learning machine
# vision", which a small collection cannot afford to lose (slide 49: in a smaller
# corpus loss of recall is a problem).


class QueryPreprocessor:

    def __init__(self, pipeline):
        # pipeline must be the TermPipeline used to build the index.
        self.pipeline = pipeline

    def makeQuery(self, topicId, text):
        # Return a Query whose content is the index terms of the input text.
        query = Query.Query()
        query.setTopicId(topicId)
        query.setQueryContent(" ".join(self.pipeline.process(text)))
        return query
