"""End-to-end smoke test. No downloads, no network.

    python -m scripts.checks.smoke_test

Builds a synthetic resume CSV in a temp directory, runs the real cleaning pipeline over it,
and checks every stage: personal details are gone, records read back by id, the term
pipeline treats documents and queries alike, the inverted index returns the right
statistics, and every hard layer reason code can fire. If the real stores and index have
been built, it checks those too.

Run it after any change, and after rebuilding the collection.
"""
from __future__ import annotations

import subprocess
import sys
import tempfile
from pathlib import Path

import pandas as pd

from scripts.checks import audit_gate
import config
import HardLayer.EligibilityFilter as EligibilityFilter
import HardLayer.GateRules as GateRules
import Indexing.MyIndexReader as MyIndexReader
import Indexing.MyIndexWriter as MyIndexWriter
import PreProcessData.PiiScrubber as PiiScrubber
import PreProcessData.QueryPreprocessor as QueryPreprocessor
import PreProcessData.ResumeCollection as ResumeCollection
import PreProcessData.TermPipeline as TermPipeline
from Classes.JsonlStore import JsonlStore


# Deliberately seeded with personal details in every category the scrubber handles.
SYNTHETIC = [
    {
        "ID": 1001,
        "Category": "INFORMATION-TECHNOLOGY",
        "Resume_str": (
            "Jane Marie Doe\n"
            "412-555-0147  jane.doe@example.com  www.linkedin.com/in/janedoe\n"
            "1234 Forbes Avenue, Apt 5B, Pittsburgh, PA 15213\n\n"
            "Summary\nData scientist with six years of experience.\n\n"
            "Education\nM.S. in Data Science, 2019. B.S. in Statistics, 2016.\n\n"
            "Skills\nPython, SQL, scikit-learn, pandas, tensorflow, docker."
        ),
    },
    {
        "ID": 1002,
        "Category": "ENGINEERING",
        "Resume_str": (
            "Robert Chen\nContact: (412) 555-9988 | rchen42@pitt.edu\n\n"
            "Education\nPh.D. Computational Biology, 2021.\n\n"
            "Experience\nRNA-seq pipelines, variant calling, single-cell analysis. "
            "Python, R, linux, git."
        ),
    },
    {
        "ID": 1003,
        "Category": "HR",
        "Resume_str": (
            "Human Resources Manager\n\nEducation\nM.B.A. Human Resource Management.\n\n"
            "Skills\nRecruiting, benefits administration, employee relations."
        ),
    },
    {
        "ID": 1004,
        "Category": "CHEF",
        "Resume_str": (
            "Executive Chef\n\nSummary\nFifteen years leading kitchen teams. "
            "Menu design, cost control, vendor negotiation."
        ),
    },
    {
        "ID": 1005,
        "Category": "BUSINESS-DEVELOPMENT",
        "Resume_str": (
            "Business Analyst\nSSN 123-45-6789\n\nEducation\nB.A. Communications.\n\n"
            "Skills\nSQL, Tableau, python, data visualization, ETL."
        ),
    },
    {
        "ID": 1006,
        "Category": "HEALTHCARE",
        "Resume_str": (
            "Biostatistician\n\nEducation\nM.S. Biostatistics, 2018.\n\n"
            "Skills\nSAS, R, Stata, survival analysis, mixed-effects regression."
        ),
    },
]

FAIL = []


def check(label: str, condition: bool, detail: str = "") -> None:
    status = "PASS" if condition else "FAIL"
    print(f"  [{status}] {label}" + (f"  {detail}" if detail else ""))
    if not condition:
        FAIL.append(label)


def main() -> int:
    config.SCRATCH.mkdir(parents=True, exist_ok=True)
    tmp = Path(tempfile.mkdtemp(prefix="ir_smoke_", dir=config.SCRATCH))
    csv_path = tmp / "Resume.csv"
    pd.DataFrame(SYNTHETIC).to_csv(csv_path, index=False)
    print(f"temp dir: {tmp}\n")

    # ------------------------------------------------------------------ cleaning
    print("1. Personal details: contact details")
    scrubbed, counts = PiiScrubber.scrub(SYNTHETIC[0]["Resume_str"])
    low = scrubbed.lower()
    check("email removed", "jane.doe@example.com" not in low, str(counts.get("email", 0)))
    check("phone removed", "412-555-0147" not in low, str(counts.get("phone", 0)))
    check("url removed", "linkedin.com/in/janedoe" not in low)
    check("street address removed", "1234 forbes avenue" not in low)
    check("zip removed", "15213" not in low)
    check("skills survive", "data science" in low and "python" in low)
    ssn_scrub, _ = PiiScrubber.scrub(SYNTHETIC[4]["Resume_str"])
    check("ssn removed", "123-45-6789" not in ssn_scrub)
    # The old name-line rule stays off by default: on the real collection it deleted job
    # titles. Assert both directions so the default holds and the option still works.
    check("name-line rule is off by default", "jane marie doe" in low)
    named, named_counts = PiiScrubber.scrub(SYNTHETIC[0]["Resume_str"], use_ner=False,
                                            use_name_line=True)
    check("name-line rule works when asked for",
          "jane marie doe" not in named.lower() and named_counts.get("name", 0) == 1)
    print()

    print("2. Personal details: names in the header, dates of birth, personal lines")
    word_df = {"teacher": 400, "summary": 2000, "human": 480, "resources": 620,
               "jane": 1, "doe": 2}
    text, n = PiiScrubber.scrub_header_name("TEACHER Jane Doe   Summary  Dedicated", word_df, 2484)
    check("a name after the job title is removed, the title is kept",
          n == 1 and "Jane" not in text and text.startswith("TEACHER"), text)
    text, n = PiiScrubber.scrub_header_name("Jane Doe      Summary  Dedicated", word_df, 2484)
    check("a name standing in for the job title is removed", n == 1 and "Jane" not in text, text)
    text, n = PiiScrubber.scrub_header_name("HR PARTNER Human Resources   Summary  x", word_df, 2484)
    check("common words in Title Case are not mistaken for a name",
          n == 0 and "Human Resources" in text, text)
    scrubbed, counts = PiiScrubber.scrub(
        "Date of Birth: 12th of May, 1988 Sex: Female Passport No. : J1234567 Skills: Python",
        use_ner=False)
    check("date of birth removed", "1988" not in scrubbed and counts.get("dob") == 1, scrubbed)
    check("sex and passport number removed",
          "Female" not in scrubbed and "J1234567" not in scrubbed)
    check("skills survive beside them", "Python" in scrubbed)

    # Street addresses: a number and a street word are not enough (the first rule
    # removed "520 unit" and "2012 St. Petersburg College").
    kept, counts = PiiScrubber.scrub(
        "Managed a 520 unit apartment complex. Upgraded Microsoft Office 2007 Suite. "
        "Associate of Arts 2012 St. Petersburg College. 2012 First Place award.", use_ner=False)
    check("a number beside a street word is not an address",
          counts.get("address", 0) == 0 and "520 unit apartment" in kept
          and "St. Petersburg College" in kept, kept)
    gone, counts = PiiScrubber.scrub(
        "Reference available at 88 Example Drive Springfield, IL 62704 and "
        "4901 Village Creek Road. Skills: Python", use_ner=False)
    check("an address with a ZIP, and one with the full shape, are removed",
          "Example Drive" not in gone and "Village Creek" not in gone and "Python" in gone, gone)

    # Names and addresses announced by a label, in a personal-details block.
    block, counts = PiiScrubber.scrub(
        "Skills: Python Personal Information Name : Jane Doe Father's Name & : Late John Doe "
        "Permanent Address : Plot 7, Example Nagar, Sometown - 600001 Date of Birth : 1st Jan 1990 "
        "Declaration signed JANE DOE", use_ner=False, word_df={"jane": 1, "doe": 2}, n_docs=2484)
    check("a labelled name is removed, and its repeat lower down",
          "jane" not in block.lower() and "john" not in block.lower(), block)
    check("a labelled address is removed", "Nagar" not in block and "600001" not in block, block)
    other, counts = PiiScrubber.scrub(
        "Contact Supervisor: Yes, Supervisor's Name: John Roe, Supervisor's Phone: n/a. "
        "Company Name : Acme Widgets Project Name : Apollo Rollout", use_ner=False)
    check("a supervisor's name is removed; a company or project name is not",
          "John Roe" not in other and "Acme Widgets" in other and "Apollo Rollout" in other, other)
    print()

    print("3. Cleaning pipeline over the synthetic CSV")
    proc = subprocess.run(
        [sys.executable, "-B", "-m", "scripts.data.clean_resumes",
         "--csv", str(csv_path), "--out-dir", str(tmp)],
        cwd=config.ROOT, capture_output=True, text=True,
    )
    check("clean_resumes.py exits 0", proc.returncode == 0,
          proc.stderr.strip().splitlines()[-1] if proc.returncode else "")
    if proc.returncode:
        print(proc.stdout[-2000:])
        print(proc.stderr[-2000:])
        return 1
    jsonl = tmp / "resumes_clean.jsonl"
    offsets = tmp / "resumes_clean.offsets.json"
    check("store written", jsonl.exists() and offsets.exists())
    s = JsonlStore(jsonl, offsets)
    check("all rows stored", len(s) == len(SYNTHETIC), f"{len(s)} of {len(SYNTHETIC)}")
    ids = s.keys()
    for rid in reversed(ids):               # out of order, the point of the offset map
        if s.get(rid)["id"] != rid:
            check(f"round-trip {rid}", False)
            break
    else:
        check("every id reads back, in reverse order", True)
    check("text is lowercased", s.get(ids[0])["text"] == s.get(ids[0])["text"].lower())
    check("no email survives in the store",
          not any("@example.com" in s.get(i)["text"] for i in ids))
    print()

    # ------------------------------------------------------------- term pipeline
    print("4. Term pipeline (the Assignment 1 classes, shared by documents and queries)")
    pipeline = TermPipeline.TermPipeline()
    terms = pipeline.process("The Universities are COMPRESSING data, and compression of the data.")
    check("stopwords dropped", "the" not in terms and "and" not in terms and "of" not in terms)
    check("lowercased and stemmed", terms.count("compress") == 2 and "univers" in terms, str(terms))
    check("repeats kept as term frequency", terms.count("data") == 2)
    check("digit-only tokens not indexed, mixed ones kept",
          pipeline.process("2014 python3 2013 b2b") == ["python3", "b2b"])
    check("c++ / c# / .net survive as single terms",
          pipeline.process("C++, C# and .NET") == ["cplusplu", "csharp", "dotnet"],
          str(pipeline.process("C++, C# and .NET")))
    check("R is a term only as a language",
          "rlang" in pipeline.process("Python, R, and SQL")
          and "rlang" not in pipeline.process("R&D manager, A/R clerk, R. Smith"))
    query = QueryPreprocessor.QueryPreprocessor(pipeline).makeQuery(
        "P1", "Machine Learning; machine learning")
    check("a query goes through the same steps as a document",
          query.getQueryContent() == " ".join(pipeline.process("machine learning machine learning")),
          query.getQueryContent())
    check("Query object carries the topic id", query.getTopicId() == "P1")
    print()

    # ------------------------------------------------------------ inverted index
    print("5. Inverted index round trip")
    folder = tempfile.mkdtemp(prefix="ir_index_", dir=config.SCRATCH) + "/"
    docs = {"A": "python python sql", "B": "sql tableau", "C": "cooking baking"}
    writer = MyIndexWriter.MyIndexWriter(folder)
    for docNo, content in docs.items():
        writer.indexADocument(docNo, pipeline.process(content))
    writer.close()
    index = MyIndexReader.MyIndexReader(folder)
    check("N and collection length", index.numDocs() == 3 and index.collectionLength() == 7)
    check("average document length", abs(index.avgDocLength() - 7 / 3) < 1e-9)
    check("document frequency", index.docFreq("sql") == 2 and index.docFreq("python") == 1)
    check("collection frequency", index.collectionFreq("python") == 2)
    check("posting list is [docid, tf] sorted by docid",
          index.getPostingList("sql") == [[0, 1], [1, 1]]
          and index.getPostingList("python") == [[0, 2]], str(index.getPostingList("sql")))
    check("docNo and docid map both ways", index.getDocNo(index.getDocId("B")) == "B")
    check("document length in index terms", index.docLength(index.getDocId("A")) == 3)
    check("unknown term gives 0 and an empty list",
          index.docFreq("zzz") == 0 and index.collectionFreq("zzz") == 0
          and index.getPostingList("zzz") == [])
    total = sum(tf for term in index.dictionary for _, tf in index.getPostingList(term))
    check("term frequencies sum to the collection length", total == index.collectionLength())
    index.close()
    check("removal markers are stripped before indexing",
          pipeline.process(ResumeCollection.PLACEHOLDER.sub(
              " ", "call [phone] or [email] [dob] python")) == ["call", "python"])
    print()

    # ---------------------------------------------------------------- hard layer
    print("6. Hard layer: each gate, then the two combined")
    verdicts = {i: s.get(i)["hard_layer"] for i in ids}
    reasons = {v["reason_strict"] for v in verdicts.values()}
    check("resume gate: PASS fires", GateRules.PASS in reasons)
    check("resume gate: RESUME_NO_STEM_DEGREE fires", GateRules.RESUME_NO_STEM_DEGREE in reasons)
    check("resume gate: RESUME_NO_DEGREE_FOUND fires", GateRules.RESUME_NO_DEGREE_FOUND in reasons)
    for rid in ids:
        v = verdicts[rid]
        print(f"      {rid}  {v['reason_strict']:24s} fields={','.join(v['stem_fields']) or '-'}")

    # The mistakes the 60-row audit and the category report found, one check each.
    def verdict(text):
        return GateRules.assess_resume(text)["reason_strict"]

    check("'ms office' and 'scrum master' are not degrees",
          verdict("scrum master on the computer science team. skills ms office, ms sql server, "
                  "information technology") == GateRules.RESUME_NO_DEGREE_FOUND)
    check("a course is not the degree's field",
          verdict("education bachelor of arts : business management coursework in economics "
                  "coursework in computer science") == GateRules.RESUME_NO_STEM_DEGREE)
    check("a certificate is not the degree's field",
          verdict("education indiana university b.a sociology ivy tech community college "
                  "information technology certificate skills word") == GateRules.RESUME_NO_STEM_DEGREE)
    check("a minor and an exam are not the degree's field",
          verdict("education bachelor of arts : family studies minor in sociology passed cbest "
                  "mathematics") == GateRules.RESUME_NO_STEM_DEGREE)
    check("a field from the degree above does not pair with the degree below",
          verdict("education master of science : public safety relevant courses critical "
                  "infrastructure and cyber security, integrative project for public safety "
                  "learners bachelor of arts : criminal justice") == GateRules.RESUME_NO_STEM_DEGREE)
    check("cybersecurity and computer networking are computing degrees",
          verdict("education bachelor of science : cybersecurity , may 2015") == GateRules.PASS
          and verdict("education b.s : computer networking systems itt technical institute")
          == GateRules.PASS)
    check("degree abbreviations are read: BSEE, BBA",
          verdict("education bsee 2016 some university") == GateRules.PASS
          and verdict("education bba : computer information systems 1997 baruch college")
          == GateRules.PASS)
    check("a field stated before the degree line counts when a school lies between",
          verdict("education information systems 2014 park university gpa: 3.5 bachelor of "
                  "science : management 2007 park university") == GateRules.PASS)

    grant = {"hard_layer": GateRules.assess_project(
        "we will apply machine learning and bioinformatics to rna-seq data", "", "a study")}
    wetlab = {"hard_layer": GateRules.assess_project(
        "we will crystallise the protein and measure its binding affinity", "", "a study")}
    check("project gate: records the words that made it fire",
          "machine learning" in str(grant["hard_layer"]["evidence"]),
          str(grant["hard_layer"]["signals"]))
    check("project gate: a wet-lab grant matches nothing",
          wetlab["hard_layer"]["signal_count"] == 0)

    data_scientist, hr_manager, chef, analyst = (s.get(i) for i in ("1001", "1003", "1004", "1005"))
    strict = EligibilityFilter.EligibilityFilter("strict", 1)
    lenient = EligibilityFilter.EligibilityFilter("lenient", 1)
    check("computational grant + STEM degree is eligible",
          strict.isEligible(grant, data_scientist) == [True, "PASS"],
          str(strict.isEligible(grant, data_scientist)))
    check("degree in another field is kept out, with the reason",
          strict.isEligible(grant, hr_manager) == [False, "RESUME_NO_STEM_DEGREE"],
          str(strict.isEligible(grant, hr_manager)))
    check("no degree is kept out, with the reason",
          strict.isEligible(grant, chef) == [False, "RESUME_NO_DEGREE_FOUND"],
          str(strict.isEligible(grant, chef)))
    check("a grant with no computational need blocks every resume",
          strict.isEligible(wetlab, data_scientist) == [False, "PROJECT_NOT_COMPUTATIONAL"])
    check("lenient mode admits tools without a STEM degree; strict does not",
          lenient.isEligible(grant, analyst) == [True, "PASS_SKILL_EVIDENCE"]
          and strict.isEligible(grant, analyst)[0] is False,
          str(lenient.isEligible(grant, analyst)))
    count = grant["hard_layer"]["signal_count"]
    check("raising the threshold above a grant's signal count rejects it",
          EligibilityFilter.EligibilityFilter("strict", count + 1).isEligible(
              grant, data_scientist) == [False, "PROJECT_NOT_COMPUTATIONAL"], f"count={count}")
    print()

    # ------------------------------------------------------------------- scorer
    print("7. Audit scorer")
    first = {i: "y" for i in range(320)}
    first.update({i: "n" for i in range(320, 400)})
    second = {i: "y" for i in range(300)}
    second.update({i: "n" for i in range(300, 320)})
    second.update({i: "y" for i in range(320, 330)})
    second.update({i: "n" for i in range(330, 400)})
    k, _ = audit_gate.kappa(first, second)
    check("kappa reproduces the Unit 5 worked example (0.776)", abs(k - 0.7761) < 0.0005, f"{k:.4f}")
    marks, ties = audit_gate.consensus([("a", {1: "y", 2: "y", 3: "n"}),
                                        ("b", {1: "y", 2: "n", 3: "n"}),
                                        ("c", {1: "n", 2: "n", 3: "n"})])
    check("three raters: truth is the majority vote", marks == {1: "y", 2: "n", 3: "n"} and ties == 0)
    print()

    # ------------------------------------------------------ the real collection
    print("8. The real stores and index (skipped if not yet built)")
    built = (config.PROJECTS_JSONL.exists() and config.RESUMES_JSONL.exists()
             and (config.INDEX / "resumes" / "project_terms.txt").exists())
    if built:
        import store
        pids = store.get_project_ids()
        check("projects load", len(pids) > 0, f"{len(pids)} projects")
        check("abstract and terms present", bool(store.get_project_abstract(pids[0]))
              and isinstance(store.get_project_terms(pids[0]), list))
        real = store.get_index()
        check("index covers every resume in the store",
              real.numDocs() == len(store.get_resume_ids()), f"{real.numDocs()} documents")
        computational = [p for p in pids
                         if store.get_project_meta(p)["hard_layer"]["signal_count"] >= 2]
        check("threshold of 2 narrows the project pool", 0 < len(computational) < len(pids),
              f"{len(computational)} of {len(pids)}")
        pid = computational[0]
        pool = store.eligible_resume_ids(pid)
        check("eligible docids are the eligible resumes",
              {real.getDocNo(d) for d in store.eligible_doc_ids(pid)} == set(pool),
              f"{len(pool)} eligible")
        check("eligible() agrees with the pool",
              store.eligible(pid, pool[0])[0] if pool else True)
        term_project = next(p for p in pids if store.get_project_terms(p))
        indexed_vocabulary = (config.INDEX / 'resumes' / 'project_terms.txt').read_text(encoding='utf-8').splitlines()
        query_keys = store.get_project_query(term_project).getQueryContent().splitlines()
        check("project query uses whole keys from the indexed vocabulary",
              bool(query_keys) and set(query_keys) <= set(indexed_vocabulary))
    else:
        print("      not built; see the pipeline in README.md")
    print()

    s.close()
    if FAIL:
        print(f"FAILED: {len(FAIL)} check(s): {FAIL}")
        return 1
    print("All checks passed.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
