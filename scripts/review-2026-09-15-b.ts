// Reviews Braun's bit-PHP / Res(+) submission of 15 September 2026, the one
// of the day's five that waited on an independent Lean rebuild. The other
// four are in review-2026-09-15.ts, whose header carries the full reasoning.
//
// A major open problem: superpolynomial lower bounds for unrestricted
// DAG-like resolution over parities, open since Itsykson-Sokolov 2014, named
// as the benchmark by every 2024-2026 paper in the area, and reached only for
// regular, bounded-depth and near-quadratic-depth fragments so far. The
// site's rule for claims this size: Candidate until a named specialist with
// no stake confirms it.
//
// What was audited at commit 54f0937: the final theorem quantifies over every
// AffineDAG refutation of usualBitPHPInitials and bounds nodes below by
// (2^l)^K; AffineDAGStep is initial / semantic weaken / resolve on a parity
// literal against its opposite / any sound binary rule, with nodes free to
// reference any earlier node and no regularity or depth constraint, so a
// superset of DAG-like Res(+); usualCNFClause is the standard bit-PHP axiom
// over all pigeon pairs and all 2^l labels; no sorry, no axiom, no
// native_decide in 81 files; the chessboard homology is proved.
//
// The repository has NO Lean CI, only a notebook publisher, so the kernel
// check was the author's word. It was rebuilt in a fresh container (fresh
// elan, pinned toolchain v4.34.0-rc2, pinned Mathlib 67248ba, full lake
// build, #print axioms on the final theorem). The verification note and
// message record what that found.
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

// Filled from the container rebuild. Two variants were prepared; the one
// matching the rebuild's output is the one that stays.
const BRAUN_VERIFICATION =
  "The Lean development was audited at commit 54f0937 on 15 September 2026, and rebuilt here independently. What was read: `bitPHP_superpolynomial` quantifies over every `AffineDAG (usualBitPHPInitials (2^l+1) l) C` with a node deriving the empty clause and bounds the node count below by $(2^\\ell)^K$. `AffineDAGStep` has four constructors: initial, semantic weakening, resolution on a parity literal $u$ against `oppositeParity u`, and any semantically sound two-premise rule; nodes reference any earlier node, so DAG sharing is allowed and nothing imposes regularity or depth. That is a superset of DAG-like $\\mathrm{Res}(\\oplus)$. `usualCNFClause i i' z` is the standard bit-PHP axiom forbidding pigeons $i$ and $i'$ from sharing hole $z$, over all pairs and all $2^\\ell$ labels. Across all 81 source files: no sorry, no axiom, no native_decide; the chessboard homology is proved, not assumed.\n\nThe repository has no Lean CI, so the kernel check was rebuilt here in a fresh container: fresh elan, the pinned toolchain v4.34.0-rc2 and Mathlib commit 67248ba, full lake build, then `#print axioms` on the final theorem. RESULT_PLACEHOLDER\n\nNot done here: reading the mathematics. No specialist has read it, the manuscript is a day old, and the author's account of the development (Section 8.3: a Claude conversation that began by attacking P vs NP, moved to Codex handoffs, GPT-6 Astra as principal contributor) is the kind that warrants a specialist before anyone treats this as settled. Candidate until one does.";

const BRAUN_MESSAGE = [
  "Approved and published as Candidate at RESULT_LEVEL, significance 45.",
  "",
  "This is a major claim - every paper in the area from 2024 to 2026 names superpolynomial lower bounds for unrestricted DAG-like Res(+) as the open benchmark, and the November 2025 arXiv paper on bit-PHP only reaches bounded depth - so it was read more carefully than most, and the site's rule for claims of this size applies: Candidate until a named specialist with no stake confirms it.",
  "",
  "What was checked. The final theorem, the proof system and the CNF were read in the Lean source. AffineDAGStep allows initial clauses, semantic weakening, resolution on a parity literal against its complement, and any sound two-premise rule, with nodes referencing any earlier node and nothing imposing regularity or depth, so the system is a superset of DAG-like Res(+). usualCNFClause is the standard bit-PHP axiom over all pigeon pairs and all 2^l labels. No sorry, no custom axiom, no native_decide across all 81 files; the chessboard homology is proved rather than assumed.",
  "",
  "Your repository has no Lean CI - the only workflow publishes the notebook - so the kernel check was your word. It was rebuilt here in a fresh container with the pinned toolchain and Mathlib commit, and the final theorem's axioms were printed. RESULT_SENTENCE",
  "",
  "What was not checked is the mathematics, and the note says so. Nobody outside your project has read the argument, and your own Section 8.3 is candid about how it was produced. The fastest way to move this from Candidate is a specialist in proof complexity reading it: Itsykson, Efremenko, Garlik, Chattopadhyay or Dvorak would all know within an afternoon whether the transfer to degree-O(log n) polynomial calculus is doing what it claims. Adding a Lean build workflow would also let the next reader skip the rebuild.",
  "",
  "Edits: the name and statement now pose the problem; Itsykson-Sokolov 2014 is the posing; you are named as human collaborator, as your own paper does.",
].join("\n");

const DECISIONS: Decision[] = [
  {
    slug: "superpolynomial-lower-bounds-for-bit-php-in-unrestricted-resolution-over-paritie",
    action: "approve",
    reason: "edited",
    edits: {
      name: "Superpolynomial lower bound for the bit pigeonhole principle in unrestricted resolution over parities",
      shortName: "Bit PHP in dag-like Res(⊕)",
      statement:
        "Resolution over parities, $\\mathrm{Res}(\\oplus)$, extends resolution to disjunctions of affine equations over $\\mathbb{F}_2$. Exponential lower bounds are known for tree-like, regular and bounded-depth fragments, but no superpolynomial lower bound for unrestricted DAG-like $\\mathrm{Res}(\\oplus)$ is known for any formula. Does the bit pigeonhole principle with $n + 1$ pigeons and $n = 2^\\ell$ holes require superpolynomially many nodes in unrestricted DAG-like $\\mathrm{Res}(\\oplus)$?",
      posedBy:
        "Itsykson and Sokolov (2014), who introduced the system; stated as the open benchmark by Efremenko-Garlik-Itsykson (2024) and Itsykson-Podolskii-Shekhovtsov (2026) among others",
      yearPosed: 2014,
      model: "GPT-6 Astra; Claude Sonnet 5; Claude Fable 5.1; Claude Opus 5",
      modelMaker: "OpenAI; Anthropic",
      humanCollaborators: ["Kamil Braun"],
      sourceUrl:
        "https://github.com/kbr-/math-research/blob/dfc69c6c2c4b03ebd4b83747ef23b06e5d41762a/publications/bit-php-resolution-over-parities/whitepaper.pdf",
      sourceName:
        "kbr-/math-research, whitepaper at commit dfc69c6 and Lean claim BitPHPSuperpolynomial.lean at 54f0937",
      significance: 45,
      significanceNote:
        "Scores the problem: superpolynomial lower bounds for unrestricted DAG-like resolution over parities, open since Itsykson and Sokolov introduced the system in 2014 and named as the benchmark in a run of STOC and CCC papers from 2024 to 2026 that reach regular, bounded-depth and near-quadratic-depth fragments without touching it. The central open problem of a mid-strength proof system rather than of the field: below Frege lower bounds, which would be far higher, and below the union-closed frontier at 50; level with the de Bruijn-Newman bound at 45, another named target a whole subcommunity is racing toward, and above the C11 capacity frontier at 35.",
      verificationNote: BRAUN_VERIFICATION,
      resultNote:
        "For every real $K > 0$ there is $L$ such that for every $\\ell \\ge L$, every refutation of the usual bit-PHP CNF with $n = 2^\\ell$ holes and $n + 1$ pigeons has more than $n^K$ nodes. The proof system in the Lean statement is a superset of DAG-like $\\mathrm{Res}(\\oplus)$: initial clauses, semantic weakening, resolution on a parity literal against its complement, and any semantically sound inference from two premises, with nodes free to reuse any earlier node and no regularity or depth restriction. The route is a transfer of a short refutation into polynomially many affine extension blocks with an ordinary polynomial-calculus refutation of degree $O(\\log n)$, then a matching-moment and residual-cube argument excluding that, resting on the $\\mathbb{F}_2$ homology of chessboard complexes (Bjorner-Lovasz-Vrecica-Zivaljevic), itself formalised in the repository.",
    },
    frontierRows: [],
    message: BRAUN_MESSAGE,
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
