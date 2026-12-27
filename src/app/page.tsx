import type { Metadata } from "next";
import { DEFAULT_SETTINGS } from "@/lib/list-settings";
import { EntryList, HomeView } from "@/components/HomeView";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

/// The front page, the same for everyone, so the CDN can serve it whole.
///
/// Nothing here may read a cookie, a header or the query string. It used to
/// read the remembered-view cookie, and that one read made the server rebuild
/// and resend the entire list on every visit, about 4 MB each time, which was
/// most of the hosting bill. A reader who has that cookie is rewritten to
/// src/app/my-view instead (next.config.ts), at this same address.
export default function Home() {
  return <HomeView list={<EntryList initial={DEFAULT_SETTINGS} />} />;
}
