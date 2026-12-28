import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { SORTS, NUMERIC_KEYS, normalizeListSettings, sortValue, unassessedLast } from "@/lib/list-settings";
import { eligible, monthlyPeaks } from "@/lib/monthly-peak";
import { CURATOR_KEYS, EDITABLE_FIELDS, EDITABLE_KEYS } from "@/lib/editable";
import { assertProblem, type CardEntry, type ChartProblem } from "@/lib/problems";
import seed from "@/data/problems.json";

// The miss behind this file: on 28 December 2026 new reviews began to write
// "what the result adds" into `significance`, the field that means "how much
// the problem mattered before the solve". One column then held two units, and
// the scatter, the monthly peak chart and the significance sort ranked them
// against each other. They are two fields now, and nothing here may let one
// stand in for the other.

const card = (significance: number | null, contribution: number | null) =>
  ({ significance, contribution }) as CardEntry;

describe("sorting keeps the two scores apart", () => {
  it("sorts by significance without looking at contribution", () => {
    expect(sortValue(card(20, 90), "significance", "all")).toBe(20);
    expect(sortValue(card(null, 90), "significance", "all")).toBe(-1);
  });

  it("sorts by contribution without looking at significance", () => {
    expect(sortValue(card(90, 20), "contribution", "all")).toBe(20);
    expect(sortValue(card(90, null), "contribution", "all")).toBe(-1);
  });

  it("treats a score of zero as assessed", () => {
    expect(sortValue(card(90, 0), "contribution", "all")).toBe(0);
    expect(unassessedLast(card(1, 0), card(1, null), "contribution")).toBeLessThan(0);
  });

  it("sinks unassessed entries in either direction, on that sort only", () => {
    const some = card(5, 30);
    const none = card(90, null);
    expect(unassessedLast(some, none, "contribution")).toBeLessThan(0);
    expect(unassessedLast(none, some, "contribution")).toBeGreaterThan(0);
    expect(unassessedLast(none, none, "contribution")).toBe(0);
    expect(unassessedLast(none, some, "significance")).toBe(0);
  });

  it("offers contribution as a remembered, descending-first sort", () => {
    expect(SORTS.map((s) => s.key)).toContain("contribution");
    expect(NUMERIC_KEYS).toContain("contribution");
    expect(normalizeListSettings({ sortKey: "contribution" }).sortKey).toBe("contribution");
  });
});

describe("charts use significance only", () => {
  const p = (slug: string, significance: number | null, contribution: number) =>
    ({ slug, name: slug, solveDate: "2026-01-05", resolution: "resolved", significance, contribution }) as unknown as ChartProblem;

  it("ranks the monthly peak by significance and ignores contribution", () => {
    const [row] = monthlyPeaks([p("weighty", 40, 5), p("big-step", 10, 95)], "2026-01-31");
    expect(row.top?.slug).toBe("weighty");
    expect(row.significance).toBe(40);
    expect(eligible(p("only-contribution", null, 95))).toBe(false);
  });

  it("never hands contribution to a chart", () => {
    // Fails to compile if the field joins the chart projection.
    const absent: "contribution" extends keyof ChartProblem ? never : true = true;
    expect(absent).toBe(true);
  });

  // The scatter and the highlights build their rows inside components, so the
  // source is what can be checked: no property of that name is read or passed.
  const READS_CONTRIBUTION = /\.contribution(Note)?\b|\bcontribution(Note)?\s*[:?]|\{[^}]*\bcontribution\b[^}]*\}\s*=/;
  const src = join(process.cwd(), "src");
  const charts = readdirSync(join(src, "components"))
    .filter((f) => /Chart.*\.tsx$/.test(f))
    .map((f) => `components/${f}`);

  it("finds the charts", () => {
    expect(charts).toEqual(expect.arrayContaining(["components/ReferencesChart.tsx", "components/PeakChart.tsx"]));
    expect("y: p.significance ?? p.contribution").toMatch(READS_CONTRIBUTION);
    expect("contribution: p.x").toMatch(READS_CONTRIBUTION);
  });

  it.each([
    ...charts,
    "app/stats/page.tsx",
    "components/Highlights.tsx",
    "components/HighlightPreview.tsx",
    "lib/monthly-peak.ts",
    "lib/scatter-labels.ts",
  ])("%s does not read contribution", (file) => {
    expect(readFileSync(join(src, file), "utf8")).not.toMatch(READS_CONTRIBUTION);
  });
});

describe("validation", () => {
  const base = seed[0] as Record<string, unknown>;

  it.each(["significance", "contribution"])("accepts %s as an integer 0-100, null or absent", (key) => {
    for (const v of [0, 28, 100, null, undefined]) {
      expect(() => assertProblem({ ...base, [key]: v }, 0)).not.toThrow();
    }
  });

  it.each(["significance", "contribution"])("refuses any other %s", (key) => {
    for (const v of [-1, 101, 28.5, "28", NaN]) {
      expect(() => assertProblem({ ...base, [key]: v }, 0)).toThrow(`"${key}" must be an integer 0-100`);
    }
  });

  it("refuses a contribution note that is not text", () => {
    expect(() => assertProblem({ ...base, contributionNote: 5 }, 0)).toThrow('"contributionNote"');
  });
});

describe("editing", () => {
  it("keeps the contribution note with curators, and the scores off every form", () => {
    expect(CURATOR_KEYS).toContain("contributionNote");
    expect(EDITABLE_KEYS).not.toContain("contributionNote");
    for (const key of ["significance", "contribution"]) {
      expect([...EDITABLE_FIELDS.map((f) => f.key), ...CURATOR_KEYS] as string[]).not.toContain(key);
    }
  });

  // updateProblem compares the posted text with the stored one. A note missing
  // from its select reads as empty, so every save by a curator logged the
  // unchanged note as new and a note could not be cleared. significanceNote was
  // missing until this test.
  it.each(["significanceNote", "contributionNote"])("update-problem loads the stored %s", (key) => {
    const source = readFileSync(join(process.cwd(), "src/app/actions/update-problem.ts"), "utf8");
    expect(source).toMatch(new RegExp(`\\b${key}: true`));
  });
});
