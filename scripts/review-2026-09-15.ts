// Reviews four of the five submissions pending on 15 September 2026. The
// fifth, Braun's Res(+) claim, is in review-2026-09-15-b.ts because its
// decision waits on an independent Lean rebuild.
//
// 1. Gomila, Lambda <= 0.1787854 (de Bruijn-Newman) - APPROVE as partial at
//    unreviewed, significance 45, and link the frontier row to the entry.
//    This is the record his 12 September submission was wrongly declined
//    for; the frontier was built on the 12th and its 20 August row has been
//    waiting for this entry. The claim is unchanged: Polymath15's Theorem 1.2
//    at exact parameters with Arb certificates. The certificates were not
//    rerun here and the referee report is an AI panel, so unreviewed.
//
// 2. Stoneham prime-support criterion (CaptainSude, GPT-6 Astra) - APPROVE
//    resolved at lean-verified, significance 18. Bailey and Crandall, Random
//    Generators and Normal Numbers, Section 7 "Conclusions and open problems",
//    p. 544, read here: "Instead of coprimality of b, c, just specify that
//    neither integer divides the other. Can a result on b-normality then be
//    effected?" A published open question, answered no by alpha_{6,4}. The
//    Lean statement `normal_iff` and `counterexample` were read; the series
//    and NormalInBase definitions are the ones audited for the same author's
//    two-sum entry on 12 September; CI ran green on GitHub twice at 5919ad4.
//    The repository's own prior-art file records that Kano 1993 already
//    reaches some non-coprime cases, which is the right framing and is kept.
//
// 3. R_3 = 10 (Moffat) - APPROVE resolved at lean-checked, significance 12.
//    Nobody posed "determine R_3". Nisan-Szegedy 1994 and Chiarelli-Hatami-
//    Saks 2020 bracket it in [10, 12] as a byproduct of two theorems; Tao's
//    optimisation-problems entry 44a, which the submission cites as listing
//    the value unknown, defines R_d and asks for C_44 = sup R_d / 2^d, never
//    R_3. Read here. Accepted anyway as the exact value of a named quantity
//    on that list, at a significance that says how implicit the question
//    was. Statement.lean was read: F(n) is the standard finite encoding via
//    Fourier granularity 2^{1-d}, Parseval and the convolution identity for
//    f^2 = 1. That reduction lives on paper, so lean-checked, as submitted.
//    CI green (lean + verify) at eb50c0a, which is what v1.0 points at.
//
// 4. Nisan-Szegedy never tight for d >= 3 (Moffat) - DECLINE, no open
//    question. Nobody asked it, and most of it was already known: Wellens
//    2019, Table 2, bounds his W(f) by 3.9375 at degree 8, i.e. R_8 <= 1008
//    < 1024 = 8 * 2^7, and the table keeps beating Nisan-Szegedy from there
//    up. So non-attainment was known for every d >= 8 before this paper; d = 3
//    is the companion entry; what is new is d = 4 to 7, a corollary of a
//    structural lemma, unformalised. Folded into the R_3 entry's note.
//
// 5. Bit-PHP superpolynomial lower bound in unrestricted Res(+) (Braun,
//    GPT-6 Astra) - in review-2026-09-15-b.ts, which waits on the rebuild. A major open problem: every 2024-2026
//    paper in the area says so, and the November 2025 arXiv paper on bit-PHP
//    only reaches bounded depth. The Lean was audited here: AffineDAGStep has
//    initial / semantic weaken / resolve on a parity literal against its
//    opposite / any sound binary rule, nodes reference any earlier node, no
//    regularity, no depth - a superset of dag-like Res(+). usualBitPHPInitials
//    is the standard bit-PHP CNF, 2^l + 1 pigeons on 2^l holes. No sorry, no
//    custom axiom, the chessboard homology proved rather than assumed. The
//    repository has NO Lean CI (only a notebook publisher), so the kernel
//    check was the author's word until it was rebuilt here in a fresh
//    container: fresh elan, the pinned toolchain and Mathlib commit, full
//    lake build, axiom print of the final theorem. The decision below
//    records what that rebuild found.
//
// Dry run by default. --lint checks lengths and rules with no database.
// --apply writes. Production writes are the curator's to run.

import { guardedPrisma } from "./lib/guarded-prisma";
import { checkStoredEntry } from "../src/lib/field-validation";
import { CURATOR_FIELDS, EDITABLE_FIELDS } from "../src/lib/editable";
import { MESSAGE_MAX } from "../src/lib/messages";
import { charLength, canonical } from "../src/lib/char-length";

const APPLY = process.argv.includes("--apply");
const LINT = process.argv.includes("--lint");
const SPECS = [...EDITABLE_FIELDS, ...CURATOR_FIELDS];
const LINK_LABEL_MAX = 120;

interface Decision {
  slug: string;
  action: "approve" | "reject";
  reason: string;
  message: string;
  edits?: Record<string, unknown>;
  links?: { label: string; url: string; kind: string }[];
  /// Frontier rows to point at this entry once it exists. Matched by
  /// frontier slug and row date; the row keeps its own status.
  frontierRows?: { frontierSlug: string; date: string }[];
}

const DECISIONS: Decision[] = [
  {
    slug: "the-de-bruijn-newman-constant-is-0-1787854",
    action: "approve",
    reason: "edited",
    edits: {
      name: "Upper bound $\\Lambda \\le 0.1787854$ on the de Bruijn-Newman constant",
      shortName: "Λ ≤ 0.1787854",
      statement:
        "Let $H_t$ be the heat-flow deformation of the Riemann $\\xi$ function and $\\Lambda$ the de Bruijn-Newman constant: the zeros of $H_t$ are all real exactly when $t \\ge \\Lambda$. The Riemann hypothesis is the statement $\\Lambda \\le 0$, and Rodgers and Tao proved Newman's conjecture $\\Lambda \\ge 0$ in 2018. How small an upper bound on $\\Lambda$ can be proved?",
      posedBy:
        "Nicolaas de Bruijn (1950), whose bound of 1/2 opened the question; lowered by Ki, Kim and Lee (2009), Polymath15 (2019) and Platt-Trudgian's verification height (2020)",
      resolution: "partial",
      verification: "unreviewed",
      publication: "announcement",
      model: "Claude; ChatGPT and Codex (versions undisclosed)",
      modelMaker: "Anthropic; OpenAI",
      significance: 45,
      significanceNote:
        "Scores the upper-bound problem for Λ, the question the de Bruijn-Newman frontier tracks at the same 45, not this one step on it. A named constant whose value decides the Riemann hypothesis, with an upper-bound race that was the subject of a Polymath project. Above the C11 capacity frontier at 35, whose audience is one subcommunity, and below the matrix multiplication exponent at 55, which all of theoretical computer science watches.",
      verificationNote:
        "Read at the repository on 12 September 2026: the release, the sealed manifest, the referee report and the bibliography. The claim is Polymath15's Theorem 1.2 instantiated at exact parameters $X = 6000000185827$, $t_0 = 129/800$, $y_0^2 = 87677/2500000$, with fail-closed Arb interval certificates; unconditional in form, using RH only up to the finite Platt-Trudgian height. The referee report is an adversarial AI panel that calls itself no substitute for human review, found no fatal defect and left three items needing human sign-off. Nothing was rerun here: neither the certificates nor the parameter check against Theorem 1.2. The standing reviewed record is 0.2, Polymath15's criterion at Platt-Trudgian's height; the intermediate 0.1875 (Mosaic Intelligence, July 2026) is also unreviewed. Announcement reflects repository-only publication.",
      resultNote:
        "Claims $\\Lambda \\le 893927/5000000 = 0.1787854$, below the standing reviewed record of $0.2$ and the unreviewed $0.1875$ of July 2026. The Riemann hypothesis is $\\Lambda \\le 0$; Newman's complementary conjecture $\\Lambda \\ge 0$, his \"quantitative version of the dictum that the Riemann hypothesis, if true, is only barely so\", was proved by Rodgers and Tao in 2018 and reproved more directly by Dobner. De Bruijn's original bound was $\\Lambda \\le 1/2$, and lowering it is one way of measuring progress toward RH. The frontier \"Upper bounds for the de Bruijn-Newman constant\" tracks these steps and links this entry from its 20 August 2026 row. Tighter bounds and the exact value remain open.",
    },
    frontierRows: [{ frontierSlug: "de-bruijn-newman-constant", date: "2026-08-20" }],
    message: [
      "Approved and published as Partial at Unreviewed, significance 45, and the frontier's 20 August row now links to this entry.",
      "",
      "This is the record your 12 September submission was wrongly declined for, and the frontier built on the 12th was waiting for it. The correction sent then stands: a bound improvement is an entry with resolution Partial, and the frontier is the staircase it sits on.",
      "",
      "Nothing was rerun here. The release, the sealed manifest, the referee report and the bibliography were read on the 12th; the Arb certificates were not executed and the parameters were not independently checked against Polymath15's Theorem 1.2. Your referee report is an adversarial AI panel that calls itself no substitute for human review, so Unreviewed is the honest level, and the note says exactly what would raise it: a specialist reading the argument, or an independent rerun of the certificates.",
      "",
      "Two edits worth knowing about. The name and statement now pose the problem rather than state the answer, which is how every entry here is written. And 45 scores the upper-bound problem for Λ, the same number the frontier carries, not this step: on this site the score is for the problem.",
      "",
      "Thank you for the note about editing freely. That was done, and the substance of your result note is kept.",
    ].join("\n"),
  },
  {
    slug: "corrected-generalization-of-stoneham-numbers",
    action: "approve",
    reason: "edited",
    edits: {
      name: "Bailey-Crandall's mutual-nondivisibility question for Stoneham numbers: $\\alpha_{6,4}$ is not $6$-normal, and $\\alpha_{b,c}$ is $b$-normal iff some prime of $c$ misses $b$",
      shortName: "Stoneham prime-support criterion",
      field: "Normal numbers and digit expansions",
      statement:
        "For integers $b, c \\ge 2$ let $\\alpha_{b,c} = \\sum_{k \\ge 1} \\dfrac{1}{c^k\\, b^{c^k}}$. Bailey and Crandall proved in 2002 that $\\alpha_{b,c}$ is normal in base $b$ whenever $b$ and $c$ are coprime, and asked whether coprimality can be weakened to the condition that neither of $b$, $c$ divides the other: is $\\alpha_{b,c}$ then still $b$-normal?",
      posedBy:
        "David H. Bailey and Richard Crandall, Random Generators and Normal Numbers, Experimental Mathematics 11 (2002), Section 7 \"Conclusions and open problems\", p. 544",
      model: "GPT-6 Astra",
      publication: "announcement",
      sourceUrl:
        "https://github.com/CaptainSude/stoneham-prime-support/tree/5919ad4ebec42e22f707f97b0471d03b8995f70b",
      sourceName:
        "CaptainSude/stoneham-prime-support (paper and Lean 4 development, pinned commit 5919ad4)",
      aiRole:
        "Per the submitter, the model found the question in Bailey and Crandall's list of open problems, produced the counterexample and the exact criterion, and wrote the Lean 4 development; the paper carries no byline and the repository names no human author. The repository's own prior-art note, dated 12 September 2026, is unusually careful: it records that Kano's 1993 theorem already reaches some non-coprime cases, that the sufficiency direction is derived from Bailey and Crandall's existing exponential-sum estimate, and that the search is not a certification of novelty.",
      significance: 18,
      significanceNote:
        "A question from the open-problems list closing a well-known 2002 paper on normal numbers, in a corner of the subject a few dozen people work in. Level with the Fermat nonnormality entry at 18, whose question has the same standing and the same authors behind it, and below this submitter's Stoneham two-sum entry at 25, whose question Bailey and Borwein raised in a paper devoted to it rather than in a closing list.",
      verificationNote:
        "The posed question was read at source. Bailey and Crandall, Section 7, p. 544: \"Instead of coprimality of b, c, just specify that neither integer divides the other. Can a result on b-normality then be effected?\" The submission quotes it faithfully.\n\nThe Lean development was read at commit 5919ad4 on 15 September 2026. `normal_iff` states the criterion for `stonehamConstant b c`, defined as $\\sum_{k \\ge 0} 1/(c^{k+1} b^{c^{k+1}})$, the standard series; `counterexample` states $6 \\nmid 4$, $4 \\nmid 6$ and non-normality of $\\alpha_{6,4}$ in base 6; `NormalInBase` counts every finite word at every prefix length through a radix orbit and is the same definition audited for this author's two-sum entry. The audit file guards the transitive axioms of every headline theorem to exactly propext, Classical.choice and Quot.sound; no sorry, no native_decide. CI rebuilt the project on GitHub twice on 12 September, both green. Not read here: the analytic sufficiency proof line by line. The failing direction is elementary: when every prime of $c$ divides $b$, $1/c^k$ terminates in base $b$ within $O(k)$ digits and the terms sit at positions $c^k$, so the zero digit has limiting frequency one.",
      resultNote:
        "Mutual nondivisibility is not enough: $b = 6$, $c = 4$ is a counterexample, since every prime dividing 4 divides 6, and then the zero digit of $\\alpha_{6,4}$ in base 6 has limiting frequency one. The exact criterion is that $\\alpha_{b,c}$ is $b$-normal if and only if some prime dividing $c$ does not divide $b$. Sufficiency applies Bailey and Crandall's own exponential-sum estimate to the part of $c$ coprime to $b$; the repository's prior-art note records that Kano's 1993 theorem on Korobov-type constructions already reaches some non-coprime cases, $\\alpha_{4,6}$ among them, so the classification rather than the method is what is new. Reversing the parameters, $\\alpha_{4,6}$ is 4-normal, is also formalised.",
    },
    links: [
      {
        label: "Lean 4 development (BaileyCrandall.lean, audit file, verification logs)",
        url: "https://github.com/CaptainSude/stoneham-prime-support/tree/5919ad4ebec42e22f707f97b0471d03b8995f70b/lean",
        kind: "lean-proof",
      },
      {
        label: "Paper PDF (no byline; cite by title and repository)",
        url: "https://github.com/CaptainSude/stoneham-prime-support/blob/5919ad4ebec42e22f707f97b0471d03b8995f70b/paper/stoneham-prime-support.pdf",
        kind: "paper",
      },
      {
        label: "Bailey and Crandall 2002, Section 7 poses the question (p. 544)",
        url: "https://www.davidhbailey.com/dhbpapers/bcnormal-em.pdf",
        kind: "paper",
      },
    ],
    message: [
      "Approved and published as Resolved at Lean-verified, significance 18.",
      "",
      "The question was read at source. Bailey and Crandall's Section 7, p. 544: \"Instead of coprimality of b, c, just specify that neither integer divides the other. Can a result on b-normality then be effected?\" Your quotation is faithful, and alpha_{6,4} answers it.",
      "",
      "Lean-verified rather than lean-checked because the statement was anchored here: `normal_iff`, `counterexample` and the series and normality definitions were read, the definitions are the ones audited for your two-sum entry, and the axiom guards and the two green CI runs at 5919ad4 were checked. The source is pinned to that commit.",
      "",
      "Your prior-art file is the best part of the submission and is quoted in the entry: Kano 1993 already reaching some non-coprime cases, sufficiency resting on Bailey and Crandall's own estimate, and the framing that the classification rather than the method is new. That candour is why this scores 18 and not lower - the question is a closing-list item in a niche - and why it is accepted at all.",
      "",
      "Two edits: the name and statement now pose the question rather than state the answer, and the field reads \"Normal numbers and digit expansions\".",
    ].join("\n"),
  },
  {
    slug: "the-maximum-number-of-relevant-variables-of-a-degree-3-boolean-function-is-r-3-1",
    action: "approve",
    reason: "edited",
    edits: {
      posedBy:
        "Nobody by name. Nisan-Szegedy (1994) and Chiarelli-Hatami-Saks (2020) bracket $R_3$ in $[10, 12]$ as a byproduct of two theorems; Tao's optimisation list entry 44a defines $R_d$ but asks for $C_{44}$",
      model: "Claude Fable 5.1; Claude Opus 5; Claude Sonnet 5",
      humanCollaborators: ["Andrew Moffat"],
      publication: "announcement",
      sourceUrl:
        "https://github.com/moffatstudio/relevant-variables-degree/tree/eb50c0a58ded0a8d1a9a84c283cfff2e29baf8a9",
      sourceName:
        "moffatstudio/relevant-variables-degree at v1.0 (commit eb50c0a): paper, proofs, search code, Lean project, CI",
      significance: 12,
      significanceNote:
        "Scores the question, and the question was never posed. $R_3$ sits in $[10, 12]$ because two published theorems happen to bracket it, not because anyone asked for it; Tao's optimisation-problems entry 44a, cited by the submission as listing the value unknown, defines $R_d$ and asks for the constant $C_{44} = \\sup_d R_d/2^d$, never for $R_3$. Just above a typical numbered Erdos problem at 10, because the quantity is named on that list and its exact small values are the natural first questions; below the Stoneham criterion at 18, whose question was asked in print.",
      verificationNote:
        "Statement.lean was read at commit eb50c0a on 15 September 2026. $F(n)$ is the standard finite encoding: a degree-3 Boolean function has Fourier coefficients in $2^{-2}\\mathbb{Z}$ (granularity $2^{1-d}$), so $n_S = 4\\hat f(S)$ is integral and supported on $|S| \\le 3$; Parseval gives $\\sum n_S^2 = 16$ (i); $f^2 = 1$ is the convolution identity $\\sum_{S \\triangle T = U} n_S n_T = 0$ for nonempty $U$ (ii); relevance is (iii). So $F(11)$ and $F(12)$, both kernel-checked with axioms exactly propext, Classical.choice, Quot.sound, no sorry, no native_decide, rule out 11 and 12 relevant variables, and the Chiarelli-Hatami-Saks function gives 10. That reduction is a paper argument, not Lean, and this is the first outside reading of it, hence lean-checked as submitted. CI (lean and verify workflows) green on GitHub at eb50c0a, which is the commit v1.0 points at. Not established: anything about $R_4$ or $C_{44}$. Announcement reflects repository-only publication; arXiv endorsement pending.",
      resultNote:
        "$R_3 = 10$: no Boolean function of Fourier degree 3 depends on 11 or 12 variables, and the Chiarelli-Hatami-Saks function attains 10. Uniqueness up to symmetry of the extremal function is observed by exhaustive search, not proved. The same paper's general theorem, that the Nisan-Szegedy bound $d\\,2^{d-1}$ is never attained for $d \\ge 3$, was submitted separately and declined: Wellens's 2019 Table 2 already gives $R_8 \\le 1008 < 1024$ and keeps beating Nisan-Szegedy above that, so non-attainment was known for every $d \\ge 8$, $d = 3$ is this entry, and the new cases are $d = 4$ to $7$.",
    },
    message: [
      "Approved and published as Resolved at Lean-checked, significance 12.",
      "",
      "One correction to the framing, and it sets the score. Tao's entry 44a was read here: it defines R_d, lists the Nisan-Szegedy and Chiarelli-Hatami-Saks bounds, and asks for C_44 = sup R_d / 2^d. It never lists R_3 as unknown, and neither Chiarelli-Hatami-Saks nor Wellens asks for it. The interval [10, 12] is a byproduct of two theorems, not a posed question. The entry says so, and 12 is what an exact value of a named quantity nobody asked for is worth: above a typical numbered Erdos problem, below a question asked in print.",
      "",
      "Statement.lean was read and the finite encoding is right: granularity 2^{1-d} makes n_S = 4 f-hat(S) integral, Parseval is (i), f^2 = 1 is the convolution identity (ii). Since that reduction is on paper and this is its first outside reading, Lean-checked is the level, as you submitted. The source is pinned to eb50c0a, which is what v1.0 points at and where CI is green.",
      "",
      "You are named as human collaborator: the paper says you directed the campaign, and the entry should say who.",
      "",
      "Your companion submission, Nisan-Szegedy never tight for d >= 3, is declined separately, and its content is folded into this entry's result note.",
    ].join("\n"),
  },
  {
    slug: "the-nisan-szegedy-bound-d-2-d-1-on-relevant-variables-is-never-attained-for-d-ge",
    action: "reject",
    reason: "no-open-question",
    message: [
      "Declined: nobody posed this question, and most of the answer was already in print.",
      "",
      "Wellens, \"A tighter bound on the number of relevant variables in a bounded degree Boolean function\" (2019), Table 2, bounds his W(f) at degree 8 by 3.9375, which is R_8 <= 3.9375 * 256 = 1008 < 1024 = 8 * 2^7, and the table keeps beating d * 2^{d-1} from there up. So the Nisan-Szegedy bound was known not to be attained for every d >= 8 before this paper. Your companion entry settles d = 3. What is new here is d = 4 to 7, as a corollary of the structural lemma, unformalised and refereed only by an AI instance.",
      "",
      "\"Implicit in Nisan-Szegedy\" is not a posed question, and Tao's entry 44a asks for C_44, not for tightness of any bound. The site's gate is a question somebody published as open before it was answered; this one was never asked.",
      "",
      "The result is not lost. The R_3 = 10 entry's result note now records the general theorem, the Wellens context and exactly which degrees are new. Two routes back as its own entry: a published source that actually poses whether d * 2^{d-1} is attained, or the structural lemma - minimal-influence derivative is a character times an affine-subspace indicator - answering a question someone did pose.",
    ].join("\n"),
  },
];

async function connectWithRetry(prisma: {
  $queryRawUnsafe: <T>(q: string) => Promise<T>;
}): Promise<string> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= 8; attempt++) {
    try {
      const [{ db }] = await prisma.$queryRawUnsafe<{ db: string }[]>(
        "SELECT current_database() AS db",
      );
      return db;
    } catch (e) {
      lastError = e;
      console.log(`connection attempt ${attempt} failed; retrying in 5s`);
      await new Promise((r) => setTimeout(r, 5000));
    }
  }
  throw lastError;
}

function lint(): number {
  let bad = 0;
  const limit = new Map<string, number>();
  for (const s of SPECS) if (s.maxLength) limit.set(s.key, s.maxLength);
  for (const d of DECISIONS) {
    console.log(`${d.action === "reject" ? "DECLINE" : "APPROVE"}  ${d.slug.slice(0, 56)}`);
    const n = charLength(canonical(d.message));
    console.log(`  message : ${n}/${MESSAGE_MAX}${n > MESSAGE_MAX ? "  OVER" : ""}`);
    if (n > MESSAGE_MAX) bad++;
    if (/PLACEHOLDER|RESULT_LEVEL|RESULT_SENTENCE/.test(d.message + JSON.stringify(d.edits ?? {}))) {
      console.log("  UNFILLED: a rebuild placeholder is still in the text");
      bad++;
    }
    for (const [k, v] of Object.entries(d.edits ?? {})) {
      if (typeof v === "string") {
        const c = charLength(canonical(v));
        const lim = limit.get(k);
        const over = lim !== undefined && c > lim;
        console.log(`  ${k.padEnd(17)}: ${c}${lim ? `/${lim}` : ""}${over ? "  OVER" : ""}`);
        if (over) bad++;
      } else console.log(`  ${k.padEnd(17)}: ${JSON.stringify(v)}`);
    }
    for (const l of d.links ?? []) {
      console.log(`  link (${l.kind}) ${l.label.length}/${LINK_LABEL_MAX}: ${l.label}`);
      if (l.label.length > LINK_LABEL_MAX) bad++;
    }
    const v = checkStoredEntry({ specs: SPECS, fields: d.edits ?? {} });
    for (const x of v) console.log(`  RULE: ${x.field}: ${x.problem}`);
    bad += v.length;
    console.log();
  }
  return bad;
}

async function main() {
  const localBad = lint();
  if (LINT) {
    console.log(localBad ? `${localBad} local violation(s)` : "local checks ok");
    process.exitCode = localBad ? 1 : 0;
    return;
  }
  if (localBad) throw new Error(`${localBad} local violation(s) - nothing written`);

  const prisma = guardedPrisma();
  try {
    const db = await connectWithRetry(prisma);
    console.log(`\ndatabase: ${db}${db === "vibemathed" ? "  (PRODUCTION)" : ""}\n`);

    const curator = await prisma.user.findFirst({
      where: { pseudonym: "Rasmus Lindahl" },
      select: { id: true, pseudonym: true },
    });

    let bad = 0;
    for (const d of DECISIONS) {
      const cur = await prisma.problem.findUnique({
        where: { slug: d.slug },
        select: {
          id: true,
          status: true,
          name: true,
          sourceUrl: true,
          submittedById: true,
          links: { select: { label: true, url: true } },
        },
      });
      if (!cur) throw new Error(`not found on ${db}: ${d.slug}`);
      if (cur.status !== "pending") throw new Error(`${d.slug} is ${cur.status}, not pending`);
      const merged = [...cur.links, ...(d.links ?? [])];
      const v = checkStoredEntry({
        specs: SPECS,
        fields: d.edits ?? {},
        links: merged,
        sourceUrl: ((d.edits?.sourceUrl as string | undefined) ?? cur.sourceUrl) || null,
      });
      console.log(
        `${d.action.toUpperCase().padEnd(7)}  ${cur.name.slice(0, 52)}  -> merged check: ${v.length ? "FAILED" : "ok"}`,
      );
      for (const x of v) console.log(`    - ${x.field}: ${x.problem}`);
      bad += v.length;
      if (!cur.submittedById) console.log("  NOTE: no submitter, no message sent");
      for (const fr of d.frontierRows ?? []) {
        const row = await prisma.frontierRow.findFirst({
          where: { frontier: { slug: fr.frontierSlug }, date: fr.date },
          select: { id: true, attribution: true, problemId: true, status: true },
        });
        if (!row) {
          console.log(`    - frontier row NOT FOUND: ${fr.frontierSlug} @ ${fr.date}`);
          bad++;
        } else {
          console.log(
            `    frontier row ${fr.frontierSlug} @ ${fr.date}: "${row.attribution}" [${row.status}] problemId ${row.problemId ?? "null"} -> will link`,
          );
        }
      }
    }
    if (bad) throw new Error(`${bad} violation(s) - nothing written`);

    if (!APPLY) {
      console.log("\nDRY RUN - pass --apply to write");
      return;
    }
    if (!curator) throw new Error("curator not found on this database");

    for (const d of DECISIONS) {
      const cur = await prisma.problem.findUnique({
        where: { slug: d.slug },
        select: { id: true, submittedById: true, _count: { select: { links: true } } },
      });
      if (!cur) throw new Error(`vanished: ${d.slug}`);
      const n = cur._count.links;

      await prisma.problem.update({
        where: { id: cur.id },
        data: {
          ...(d.edits ?? {}),
          ...(d.links?.length
            ? { links: { create: d.links.map((l, i) => ({ ...l, position: n + i })) } }
            : {}),
          status: d.action === "approve" ? "published" : "rejected",
          reviewedAt: new Date(),
          reviewMessage: d.message,
          reviewReason: d.reason,
        } as never,
      });
      console.log(`updated: ${d.slug}`);

      for (const fr of d.frontierRows ?? []) {
        const r = await prisma.frontierRow.updateMany({
          where: { frontier: { slug: fr.frontierSlug }, date: fr.date },
          data: { problemId: cur.id },
        });
        console.log(`linked frontier row ${fr.frontierSlug} @ ${fr.date}: ${r.count} row(s)`);
      }

      if (cur.submittedById) {
        await prisma.directMessage.create({
          data: {
            userId: cur.submittedById,
            senderId: curator.id,
            senderName: curator.pseudonym,
            kind: "decision",
            reason: d.reason,
            body: d.message.slice(0, MESSAGE_MAX),
            problemId: cur.id,
          },
        });
        console.log(`messaged: ${d.slug}`);
      }

      await prisma.problemActivity.create({
        data: {
          problemId: cur.id,
          userId: curator.id,
          userName: curator.pseudonym,
          type: d.action === "approve" ? "approved" : "rejected",
        },
      });
    }

    console.log("\nAPPLIED. New entries render on first request; the lists, the");
    console.log("frontier page and stats lag by up to an hour, or until a deploy.");
  } finally {
    await prisma.$disconnect();
  }
}

main();
