import type { Metadata } from "next";
import { Suspense } from "react";
import { cookies } from "next/headers";
import { SETTINGS_COOKIE, readSettingsCookie } from "@/lib/list-settings";
import { EntryList, HomeView } from "@/components/HomeView";

/// The front page for a reader who has a remembered view. Reached only through
/// the rewrite in next.config.ts, so the address stays "/"; the canonical and
/// noindex cover anyone who types this path.
export const metadata: Metadata = {
  alternates: { canonical: "/" },
  robots: { index: false, follow: true },
};

/// Behind Suspense because it reads a cookie, which under Cache Components
/// must sit behind a boundary. The rest of the page stays prerendered.
async function RememberedList() {
  const store = await cookies();
  const initial = readSettingsCookie(store.get(SETTINGS_COOKIE)?.value);
  return <EntryList initial={initial} />;
}

export default function MyView() {
  return (
    <HomeView
      list={
        // The fallback reserves the list's shape so the streamed cards do not
        // push the footer around when they land.
        <Suspense
          fallback={
            <div className="space-y-3" aria-hidden>
              {Array.from({ length: 6 }).map((_, i) => (
                <div
                  key={i}
                  className="h-28 rounded-lg border border-[var(--hairline)] bg-[var(--paper-raised)]"
                />
              ))}
            </div>
          }
        >
          <RememberedList />
        </Suspense>
      }
    />
  );
}
