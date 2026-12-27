// Read-only: everything waiting for the curator. Open contact messages, open
// entry reports, unread direct messages sent to the curator by readers, and
// recent comments the curator has not answered. Writes nothing.
//
//   bash scripts/prod.sh scripts/inbox.ts            # last 21 days of comments
//   bash scripts/prod.sh scripts/inbox.ts --days 60

import { guardedPrisma } from "./lib/guarded-prisma";

const prisma = guardedPrisma();
const daysArg = process.argv.indexOf("--days");
const DAYS = daysArg > 0 ? Number(process.argv[daysArg + 1]) || 21 : 21;

const day = (d: Date) => d.toISOString().slice(0, 16).replace("T", " ");

async function main() {
  const curator = await prisma.user.findFirst({
    where: { pseudonym: "Rasmus Lindahl" },
    select: { id: true, pseudonym: true },
  });
  if (!curator) throw new Error("curator account not found");

  const contact = await prisma.siteMessage.findMany({
    where: { status: "open" },
    orderBy: { createdAt: "asc" },
  });
  console.log(`== CONTACT MESSAGES (open): ${contact.length}`);
  for (const m of contact) {
    console.log(`\n[${m.id}] ${day(m.createdAt)}  topic=${m.topic}  from=${m.userName ?? "anonymous"}  replyTo=${m.replyTo ?? "-"}`);
    console.log(m.body);
  }

  const reports = await prisma.problemReport.findMany({
    where: { status: "open" },
    orderBy: { createdAt: "asc" },
    include: { problem: { select: { slug: true, name: true } }, frontier: { select: { id: true } } },
  });
  console.log(`\n== ENTRY REPORTS (open): ${reports.length}`);
  for (const r of reports) {
    console.log(`\n[${r.id}] ${day(r.createdAt)}  by=${r.userName ?? "anonymous"}  entry=${r.problem?.slug ?? (r.frontier ? `frontier ${r.frontier.id}` : "-")}`);
    console.log(r.body);
  }

  const unread = await prisma.directMessage.findMany({
    where: { userId: curator.id, readAt: null, NOT: { senderId: curator.id } },
    orderBy: { createdAt: "asc" },
    include: { problem: { select: { slug: true } } },
  });
  console.log(`\n== DIRECT MESSAGES TO THE CURATOR (unread): ${unread.length}`);
  for (const m of unread) {
    console.log(`\n[${m.id}] ${day(m.createdAt)}  from=${m.senderName ?? "?"}  kind=${m.kind}  entry=${m.problem?.slug ?? "-"}  thread=${m.parentId ?? "root"}`);
    if (m.subject) console.log(`subject: ${m.subject}`);
    console.log(m.body);
  }

  const since = new Date(Date.now() - DAYS * 86400_000);
  const comments = await prisma.comment.findMany({
    where: { createdAt: { gte: since }, deletedAt: null, NOT: { userId: curator.id } },
    orderBy: { createdAt: "asc" },
    include: { problem: { select: { slug: true } }, replies: { select: { userId: true } } },
  });
  const open = comments.filter((c) => !c.replies.some((r) => r.userId === curator.id));
  console.log(`\n== COMMENTS in the last ${DAYS} days not answered by the curator: ${open.length} of ${comments.length}`);
  for (const c of open) {
    console.log(`\n[${c.id}] ${day(c.createdAt)}  ${c.userName ?? "anonymous"}  on ${c.problem?.slug ?? "frontier"}  ${c.parentId ? "(reply)" : "(top level)"}`);
    console.log(c.body.length > 700 ? `${c.body.slice(0, 700)}...` : c.body);
  }
}

main().finally(() => prisma.$disconnect());
