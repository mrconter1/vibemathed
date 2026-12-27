import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// The miss behind this test: in December 2026 three one-minute counters on the
// home page rebuilt it every minute, and each rebuild re-read the full catalog.
// That used up the database's monthly quota and took sign-in down. The shortest
// cache life on a page decides for the whole page, so a page that reads the
// catalog or the membership must not also use a read that lives for minutes.

const SRC = join(process.cwd(), "src");
const EXPENSIVE = ["getPublishedProblems", "getMemberDirectory"];

/// Exported function name -> its source, up to the next export.
const reads = new Map(
  readFileSync(join(SRC, "lib", "data.ts"), "utf8")
    .split(/^export async function /m)
    .slice(1)
    .map((body) => [body.match(/^\w+/)![0], body.split(/^export /m)[0]]),
);

const pages = readdirSync(join(SRC, "app"), { recursive: true, encoding: "utf8" })
  .filter((f) => /(^|[\\/])page\.tsx$/.test(f))
  .map((f) => {
    const page = readFileSync(join(SRC, "app", f), "utf8");
    // The front page's reads live in a component its two routes share.
    const source = page.includes('"@/components/HomeView"')
      ? page + readFileSync(join(SRC, "components", "HomeView.tsx"), "utf8")
      : page;
    const used = [...reads.keys()].filter((name) => source.includes(`${name}(`));
    return { file: f.replaceAll("\\", "/"), used };
  })
  .filter((p) => p.used.some((name) => EXPENSIVE.includes(name)));

describe("cache life on pages that read the whole catalog", () => {
  it("finds the pages it is meant to guard", () => {
    expect(pages.map((p) => p.file)).toEqual(
      expect.arrayContaining(["page.tsx", "my-view/page.tsx", "stats/page.tsx", "users/page.tsx"]),
    );
  });

  it.each(pages)("$file uses no short-lived read", ({ used }) => {
    const short = used.filter((name) =>
      /cacheLife\("(seconds|minutes)"\)/.test(reads.get(name)!),
    );
    expect(short).toEqual([]);
  });
});
