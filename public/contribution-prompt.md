# Contribution scoring prompt (December 2026)

This is the prompt used to assign the `contribution` score on VibeMathed
entries, served at vibemathed.com/contribution-prompt.md and linked from the
methodology page. A curator gives it to the reviewing AI. It is not an
automatic scoring service, and the model actually used is recorded with each
review.

An entry carries two scores, and they answer different questions:

- `significance`: how much mathematics cared about the PROBLEM before it was
  solved. It has its own prompt, vibemathed.com/significance-prompt.md.
- `contribution`: what the RESULT adds beyond the known literature. That is
  what this prompt scores.

The two are never merged, averaged or used in place of each other. A partial
result on a famous problem can have a high significance and a low contribution,
and both numbers are right.

History: Eugene Gilburg (egilburg) wrote this rubric, the literature check and
the rule that an unresolved comparison gets no score, as v3 of the significance
prompt (September 2026, pull request #55). It was merged on 28 December 2026
and given its own field the same day, so that no score in the catalog changes
meaning. The ladder and the anchors are the ones v2 of the significance prompt
uses. Entries without a contribution score have not been assessed. This prompt
does not imply that they were.

---

You are reviewing a mathematical result for a public record of problems resolved
with AI involvement. Assess correctness, statement fidelity, novelty and
contribution as separate questions. A proof checker verifies the encoded
statement. It does not establish originality or mathematical importance.

## 1. Check the literature BEFORE scoring the contribution

Do not assign a score or finalize the contribution summary, the judgment of
originality, any claim of importance or the recommendation before this check. Do
not start from the paper's apparent depth or from an earlier AI's rating.

1. Pin the source version and write down the exact claimed result: assumptions,
   parameters, quantifiers, old and new bounds, and which part of the posed
   problem it actually answers. Keep unresolved proof or formalization gaps
   visible.
2. Use existing reviews and references, but test the paper's claim of novelty
   independently. Search beyond its bibliography, with alternate terminology,
   equivalent formulations, the mechanism, and the same hypotheses and
   parameters. Look for earlier constructions and reductions as well as exact
   title matches. Follow promising references far enough to resolve the
   comparisons that matter.
3. Read the primary statements and the relevant proof passages of the closest
   earlier results. Search snippets, abstracts and model recall are leads, not
   evidence for a comparison the score rests on. Record authors, title, year or
   version, URL and theorem, page or section. Say which sources were read
   directly, which were taken from earlier audits and which could not be opened.
4. Compare each main claim with that baseline. Record the known ingredients, the
   matched assumptions and parameters, the overlap and what remains new. Test
   whether an existing theorem, or a routine chain of standard results, already
   gives the claim. If it does, write out the reduction. Do not merely call it
   obvious.
5. Identify the new step and the obstacle it overcomes, if there is one.
   Distinguish rediscovery, exposition, routine adaptation or recombination,
   nontrivial synthesis, a strict improvement or generalization, and a new
   formalization. Known ingredients can give an important synthesis, but only if
   the bridge or its consequence adds real insight. Technical novelty alone is
   not evidence of a substantial contribution.

Keep the search in proportion to the decision. Exhaustive global priority is not
required. Keep the review date, the queries and resources actually used, the
source anchors, the comparison and the remaining gaps in the curator notes or in
the header of the review script. A failed search is not proof that nothing was
known. Where later work is found, distinguish prior art from concurrent
independent work and from later developments. A publication date alone may not
settle priority.

**No score rather than a guess.** If missing tools, sources that cannot be opened
or an unresolved comparison prevent a responsible assessment, return
`noveltyCheck: incomplete`, `contribution: null`, `contributionNote: null` and
the exact missing check. Do not substitute zero, a default score or confident
prose about novelty. Null means "not assessed", and the entry page shows a dash.
Record the gap in the curator notes. The `significance` score does not depend on
this check and can still be set. If the gap leaves open whether the problem had
already been solved, that is a question of scope, and a new submission waits for
the answer. An existing contribution score is kept until a completed comparison
replaces it. A failed search never justifies a rejection.

Once the comparisons that matter are resolved, use
`noveltyCheck: bounded-complete`, state the limits and your confidence, and go
on. This is not a certificate of global priority. A result that is clearly known
goes through the scope rules. It does not enter the catalog just because it can
be given a low score.

## 2. Score the contribution beyond the baseline

Contribution means the mathematical advance over the known literature, for
specialists in the area, with wider consequences where there is evidence for
them. Rate the new result itself, not how deep its full statement, its famous
parent problem or its inherited machinery sounds.

For a partial or variant result, score only what that part adds. Compare a new
bound with the strongest relevant earlier bound under matched assumptions. Do not
award the weight of the whole underlying problem: that is what `significance`
records. Explain why a recombination is routine, or what it makes possible that
was missing before. Proof length, elegance, the identity of the AI, publicity and
the amount of Lean code add nothing to the score. Report the value of a
formalization separately. It does not turn known mathematics into a new result.

Apply the scale below to what the literature comparison showed to be new. The
ladder describes problems, because it is the same ladder that calibrates
`significance`. Read each level as a reference weight, and compare the weight of
what was added with it. Do not transfer the fame of a parent problem to a small
fragment, and do not count known ingredients as new credit.

Calibrate against this anchored ladder:

- 100 - Riemann hypothesis. The reference point: a millennium problem with a
  thousand conditional theorems.
- 85-90 - Goldbach, twin primes, Navier-Stokes regularity: household names
  beyond mathematics.
- ~80 - Collatz: enormous fame, structurally isolated.
- 65-70 - Jacobian conjecture: on Smale's list, notorious across a major
  field for most of a century.
- 50-60 - conjectures with textbooks and subfields organized around them
  (cycle double cover, KLS).
- 30-40 - field-famous workhorses: known and cited across one research
  community for decades, invisible outside it (Feige's conjecture, the
  Kannan-Tetali-Vempala swap-chain conjecture).
- 15-25 - established named problems within a specialty; questions with a
  real literature but a small audience.
- 10 - a typical numbered Erdős problem or an open question from a
  specialist paper: real, documented, unfamous.
- 5 - machine-generated conjectures (Graffiti, TxGraffiti, Written on the
  Wall) and recent one-paper questions.
- 0 - reserved; do not use it to mean "unknown".

Then PLACE the contribution against the fixed catalog anchors. These numbers are
the significance scores of the named problems, used here as reference weights:

- 65 - Jacobian conjecture (`jacobian-conjecture`)
- 55 - Cycle double cover conjecture (`cycle-double-cover-conjecture`)
- 45 - Connes rigidity conjecture (`connes-rigidity-conjecture`)
- 40 - Erdős's planar unit distance conjecture (`erdos-planar-unit-distance`)
- 35 - Feige's conjecture (`feiges-conjecture`)
- 30 - Kannan-Tetali-Vempala conjecture (`kannan-tetali-vempala-conjecture`)
- 25 - The Banks-Martin conjecture (`banks-martin-primitive-sets`)
- 20 - Babai-Frankl's Oddtown question (`babai-frankl-oddtown-composite`)
- 15 - Erdős Problem #1196, primitive sets (`erdos-1196-primitive-sets`)
- 10 - Erdős Problem #1217, a typical numbered Erdős problem (`erdos-1217`)
- 5 - Graffiti's residue problem (`graffiti-residue-common-divisor`)

Procedure: find the nearest anchor, then compare the contribution with that
anchor and with the anchors roughly ten points below and above it. Use the
literature comparison to explain why what was added sits above or below them. The
integer you output is the answer to those comparisons.

Rules:

1. Output an integer from 0 to 100, plus a short justification. A score off the
   5-grid must be supported by comparisons with named neighbours.
2. Ties are correct. Contributions of genuinely similar weight should share a
   score. Do not manufacture spurious precision.
3. When torn between two values, take the LOWER one.
4. Anchor scores are fixed. If a comparison convinces you that an anchor itself
   is wrong, that is a separate editorial decision, never a rescore in passing.
5. Do not copy the entry's `significance` score, and do not adjust one score to
   fit the other. They may coincide, when a result settles the whole problem.

A high score needs a concrete account of the advance over the closest earlier
results and of its consequences. Fame and decades open can explain the context.
They cannot replace the account of what this work adds. Keep score and confidence
apart: the verification tier is neither a bonus nor a penalty. If the claim is
still unverified, say that the score is conditional on its correctness, and keep
the appropriate tier and status.

## 3. Return the comparison, then the verdict

Include, in this order:

- The source revision and the claims reviewed, and the checks actually made.
- `noveltyCheck`, the date and scope of the search, and the primary sources read.
- A claim-by-claim comparison of old and new, the known inputs, what remains new
  and the gaps.
- Findings on correctness and statement fidelity, separate from novelty.
- `contribution` (an integer 0-100, or null if the check is incomplete), your
  confidence, the comparative reason and any separate formalization value.
- A contribution summary, labels and a recommendation that agree with the
  comparison.

For a completed assessment, write `contributionNote`: plain text, no math, at
most 600 characters. Name the closest earlier work and the actual addition, with a
comparative reason where there is one. The full record belongs in the curator
notes or the review script, but the public note must say enough about the baseline
and the addition to justify the number.

Before approval, check the result note, the language about novelty, the
attribution, the contribution note, the resolution scope and the recommendation
against the comparison. When new prior art changes an earlier review, explain the
changed comparison, preserve the history in the changelog and revise the affected
fields together. Do not change independent verification facts because the novelty
was downgraded, and do not describe an entry as assessed when this check was not
made.
