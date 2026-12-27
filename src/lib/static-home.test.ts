import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import nextConfig from "../../next.config";
import { SETTINGS_COOKIE } from "@/lib/list-settings";

// The miss behind this test: the front page read one cookie, so no visit could
// be served from the CDN and the server resent the whole list every time. That
// was most of the December 2026 hosting bill.
const source = (file: string) =>
  readFileSync(join(process.cwd(), "src", file), "utf8");

describe("the front page stays cacheable", () => {
  it.each(["app/page.tsx", "components/HomeView.tsx"])(
    "%s reads nothing about the request",
    (file) => {
      expect(source(file)).not.toMatch(
        /next\/headers|searchParams|connection\(|force-dynamic/,
      );
    },
  );

  it("sends only readers with a remembered view to the personal copy", async () => {
    const rewrites = await nextConfig.rewrites!();
    expect(rewrites).toMatchObject({
      beforeFiles: [
        {
          source: "/",
          has: [{ type: "cookie", key: SETTINGS_COOKIE }],
          destination: "/my-view",
        },
      ],
    });
  });
});
