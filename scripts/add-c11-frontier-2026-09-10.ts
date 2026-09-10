// Creates the Shannon capacity of C_11 frontier, at the submitter's request
// and the curator's instruction.
//
// Matthew Protti sent three C11 submissions in two days, each a stronger
// certified lower bound on the same quantity, and asked to have them folded
// together rather than listed one per improvement. That is exactly the shape
// Frontiers exist for: a tracked quantity with a staircase of records, each
// step keeping its own attribution and verification.
//
// Every value below is transcribed from the repository's own version-history
// table (README of matthewprotti/c11-shannon-capacity-lower-bound at v0.5.0),
// not from a summary, and the R10 headline is the figure Protti stated in
// writing on 9 September: "Please update the headline to Theta(C11) >=
// 5.295526013632343, in dimension 213 (R10)."
//
//   2026-07-31  5.294502522149      Buys, Polak, Zuiddam and others, arXiv:2607.21517
//   2026-08-10  5.295492315784620   the same group's updated certificate (BPZ baseline)
//   2026-09-08  5.295492477500681   R3, dimension 207
//   2026-09-08  5.295514953483263   R5, dimension 213
//   2026-09-09  5.295515544509239   R6, dimension 213
//   2026-09-09  5.295526013632343   R10, dimension 213
//
// R9 (5.295524149098711, same dimension, same day) is folded into the R10
// row's note rather than given a step: a staircase that records two rungs
// hours apart on the same construction is noise, and the frontier is meant to
// show where the record actually moved.
//
// The trust caveat is recorded rather than buried. The repository states that
// the R5 and R6 builds "retain their disclosed native-evaluation
// dependencies", with audits covering 699 and 234 distinct native axioms, and
// that R10 imports every R6 child construction unchanged - so the top of this
// staircase is NOT kernel-only, unlike the site's Lean-verified entries. R7,
// the methods theorem, has no native axioms but adds no numerical bound.
//
// Dry run by default. Pass --apply to write. Production writes are the
// curator's to run.

import { Prisma, PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const APPLY = process.argv.includes("--apply");

const SLUG = "shannon-capacity-c11";
const REPO =
  "https://github.com/matthewprotti/c11-shannon-capacity-lower-bound";
const BPZ_COMMIT =
  "https://github.com/spectra-research/shannon-capacity-lean/blob/aa21eeb12b75b0413d3fa9fb4208b5d0bf2c4d65/ShannonBounds/CertC11.lean";

const FRONTIER = {
  slug: SLUG,
  name: "Lower bounds for the Shannon capacity of $C_{11}$",
  // Unicode, not TeX: shortName is printed raw on the frontiers page and in
  // FrontierMembership, and only deTeX'd in cards.
  shortName: "Shannon capacity of C₁₁",
  quantity: "the Shannon capacity $\\Theta(C_{11})$ of the eleven-cycle",
  statement:
    "The Shannon capacity of a graph measures how many distinct messages can be sent with zero error through a noisy channel whose confusability is described by that graph. Lovász settled the five-cycle in 1979 with the theta function; every longer odd cycle has stayed open since, and progress comes as explicit independent sets in large strong powers, each giving a better lower bound. This frontier tracks the best certified lower bound for $C_{11}$. The exact capacity is not known, and no upper bound here is claimed to approach it.",
  direction: "max",
  field: "Zero-error information theory; graph capacity",
  fieldGroup: "Combinatorics",
  significance: 35,
  significanceNote:
    "Matched to the odd-cycles records entry, which covers the same family. The Shannon capacity of odd cycles beyond the five-cycle has been open since Lovász settled C5 in 1979, and C11 is one of the cycles where explicit constructions have moved fastest.",
  historyNote:
    "Steps transcribed from the version-history table in the repository README at v0.5.0, cross-checked against the release tags. The July row is the published odd-cycles record; the August row is the same group's updated certificate, the baseline later steps compare against by exact integer powers at matched dimension. Trust caveat from the source itself: the R5 and R6 builds retain disclosed native-evaluation dependencies, and R9/R10 import the R6 constructions unchanged, so the top of this staircase is not kernel-only. No independent expert endorsement is claimed for any step.",
};

type Row = {
  date: string;
  valueTex: string;
  valueShortTex?: string;
  valueNumeric: number;
  attribution: string;
  sourceUrl: string;
  status: string;
  note?: string;
  /// Attach the row to a catalog entry by slug.
  problemSlug?: string;
};

const ROWS: Row[] = [
  {
    date: "2026-07-31",
    valueTex: "$\\ge 5.294502522149$",
    valueShortTex: "5.294502522149",
    valueNumeric: 5.294502522149,
    attribution:
      "Buys, Polak, Zuiddam, Gao, Itty, Rosin, Carstensen and Reichman",
    sourceUrl: "https://arxiv.org/abs/2607.21517",
    status: "published",
    note: "The published odd-cycles record paper, which set records for seven odd cycles at once with model assistance and formal verification.",
    problemSlug: "shannon-capacity-odd-cycles-records",
  },
  {
    date: "2026-08-10",
    valueTex: "$\\ge 5.295492315784620$",
    valueShortTex: "5.295492315784620",
    valueNumeric: 5.29549231578462,
    attribution: "Buys, Polak and Zuiddam (updated certificate)",
    sourceUrl: BPZ_COMMIT,
    status: "historical",
    note: "The same group's updated construction in dimension 207, pinned at commit aa21eeb. This is the baseline every later step is compared against, by exact integer powers at matched dimension.",
  },
  {
    date: "2026-09-08",
    valueTex: "$\\ge 5.295492477500681$",
    valueShortTex: "5.295492477500681",
    valueNumeric: 5.295492477500681,
    attribution: "Matthew Protti with Astra 6 Pro and Codex GPT-6 Astra",
    sourceUrl: `${REPO}/releases/tag/v0.1.0`,
    status: "published",
    note: "R3, dimension 207. A single replacement at BPZ node x27; the gain in the constructed root is about 1.6e-7.",
  },
  {
    date: "2026-09-08",
    valueTex: "$\\ge 5.295514953483263$",
    valueShortTex: "5.295514953483263",
    valueNumeric: 5.295514953483263,
    attribution: "Matthew Protti with Astra 6 Pro and Codex GPT-6 Astra",
    sourceUrl: `${REPO}/releases/tag/v0.2.0`,
    status: "published",
    note: "R5, dimension 213. Changes the recursive assembly and the finite substitution and terminal tables while keeping the seeds and the seven-family system. Build carries disclosed native-evaluation dependencies.",
  },
  {
    date: "2026-09-09",
    valueTex: "$\\ge 5.295515544509239$",
    valueShortTex: "5.295515544509239",
    valueNumeric: 5.295515544509239,
    attribution: "Matthew Protti with Astra 6 Pro and Codex GPT-6 Astra",
    sourceUrl: `${REPO}/releases/tag/v0.3.0`,
    status: "published",
    note: "R6, dimension 213. Uses avoidance information to get stronger concrete constructions from ordinary 58-letter certificates. Build carries disclosed native-evaluation dependencies.",
  },
  {
    date: "2026-09-09",
    valueTex: "$\\ge 5.295526013632343$",
    valueShortTex: "5.295526013632343",
    valueNumeric: 5.295526013632343,
    attribution: "Matthew Protti with Astra 6 Pro and Codex GPT-6 Astra",
    sourceUrl: `${REPO}/releases/tag/v0.5.0`,
    status: "published",
    note: "R10, dimension 213, and the current record. R9 reached 5.295524149098711 the same day on the same construction and is not given its own step. R9 and R10 change only the terminal code and import every R6 child construction unchanged, so they inherit R6's native-evaluation trust dependencies.",
    problemSlug: "an-improved-lower-bound-for-the-shannon-capacity-of-c-11",
  },
];

/// The catalog entry was listed with R3 as its headline. Protti asked in
/// writing for R10, and the frontier now carries the whole sequence, so the
/// entry states the current bound and points at the staircase for the rest.
const ENTRY_SLUG = "an-improved-lower-bound-for-the-shannon-capacity-of-c-11";
const ENTRY_EDITS: Record<string, unknown> = {
  resultNote:
    "A sequence of explicitly constructed independent sets in strong powers of $C_{11}$, each strictly exceeding the previous root by exact integer comparison at matched dimension. The current bound is $\\Theta(C_{11}) \\ge 5.295526013632343$, from an independent set in $C_{11}^{\\boxtimes 213}$ (R10, 9 September 2026), improving the R3 result of $5.295492477500681$ in dimension 207 that this entry was first listed for, and the Buys-Polak-Zuiddam baseline of $5.295492315784620$. The intermediate steps R5 and R6 and the superseded R9 are recorded on the frontier. The exact capacity remains open, and no upper bound is claimed. The R5, R6, R9 and R10 builds carry disclosed native-evaluation dependencies rather than being kernel-only.",
};

async function connectWithRetry(): Promise<string> {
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

async function main() {
  const db = await connectWithRetry();
  console.log(
    `database: ${db}${db === "vibemathed" ? "  (PRODUCTION)" : ""}\n`,
  );

  const exists = await prisma.$queryRawUnsafe<{ slug: string }[]>(
    `SELECT slug FROM "Frontier" WHERE slug = $1`,
    SLUG,
  );
  console.log(`frontier ${SLUG}: ${exists.length ? "EXISTS" : "free"}`);
  if (exists.length) throw new Error("slug taken");

  // Resolve every entry a row attaches to, and fail loudly rather than
  // silently dropping the link.
  const ids = new Map<string, string>();
  for (const r of ROWS) {
    if (!r.problemSlug) continue;
    const p = await prisma.$queryRawUnsafe<{ id: string }[]>(
      `SELECT id FROM "Problem" WHERE slug = $1 AND status = 'published'`,
      r.problemSlug,
    );
    if (p.length !== 1) throw new Error(`entry not found: ${r.problemSlug}`);
    ids.set(r.problemSlug, p[0].id);
  }

  console.log(
    `\n${FRONTIER.shortName}  (${FRONTIER.direction})  sig=${FRONTIER.significance}`,
  );
  const sorted = [...ROWS].sort((a, b) => a.valueNumeric - b.valueNumeric);
  for (const r of sorted) {
    console.log(
      `  ${r.date}  ${String(r.valueNumeric).padEnd(20)} ${r.status.padEnd(10)} ${r.attribution.slice(0, 40)}${r.problemSlug ? "  [entry]" : ""}`,
    );
  }
  // The staircase must be monotone in the frontier's direction, or a step is
  // mis-transcribed.
  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i].date < sorted[i - 1].date)
      console.log(
        `  NOTE: ${sorted[i].date} improves on a later-dated row (${sorted[i - 1].date})`,
      );
  }
  // Field limits, from prisma/schema.prisma. The first run of this script
  // failed with P2000 - "value too long for the column's type", which names no
  // column - because the dry run only checked resultNote. A dry run that does
  // not check the limits the database enforces is worse than none: it reports
  // success and the write then fails.
  const F_LIMITS: Record<string, number> = {
    name: 120,
    shortName: 60,
    quantity: 300,
    statement: 1500,
    direction: 3,
    field: 80,
    significanceNote: 600,
    historyNote: 600,
  };
  const R_LIMITS: Record<string, number> = {
    date: 10,
    valueTex: 200,
    valueShortTex: 200,
    attribution: 200,
    status: 12,
    note: 400,
  };
  let over = 0;
  console.log("\nfield lengths:");
  for (const [k, lim] of Object.entries(F_LIMITS)) {
    const v = (FRONTIER as Record<string, unknown>)[k];
    if (typeof v !== "string") continue;
    const bad = v.length > lim;
    if (bad) over++;
    console.log(
      `  frontier.${k.padEnd(17)} ${v.length}/${lim}${bad ? "  OVER" : ""}`,
    );
  }
  for (const r of ROWS) {
    for (const [k, lim] of Object.entries(R_LIMITS)) {
      const v = (r as unknown as Record<string, unknown>)[k];
      if (typeof v !== "string") continue;
      if (v.length > lim) {
        over++;
        console.log(`  row ${r.date} ${k}: ${v.length}/${lim}  OVER`);
      }
    }
  }
  if (over) throw new Error(`${over} field(s) over the column limit`);

  console.log(`\nentry edit: ${ENTRY_SLUG}`);
  console.log(`  resultNote ${String(ENTRY_EDITS.resultNote).length}/1000`);
  if (String(ENTRY_EDITS.resultNote).length > 1000)
    throw new Error("resultNote over limit");

  if (!APPLY) {
    console.log("\nDRY RUN - pass --apply to write");
    return;
  }

  const curator = await prisma.user.findFirst({
    where: { pseudonym: "Rasmus Lindahl" },
    select: { id: true },
  });

  const created = await prisma.frontier.create({
    data: {
      ...FRONTIER,
      createdById: curator?.id ?? null,
      rows: {
        create: ROWS.map((r) => ({
          date: r.date,
          valueTex: r.valueTex,
          valueShortTex: r.valueShortTex ?? null,
          valueNumeric: r.valueNumeric,
          attribution: r.attribution,
          sourceUrl: r.sourceUrl,
          status: r.status,
          note: r.note ?? null,
          problemId: r.problemSlug ? ids.get(r.problemSlug)! : null,
        })),
      },
    } as unknown as Prisma.FrontierCreateInput,
    select: { id: true },
  });
  console.log(`created frontier ${SLUG} (${ROWS.length} rows)`);

  await prisma.problem.update({
    where: { slug: ENTRY_SLUG },
    data: ENTRY_EDITS as never,
    select: { id: true },
  });
  console.log(`updated entry headline to R10`);
  void created;

  console.log(
    "\nAPPLIED. /frontier/shannon-capacity-c11 is live; list pages lag until the next deploy.",
  );
}

main().finally(() => prisma.$disconnect());
