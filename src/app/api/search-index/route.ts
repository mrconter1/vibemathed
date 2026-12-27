import { getSearchProseMap } from "@/lib/data";

// The slug -> long-prose map behind full-text search (statement, notes, AI
// role, link labels). The entry list fetches it once, the first time someone
// types in the search box; until then searches cover the card fields only.

export async function GET() {
  const map = await getSearchProseMap();
  return Response.json(map, {
    headers: {
      // An hour at the CDN, like the pages that use this. Every miss reads
      // the prose of the whole catalog from the database.
      "Cache-Control": "public, max-age=60, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
