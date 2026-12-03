"""Measure the resume gate against human judgment (Unit 5).

The resume gate is a classifier: every resume is either let through or kept out. Unit 5
gives the measures for exactly that case, a result viewed as a set (slides 60-67):

    precision   of the resumes the gate lets through, how many should pass
    recall      of the resumes that should pass, how many the gate lets through
    F1          their harmonic mean

Accuracy is deliberately not the headline. The gate keeps out about 85% of resumes; if
most of those belong out, a gate that rejected everything would score around 85% accuracy
and be useless. That is the argument of IIR section 8.3 for why IR reports precision and
recall instead.

    python -m scripts.checks.audit_gate build      writes the worksheet and its answer key
    python -m scripts.checks.audit_gate score      after the worksheet is marked
    python -m scripts.checks.audit_gate score --raters kyle.csv ben.csv     more raters, adds kappa
    python -m scripts.checks.audit_gate score --raters kyle.csv --compare claude.csv
                                        also compares a rater that does not vote
    python -m scripts.checks.audit_gate score --current ...
                                        scores the gate as it is today, on the same marks
    python -m scripts.checks.audit_gate build --round 2
    python -m scripts.checks.audit_gate score --round 2
                                        a further sample, of resumes no earlier round used

HOW TO MARK THE WORKSHEET (data/reports/gate_audit_sample.csv)
    For each row read the evidence and fill should_pass with y or n.
    y  the resume states a degree, at any level, in a computational STEM field:
       computer science, any engineering, information science / technology / systems,
       data science or analytics, statistics, mathematics, physics, bioinformatics,
       epidemiology, health informatics.
    n  anything else, including a degree in another field and no degree at all.

The worksheet is blind: it does not show what the gate decided, so the judgment cannot
lean on it. The gate's decisions are in gate_audit_key.csv, which the scorer joins back.
The evidence is every place in the resume where a degree word occurs, NOT the section
the gate chose to look in, so a degree the gate missed is still visible to the rater.

THE SAMPLE
    60 resumes, stratified by the gate's verdict so each verdict gets enough rows:
    30 that passed, 20 with a non-STEM degree, 10 with no degree found. Because the
    strata are sampled at different rates, the scorer weights each stratum back up to
    its real size before computing recall.

A SECOND RATER (kappa, Unit 5 slides 56-58)
    Give a teammate a copy of the unmarked worksheet. `score --second their_copy.csv`
    reports Cohen's kappa between the two sets of marks: the agreement beyond what
    chance would produce. Above 0.8 is good agreement, 0.67 to 0.8 supports tentative
    conclusions, below that the judgments are a shaky basis for the numbers above.

WHY THERE IS A --current AND A --round
    The marks say what is true of a resume. They do not depend on the gate, so when the
    gate's rules change the same marks can score the new rules: --current reads each
    sampled resume's verdict from the store as it is now, and keeps the weights of the
    sample as it was drawn. But a gate that was corrected using the mistakes found in a
    sample will look better on that sample than it is. A fair figure for the corrected
    gate needs resumes it has not been tuned on, which is what a new round draws.

    Round 1 also taught something about the worksheet. One resume passed the gate on a
    master's in computer engineering, and every rater marked it "should not pass": the
    evidence shown was cut at its length limit before it reached the education section,
    because the resume used the word "master" eleven times before that. From round 2 the
    evidence starts with the education section.

AN AI RATER (--compare)
    The team's question is whether an AI's marks agree with ours well enough to stand
    in for a person on a larger sample. A --compare file is scored against the raters
    but never votes: the truth stays the human majority. It reports kappa against each
    person and against the majority, the rows where it differs, and what precision and
    recall would have come out as had its marks been used alone. If those match the
    human figures and kappa is high, the AI is a usable judge for this task; that is a
    statement about this marking rule on this collection and nothing wider.
"""
import argparse
import csv
import random
import sys

import config
import HardLayer.GateRules as GateRules
import store

SAMPLE = config.REPORTS / "gate_audit_sample.csv"
KEY = config.REPORTS / "gate_audit_key.csv"
STRATA = {"PASS": 30, "RESUME_NO_STEM_DEGREE": 20, "RESUME_NO_DEGREE_FOUND": 10}
# Later rounds are larger, and weighted towards the resumes the gate keeps out: that is
# where round 1 was too thin to say anything about recall.
LATER_STRATA = {"PASS": 40, "RESUME_NO_STEM_DEGREE": 50, "RESUME_NO_DEGREE_FOUND": 10}
SEED = 2140
WINDOW = 110          # characters shown either side of each degree word
MAX_EVIDENCE = 1100
EDUCATION_SHOWN = 500  # characters of the education section shown first (round 2 on)


def paths(round_number):
    """The worksheet and answer key of a round. Round 1 keeps its original file names."""
    if round_number == 1:
        return SAMPLE, KEY
    stem = "gate_audit_round%d" % round_number
    return config.REPORTS / (stem + "_sample.csv"), config.REPORTS / (stem + "_key.csv")


def _evidence(text, education_first=False):
    """Every neighbourhood of a degree word in the whole resume, merged.

    With education_first the education section leads, so that a resume with many degree
    words elsewhere cannot push its actual degrees past the length limit.
    """
    if education_first:
        span = GateRules._education_span(text)
        if span:
            section = " ".join(text[span[0]:span[1]].split())[:EDUCATION_SHOWN]
            rest = _evidence(text[:span[0]] + " " + text[span[1]:])
            if rest.startswith("[no degree word"):
                rest = "[no degree word outside the education section]"
            return ("[education section] " + section + " [elsewhere] " + rest)[:MAX_EVIDENCE + EDUCATION_SHOWN]
    spans = []
    for pats in GateRules._DEGREE_RE.values():
        for p in pats:
            for m in p.finditer(text):
                spans.append([max(0, m.start() - WINDOW), min(len(text), m.end() + WINDOW)])
    if not spans:
        return "[no degree word anywhere in the resume] " + " ".join(text.split())[:350]
    spans.sort()
    merged = [spans[0]]
    for lo, hi in spans[1:]:
        if lo <= merged[-1][1]:
            merged[-1][1] = max(merged[-1][1], hi)
        else:
            merged.append([lo, hi])
    pieces = [" ".join(text[lo:hi].split()) for lo, hi in merged]
    return " ... ".join(pieces)[:MAX_EVIDENCE]


def build(force, round_number=1):
    config.ensure_dirs()
    sample_path, key_path = paths(round_number)
    strata = STRATA if round_number == 1 else LATER_STRATA
    if sample_path.exists() and not force:
        with sample_path.open("r", encoding="utf-8", newline="") as fh:
            marked = [r for r in csv.DictReader(fh)
                      if (r.get("should_pass") or r.get("correct") or "").strip()]
        if marked:
            sys.exit(f"ABORT: {sample_path.name} already has {len(marked)} marked rows. "
                     "Re-run with --force to discard them.")

    # A later round never re-uses a resume an earlier round sampled.
    used = set()
    for earlier in range(1, round_number):
        earlier_key = paths(earlier)[1]
        if earlier_key.exists():
            with earlier_key.open("r", encoding="utf-8", newline="") as fh:
                used.update(r["resume_id"] for r in csv.DictReader(fh))

    by_reason = {k: [] for k in strata}
    for rid in store.get_resume_ids():
        reason = store.get_resume_meta(rid)["hard_layer"]["reason_strict"]
        if reason in by_reason and rid not in used:
            by_reason[reason].append(rid)

    rng = random.Random(SEED + round_number - 1)
    rows, key = [], []
    for reason, n in strata.items():
        pool = sorted(by_reason[reason])
        take = rng.sample(pool, min(n, len(pool)))
        print(f"  {reason:24} {len(pool):5} in the collection, sampling {len(take)}")
        for rid in take:
            rows.append({"resume_id": rid, "should_pass": "",
                         "evidence": _evidence(store.get_resume_text(rid),
                                               education_first=round_number > 1)})
            key.append({"resume_id": rid, "verdict": reason, "stratum_size": len(pool)})
    rng.shuffle(rows)       # so the rater cannot read the verdict off the row order

    with sample_path.open("w", encoding="utf-8", newline="") as fh:
        w = csv.DictWriter(fh, fieldnames=["resume_id", "should_pass", "evidence"])
        w.writeheader()
        w.writerows(rows)
    with key_path.open("w", encoding="utf-8", newline="") as fh:
        w = csv.DictWriter(fh, fieldnames=["resume_id", "verdict", "stratum_size"])
        w.writeheader()
        w.writerows(key)
    print(f"\nworksheet : {sample_path}   ({len(rows)} rows, fill should_pass with y or n)")
    print(f"answer key: {key_path}   (do not open before marking)")


def _marks(path):
    # errors="replace": Excel may re-save the file in a Windows code page.
    with open(path, "r", encoding="utf-8-sig", errors="replace", newline="") as fh:
        return {r["resume_id"]: r["should_pass"].strip().lower()
                for r in csv.DictReader(fh)
                if r.get("should_pass", "").strip().lower() in ("y", "n")}


def kappa(first, second):
    """Cohen's kappa as on Unit 5 slide 57: each judge's own marginals."""
    both = [rid for rid in first if rid in second]
    if not both:
        return None, 0
    n = len(both)
    agree = sum(1 for rid in both if first[rid] == second[rid]) / n
    p1 = sum(1 for rid in both if first[rid] == "y") / n
    p2 = sum(1 for rid in both if second[rid] == "y") / n
    chance = p1 * p2 + (1 - p1) * (1 - p2)
    if chance == 1:
        return 1.0, n
    return (agree - chance) / (1 - chance), n


def consensus(raters):
    """Majority vote per row across raters. Returns (marks, rows left out as ties).

    With three raters there is always a majority. With two, a disagreement is a tie:
    that row is left out of precision and recall, and counted, not guessed.
    """
    marks, ties = {}, 0
    for rid in set().union(*(m.keys() for _, m in raters)):
        votes = [m[rid] for _, m in raters if rid in m]
        yes = votes.count("y")
        if yes * 2 == len(votes):
            ties += 1
        else:
            marks[rid] = "y" if yes * 2 > len(votes) else "n"
    return marks, ties


def estimate(marks, key, verdict_now=None):
    """Precision, recall and F1 of the gate, taking these marks as the truth.

    Each sampled resume stands for the same number of resumes as every other in its
    stratum (the stratum's size when the sample was drawn, over the rows marked in it).
    Adding those weights up cell by cell gives the contingency table of Unit 5 slide 61
    for the whole collection and not for the sampled rows.

    verdict_now, if given, maps a resume id to the gate's verdict today. The weights
    still come from the sample as drawn; only the pass / kept-out side of the table
    changes. Returns None when no PASS row is marked, because precision is undefined.
    """
    # Per stratum: rows marked, and how many of those the rater says should pass.
    seen = {s: [0, 0] for s in STRATA}
    size = {}
    for rid, mark in marks.items():
        drawn = key[rid]["verdict"]
        size[drawn] = int(key[rid]["stratum_size"])
        seen[drawn][0] += 1
        seen[drawn][1] += (mark == "y")
    if not seen["PASS"][0]:
        return None

    tp = fp = fn = tn = 0.0
    for rid, mark in marks.items():
        drawn = key[rid]["verdict"]
        weight = size[drawn] / seen[drawn][0]
        passes = (verdict_now(rid) if verdict_now else drawn) == "PASS"
        if passes and mark == "y":
            tp += weight
        elif passes:
            fp += weight
        elif mark == "y":
            fn += weight
        else:
            tn += weight

    precision = tp / (tp + fp) if tp + fp else 0.0
    recall = tp / (tp + fn) if tp + fn else 0.0
    f1 = 2 * precision * recall / (precision + recall) if precision + recall else 0.0
    return seen, size, tp, fp, fn, tn, precision, recall, f1


def _name(path):
    return str(path).replace("\\", "/").split("/")[-1]


def score(others=None, compare=None, current=False, round_number=1):
    sample_path, key_path = paths(round_number)
    if not sample_path.exists() or not key_path.exists():
        sys.exit("ABORT: run `build` first.")
    if isinstance(others, str):
        others = [others]
    raters = [("worksheet", _marks(sample_path))]
    for path in others or []:
        raters.append((_name(path), _marks(path)))
    if not raters[0][1]:
        sys.exit(f"ABORT: nothing marked yet. Fill should_pass with y or n in {sample_path}")
    with key_path.open("r", encoding="utf-8", newline="") as fh:
        key = {r["resume_id"]: r for r in csv.DictReader(fh)}

    verdict_now = None
    if current:
        def verdict_now(rid):
            return store.get_resume_meta(rid)["hard_layer"]["reason_strict"]
        moved = sum(1 for rid in key if verdict_now(rid) != key[rid]["verdict"])
        print("Scoring the gate as it is NOW. The sample was drawn under the gate as it was "
              f"then;\n{moved} of its {len(key)} resumes get a different verdict today.\n")

    # One rater: their marks are the truth. Several: the majority is.
    if len(raters) > 1:
        marks, ties = consensus(raters)
        print(f"{len(raters)} raters. Truth for each row is the majority vote"
              + (f"; {ties} tied rows left out." if ties else "."))
    else:
        marks = raters[0][1]

    print(f"marked {len(marks)} of {len(key)} rows\n")
    result = estimate(marks, key, verdict_now)
    if result is None:
        sys.exit("No PASS rows marked yet, so precision cannot be computed.")
    seen, size, tp, fp, fn, tn, precision, recall, f1 = result
    total = sum(size.values())
    print(f"{'verdict when drawn':26} {'in collection':>13} {'marked':>7} {'should pass':>12}")
    for s, (n, y) in seen.items():
        if n:
            print(f"  {s:24} {size[s]:13} {n:7} {y:12}")
    print("\nEstimated for the whole collection:")
    print(f"  let through and should pass   (A)  {tp:7.0f}")
    print(f"  let through, should not       (B)  {fp:7.0f}")
    print(f"  kept out, should pass         (C)  {fn:7.0f}")
    print(f"  kept out and should not       (D)  {tn:7.0f}")
    print(f"\n  precision = A / (A + B) = {precision:.3f}")
    print(f"  recall    = A / (A + C) = {recall:.3f}")
    print(f"  F1                      = {f1:.3f}")
    print(f"  (accuracy would be {(tp + tn) / total:.3f}; a gate that rejected every resume "
          f"would score {(fp + tn) / total:.3f})")
    print(f"\nThese rest on a {len(key)}-row sample. The recall figure is the least certain: it is")
    print("driven by the handful of should-pass rows found among the rejected resumes.")

    if len(raters) > 1:
        # Unit 5 slide 58: for more than two judges, average the pairwise kappas.
        print("\nAgreement between raters (Cohen's kappa, each pair):")
        values = []
        for i in range(len(raters)):
            for j in range(i + 1, len(raters)):
                k, n = kappa(raters[i][1], raters[j][1])
                if k is None:
                    print(f"  {raters[i][0]} vs {raters[j][0]}: no rows marked by both")
                    continue
                values.append(k)
                print(f"  {raters[i][0]} vs {raters[j][0]}: {k:.3f} over {n} rows")
        if values:
            k = sum(values) / len(values)
            band = ("good agreement" if k > 0.8 else
                    "tentative conclusions only" if k > 0.67 else
                    "weak agreement: revisit the marking rule before trusting the figures")
            label = "average of the pairs" if len(values) > 1 else "kappa"
            print(f"  {label}: {k:.3f}  ({band})")

        # The rows the raters split on, so they can be looked at again together.
        split = sorted(rid for rid in key
                       if len({m[rid] for _, m in raters if rid in m}) > 1)
        print(f"\nRows where the raters differ: {len(split)}")
        for rid in split:
            votes = "  ".join(f"{name}={m[rid]}" for name, m in raters if rid in m)
            print(f"  {rid:>10}  gate: {key[rid]['verdict']:24} {votes}")

    for path in compare or []:
        name, theirs = _name(path), _marks(path)
        print(f"\nCompared, not voting: {name} ({len(theirs)} rows marked)")
        for raterName, raterMarks in raters:
            k, n = kappa(raterMarks, theirs)
            if k is not None:
                print(f"  kappa vs {raterName}: {k:.3f} over {n} rows")
        if len(raters) > 1:
            k, n = kappa(marks, theirs)
            if k is not None:
                print(f"  kappa vs the majority: {k:.3f} over {n} rows")
        differ = sorted(rid for rid in theirs if rid in marks and theirs[rid] != marks[rid])
        print(f"  differs from the truth used above on {len(differ)} rows")
        for rid in differ:
            print(f"    {rid:>10}  gate: {key[rid]['verdict']:24} truth={marks[rid]}  {name}={theirs[rid]}")
        alone = estimate(theirs, key, verdict_now)
        if alone:
            print(f"  had its marks been the truth: precision {alone[6]:.3f}, "
                  f"recall {alone[7]:.3f}, F1 {alone[8]:.3f}")


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__,
                                 formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("action", choices=["build", "score"])
    ap.add_argument("--force", action="store_true", help="build: overwrite a marked worksheet")
    ap.add_argument("--second", "--raters", nargs="+", dest="others",
                    help="score: one or more other raters' marked copies")
    ap.add_argument("--compare", nargs="+",
                    help="score: marked copies to compare against the raters without voting")
    ap.add_argument("--current", action="store_true",
                    help="score: use the gate's verdicts as they are in the store today")
    ap.add_argument("--round", type=int, default=1, dest="round_number",
                    help="which sample: 1 is the original 60 rows, 2 onward are new draws")
    args = ap.parse_args()
    if args.action == "build":
        build(args.force, args.round_number)
    else:
        score(args.others, args.compare, args.current, args.round_number)
