// 28 December 2026: separate the two measures that shared `significance`.
//
// PR 131 made new reviews score what a result adds beyond earlier work, in the
// same field that holds how much the problem mattered before it was solved. The
// seven entries of the third round that day (review-2026-12-28c.json) were
// scored that way. For each of them this script
//
//   1. moves significance and its note to contribution and contributionNote,
//      without the "v3: " prefix, and
//   2. sets a new significance and note for the problem's standing before the
//      solve, from public/significance-prompt.md, compared with neighbours in
//      the catalog as it was before that round (1,654 entries). The scores
//      are proposals by Claude Opus 5.6, for the site owner to approve before
//      anyone runs --apply.
//
// It refuses to write anything if any of the seven holds other values than the
// ones expected, so a hand edit made in between is never overwritten. An entry
// already split is skipped, so the script can be run again.
//
// Needs the contribution columns (npm run db:push) to exist first.
// Dry run by default; --lint checks the data with no database; --apply writes.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { guardedPrisma } from "./lib/guarded-prisma";
import { checkStoredEntry } from "../src/lib/field-validation";
import { CURATOR_FIELDS, EDITABLE_FIELDS } from "../src/lib/editable";
import { charLength, canonical } from "../src/lib/char-length";

const APPLY = process.argv.includes("--apply");
const LINT = process.argv.includes("--lint");
const SPECS = [...EDITABLE_FIELDS, ...CURATOR_FIELDS];
const EXPECTED = 7;
const PREFIX = "v3: ";
const NOTE_MAX = 600;

interface Scores {
  significance: number | null;
  significanceNote: string | null;
  contribution: number | null;
  contributionNote: string | null;
}

interface Entry {
  slug: string;
  /// What the entry holds now, on the contribution basis.
  expected: { significance: number; significanceNote: string };
  /// The problem-standing score that replaces it.
  standing: { significance: number; significanceNote: string };
}

const read = (file: string) => JSON.parse(readFileSync(join(__dirname, file), "utf8"));
const ENTRIES = (read("split-contribution-2026-12-28.json") as { entries: Entry[] }).entries;

const before = (e: Entry): Scores => ({ ...e.expected, contribution: null, contributionNote: null });
const after = (e: Entry): Scores => ({
  ...e.standing,
  contribution: e.expected.significance,
  contributionNote: e.expected.significanceNote.slice(PREFIX.length),
});

const FIELDS: { key: keyof Scores; label: string }[] = [
  { key: "significance", label: "Significance" },
  { key: "significanceNote", label: "Significance note" },
  { key: "contribution", label: "Contribution" },
  { key: "contributionNote", label: "Contribution note" },
];
const same = (a: Scores, b: Scores) => FIELDS.every(({ key }) => a[key] === b[key]);
const text = (v: string | number | null) => (v === null ? null : String(v));

function lint(): number {
  let bad = 0;
  const fail = (slug: string, why: string) => {
    console.log(`  BAD ${slug}: ${why}`);
    bad++;
  };
  // The expected values must be exactly what the review round wrote.
  const reviewed = new Map(
    (read("review-2026-12-28c.json") as {
      decisions: { slug: string; edits: { significance: number; significanceNote: string } }[];
    }).decisions.map((d) => [d.slug, d.edits]),
  );
  for (const e of ENTRIES) {
    const next = after(e);
    console.log(
      `${e.slug.slice(0, 60).padEnd(60)} significance ${e.expected.significance} -> ${next.significance}, contribution ${next.contribution}`,
    );
    const r = reviewed.get(e.slug);
    if (!r) fail(e.slug, "not in the review round");
    else if (r.significance !== e.expected.significance || r.significanceNote !== e.expected.significanceNote)
      fail(e.slug, "expected values differ from the review round");
    if (!e.expected.significanceNote.startsWith(PREFIX)) fail(e.slug, "expected note has no v3 prefix");
    for (const s of [next.significance, next.contribution])
      if (s === null || !Number.isInteger(s) || s < 0 || s > 100) fail(e.slug, `score ${s} is not an integer 0-100`);
    for (const note of [next.significanceNote, next.contributionNote]) {
      if (!note || note !== canonical(note)) fail(e.slug, "note empty or not canonical");
      else if (charLength(note) > NOTE_MAX) fail(e.slug, `note ${charLength(note)}/${NOTE_MAX}`);
      if (note && /^v3:/i.test(note)) fail(e.slug, "note still carries the v3 prefix");
      if (note && /[\u2014$]/.test(note)) fail(e.slug, "em dash or math in a note");
    }
    for (const x of checkStoredEntry({ specs: SPECS, fields: { ...next }, links: [] })) fail(e.slug, `${x.field}: ${x.problem}`);
  }
  if (new Set(ENTRIES.map((e) => e.slug)).size !== EXPECTED) fail("all", `expected ${EXPECTED} distinct entries`);
  return bad;
}

async function main() {
  const bad = lint();
  if (LINT) {
    console.log(bad ? `\n${bad} local violation(s)` : "\nlocal checks ok");
    process.exitCode = bad ? 1 : 0;
    return;
  }
  if (bad) throw new Error(`${bad} local violation(s) - nothing written`);

  const prisma = guardedPrisma();
  try {
    const [{ db }] = await prisma.$queryRawUnsafe<{ db: string }[]>("SELECT current_database() AS db");
    console.log(`\ndatabase: ${db}${db === "vibemathed" ? "  (PRODUCTION)" : ""}\n`);

    // Every entry is checked before any is written.
    const plan: { id: string; entry: Entry }[] = [];
    const refused: string[] = [];
    for (const entry of ENTRIES) {
      const cur = await prisma.problem.findUnique({
        where: { slug: entry.slug },
        select: {
          id: true,
          status: true,
          significance: true,
          significanceNote: true,
          contribution: true,
          contributionNote: true,
        },
      });
      const short = entry.slug.slice(0, 60);
      if (!cur || cur.status !== "published") {
        console.log(`REFUSED  ${short}: ${cur ? `is ${cur.status}` : "not found"}`);
        refused.push(entry.slug);
      } else if (same(cur, after(entry))) {
        console.log(`DONE     ${short}: already split`);
      } else if (same(cur, before(entry))) {
        console.log(`SPLIT    ${short}: significance ${cur.significance} -> ${entry.standing.significance}, contribution -> ${cur.significance}`);
        plan.push({ id: cur.id, entry });
      } else {
        const differs = FIELDS.filter(({ key }) => cur[key] !== before(entry)[key]).map((f) => f.label);
        console.log(`REFUSED  ${short}: unexpected ${differs.join(", ")}`);
        refused.push(entry.slug);
      }
    }

    // Anything else that was scored on the other basis needs its own decision.
    const others = await prisma.problem.findMany({
      where: {
        status: "published",
        significanceNote: { startsWith: "v3:", mode: "insensitive" },
        slug: { notIn: ENTRIES.map((e) => e.slug) },
      },
      select: { slug: true, significance: true },
      orderBy: { slug: "asc" },
    });
    console.log(`\nother published entries with a v3: note: ${others.length}`);
    for (const o of others) console.log(`  ${o.significance}  ${o.slug}`);

    if (refused.length) throw new Error(`${refused.length} entr${refused.length === 1 ? "y" : "ies"} refused - nothing written`);
    if (!APPLY) {
      console.log(`\nDRY RUN - ${plan.length} to split, pass --apply to write`);
      return;
    }

    const curator = await prisma.user.findFirst({
      where: { pseudonym: "Rasmus Lindahl" },
      select: { id: true, pseudonym: true },
    });
    if (!curator) throw new Error("curator not found on this database");

    for (const { id, entry } of plan) {
      const was = before(entry);
      const next = after(entry);
      await prisma.$transaction([
        // The old values are part of the condition, so an edit that lands
        // between the check above and this write fails it.
        prisma.problem.update({ where: { id, ...was }, data: { ...next } }),
        prisma.problemActivity.createMany({
          data: FIELDS.filter(({ key }) => was[key] !== next[key]).map(({ key, label }) => ({
            problemId: id,
            userId: curator.id,
            userName: curator.pseudonym,
            type: "updated" as const,
            field: label,
            oldValue: text(was[key]),
            newValue: text(next[key]),
          })),
        }),
      ]);
      console.log(`split: ${entry.slug}`);
    }
    console.log("\nAPPLIED. Lists and stats lag up to an hour.");
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exitCode = 1;
});
