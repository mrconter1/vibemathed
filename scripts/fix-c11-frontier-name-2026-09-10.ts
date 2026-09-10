// Frontier.name is rendered RAW on /frontier/[slug] (line 127 of its page)
// and used verbatim as the metadata title, unlike `quantity`, which goes
// through <TeX>. The C11 frontier went in with "$C_{11}$" in its name, so the
// heading showed the dollar signs. Every existing frontier uses Unicode in
// name and shortName for exactly this reason - "Matrix multiplication ω".
//
// Dry run by default. Pass --apply to write.
import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();
const APPLY = process.argv.includes("--apply");
const SLUG = "shannon-capacity-c11";
const NAME = "Lower bounds for the Shannon capacity of C₁₁";
async function main() {
  for (let a = 0; a < 8; a++) {
    try {
      await prisma.$queryRawUnsafe("SELECT 1");
      break;
    } catch {
      await new Promise((r) => setTimeout(r, 4000));
    }
  }
  const [{ db }] = await prisma.$queryRawUnsafe<{ db: string }[]>(
    "SELECT current_database() AS db",
  );
  console.log(`database: ${db}`);
  const cur = await prisma.$queryRawUnsafe<{ name: string }[]>(
    `SELECT name FROM "Frontier" WHERE slug=$1`,
    SLUG,
  );
  if (!cur.length) throw new Error("frontier not found");
  console.log(`  before: ${cur[0].name}`);
  console.log(`  after : ${NAME}   (${NAME.length}/120)`);
  console.log(
    "\n=== do any other frontiers carry TeX in name or shortName? ===",
  );
  const all = await prisma.$queryRawUnsafe<
    { slug: string; name: string; shortName: string }[]
  >(`SELECT slug, name, "shortName" FROM "Frontier" ORDER BY slug`);
  for (const f of all) {
    const tex = f.name.includes("$") || f.shortName.includes("$");
    console.log(`  ${tex ? "TEX " : "    "} ${f.slug}: ${f.name}`);
  }
  if (!APPLY) {
    console.log("\nDRY RUN - pass --apply to write");
    return;
  }
  await prisma.$executeRawUnsafe(
    `UPDATE "Frontier" SET name = $1 WHERE slug = $2`,
    NAME,
    SLUG,
  );
  console.log("\nAPPLIED.");
}
main().finally(() => prisma.$disconnect());
