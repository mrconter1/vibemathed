// 28 December 2026: the curator inbox, handled (read with scripts/inbox.ts,
// claims checked against the sources first; texts in inbox-2026-12-28.json).
//
// - Vlado Vojdanovski (anonymous): the Chowla entry said the result is
//   conditional on GRH; the Lean Pool port is not. Entry corrected.
// - Luojun (email): public ten days before the paper our Kusner entry
//   cites. Noted and linked. The contact message STAYS OPEN: the curator
//   answers by email and decides about date and lead credit.
// - QuietGander861: asks for a date/significance scatter plot. Answered.
// - HiddenCobra803: correction to an entry declined on 20 December. Answered.
// - VividFalcon328: withdrew two OEIS entries, declined in #127. Answered.
// - RapidOtter372: Lean proof for the ponds entry, included in #127.
// - Comments: ERH now scored 100 like RH and GRH, which it contains; prime gap
//   claims 158, 156 and 152 drawn as candidates; hot spots, Schiffer and
//   Berenstein point to the newer papers.
//
// Idempotent. Dry run by default; --apply writes.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { guardedPrisma } from "./lib/guarded-prisma";
import { checkStoredEntry } from "../src/lib/field-validation";
import { CURATOR_FIELDS, EDITABLE_FIELDS } from "../src/lib/editable";
import { COMMENT_MAX_LENGTH } from "../src/lib/comments";
import { MESSAGE_MAX } from "../src/lib/messages";
import { charLength, canonical } from "../src/lib/char-length";

const APPLY = process.argv.includes("--apply");
const SPECS = [...EDITABLE_FIELDS, ...CURATOR_FIELDS];
const LABEL = new Map<string, string>(SPECS.map((s) => [s.key, s.label]));

type Link = { label: string; url: string; kind: string };
interface EntryEdit {
  slug: string;
  set?: Record<string, string | number>;
  append?: Record<string, string>;
  replace?: Record<string, { from: string; to: string }[]>;
  links?: Link[];
}

interface CommentReply {
  commentId: string;
  slug?: string;
  frontier?: string;
  body: string;
}
interface Row {
  date: string;
  valueTex: string;
  valueNumeric: number;
  attribution: string;
  sourceUrl: string;
  status: string;
  note: string;
}
const DATA = JSON.parse(readFileSync(join(__dirname, "inbox-2026-12-28.json"), "utf8")) as {
  entries: EntryEdit[];
  commentReplies: CommentReply[];
  messages: { scatter: string; nazeeh: string; vivid: string };
  frontier: { rows: Row[]; historyNote: string };
};
const ENTRIES = DATA.entries;
const COMMENT_REPLIES = DATA.commentReplies;
const DIRECT_MESSAGES = DATA.messages;
const FRONTIER = "bounded-prime-gaps";

const SCATTER_CONTACT = "7d372a64-437d-438c-913c-8c1aee6a4410";
const HANDLED_CONTACT = [
  SCATTER_CONTACT,
  "afc536c3-f54c-4890-9f07-68459d0ecf6b",
  "e912b94d-34d3-4ccc-a1f1-740d6f5fa71b",
  "dd337f84-2507-454b-a01a-62a037da8faa",
  "fbc658c8-2695-4509-a57d-03ef67b50991",
];
const DM_ROOTS = {
  nazeeh: "50cdf781-d676-4629-8464-26508300fe06",
  vivid: "716b0cc5-f49b-482c-9b57-be48a04b0f75",
} as const;

const norm = (u: string) => u.trim().replace(/\/+$/, "");

async function main() {
  // Local checks before any database access.
  for (const r of COMMENT_REPLIES) {
    if (r.body.length > COMMENT_MAX_LENGTH) throw new Error(`reply over ${COMMENT_MAX_LENGTH}`);
  }
  const outgoing = [
    ...COMMENT_REPLIES.map((r) => r.body),
    ...Object.values(DIRECT_MESSAGES),
    DATA.frontier.historyNote,
    ...DATA.frontier.rows.map((r) => r.note),
    ...ENTRIES.flatMap((e) => [...Object.values(e.append ?? {}), ...Object.values(e.replace ?? {}).flat().map((r) => r.to), ...(e.links ?? []).map((l) => l.label)]),
  ];
  if (outgoing.some((t) => /—/.test(t))) throw new Error("em dash");
  for (const m of Object.values(DIRECT_MESSAGES)) {
    if (charLength(canonical(m)) > MESSAGE_MAX) throw new Error("direct message over the cap");
  }

  const prisma = guardedPrisma();
  try {
    const [{ db }] = await prisma.$queryRawUnsafe<{ db: string }[]>("SELECT current_database() AS db");
    console.log(`database: ${db}${db === "vibemathed" ? "  (PRODUCTION)" : ""}\n`);
    const curator = await prisma.user.findFirst({
      where: { pseudonym: "Rasmus Lindahl" },
      select: { id: true, pseudonym: true },
    });
    if (!curator) throw new Error("curator not found");

    // ---- entry edits, validated against the merged entry before any write
    const plans: {
      id: string;
      slug: string;
      data: Record<string, string | number>;
      changes: [string, string | null, string][];
      links: Link[];
      base: number;
    }[] = [];
    for (const e of ENTRIES) {
      const p = await prisma.problem.findUnique({
        where: { slug: e.slug },
        include: { links: { select: { url: true, label: true, kind: true } } },
      });
      if (!p) throw new Error(`${e.slug} not found`);
      if (p.status !== "published") throw new Error(`${e.slug} is ${p.status}`);
      const row = p as unknown as Record<string, string | number | null>;
      const want: Record<string, string | number> = { ...(e.set ?? {}) };
      for (const [k, list] of Object.entries(e.replace ?? {})) {
        let text = String(row[k] ?? "");
        for (const r of list) {
          if (text.includes(r.to)) continue;
          if (text.split(r.from).length !== 2) throw new Error(`${e.slug} ${k}: sentence not found exactly once`);
          text = text.replace(r.from, () => r.to);
        }
        want[k] = text;
      }
      for (const [k, add] of Object.entries(e.append ?? {})) {
        const base = String(want[k] ?? row[k] ?? "");
        if (!base.includes(add)) want[k] = `${base}${base ? " " : ""}${add}`;
      }
      const data: Record<string, string | number> = {};
      const changes: [string, string | null, string][] = [];
      for (const [k, v0] of Object.entries(want)) {
        const v = typeof v0 === "string" ? canonical(v0) : v0;
        if (row[k] === v) continue;
        data[k] = v;
        changes.push([k, row[k] === null || row[k] === undefined ? null : String(row[k]), String(v)]);
      }
      const links = (e.links ?? []).filter(
        (l, i, all) => !p.links.some((x) => norm(x.url) === norm(l.url)) && all.findIndex((y) => norm(y.url) === norm(l.url)) === i,
      );
      const v = checkStoredEntry({
        specs: SPECS,
        fields: data,
        links: [...p.links, ...links],
        sourceUrl: p.sourceUrl,
      });
      for (const x of v) console.log(`  RULE ${e.slug}: ${x.field}: ${x.problem}`);
      if (v.length) throw new Error(`${e.slug} would be refused`);
      console.log(`ENTRY    ${e.slug}`);
      for (const [k, o, n] of changes) {
        console.log(`  ${k}: ${k.endsWith("Note") ? `${charLength(o ?? "")} -> ${charLength(n)} chars` : `${o ?? "(empty)"} -> ${n}`}`);
      }
      for (const l of links) console.log(`  + link [${l.kind}] ${l.label}`);
      if (!changes.length && !links.length) console.log("  nothing to change");
      plans.push({ id: p.id, slug: e.slug, data, changes, links, base: p.links.length });
    }

    // ---- comment replies
    const commentPlan: { problemId: string | null; frontierId: string | null; parentId: string; body: string; who: string }[] = [];
    for (const r of COMMENT_REPLIES) {
      const parent = await prisma.comment.findUnique({
        where: { id: r.commentId },
        select: { id: true, userName: true, problemId: true, frontierId: true, problem: { select: { slug: true } }, frontier: { select: { slug: true } } },
      });
      if (!parent) throw new Error(`comment ${r.commentId} missing`);
      if (parent.problem?.slug !== r.slug || parent.frontier?.slug !== r.frontier) throw new Error(`comment ${r.commentId} is on another page`);
      const already = await prisma.comment.findFirst({ where: { parentId: parent.id, userId: curator.id }, select: { id: true } });
      console.log(`COMMENT  reply under ${parent.userName} on ${r.slug ?? r.frontier} (${r.body.length} chars)${already ? "  ALREADY REPLIED - skip" : ""}`);
      if (!already) commentPlan.push({ problemId: parent.problemId, frontierId: parent.frontierId, parentId: parent.id, body: r.body, who: parent.userName ?? "?" });
    }

    // ---- direct messages
    const dmPlan: { userId: string; body: string; parentId: string | null; kind: string; problemId: string | null; label: string }[] = [];
    const queueDm = async (label: string, userId: string | null, body: string, parentId: string | null, kind: string, problemId: string | null) => {
      if (!userId) {
        console.log(`MESSAGE  ${label}: no account, skipped`);
        return;
      }
      const dup = await prisma.directMessage.findFirst({ where: { userId, senderId: curator.id, body }, select: { id: true } });
      console.log(`MESSAGE  ${label} (${body.length} chars)${dup ? "  ALREADY SENT - skip" : ""}`);
      if (!dup) dmPlan.push({ userId, body, parentId, kind, problemId, label });
    };
    const scatter = await prisma.siteMessage.findUnique({ where: { id: SCATTER_CONTACT }, select: { userId: true } });
    await queueDm("QuietGander861", scatter?.userId ?? null, DIRECT_MESSAGES.scatter, null, "note", null);
    const roots: { id: string; readAt: Date | null }[] = [];
    for (const key of ["nazeeh", "vivid"] as const) {
      const root = await prisma.directMessage.findUnique({
        where: { id: DM_ROOTS[key] },
        select: { id: true, senderId: true, userId: true, readAt: true },
      });
      if (!root || root.userId !== curator.id) throw new Error(`${key}: message is not addressed to the curator`);
      roots.push(root);
      await queueDm(key, root.senderId, DIRECT_MESSAGES[key], root.id, "reply", null);
    }

    // ---- frontier rows, candidates only: they never move the drawn best
    const frontier = await prisma.frontier.findUnique({ where: { slug: FRONTIER }, include: { rows: true } });
    if (!frontier) throw new Error(`${FRONTIER} not found`);
    if (DATA.frontier.historyNote.length > 600) throw new Error("historyNote over 600");
    const newRows = DATA.frontier.rows.filter((r) => !frontier.rows.some((x) => x.valueNumeric === r.valueNumeric));
    for (const r of newRows) {
      if (r.note.length > 400 || r.attribution.length > 200 || r.status !== "candidate") throw new Error(`row ${r.valueNumeric} refused`);
      console.log(`FRONTIER ${FRONTIER}: + ${r.date} ${r.valueNumeric} (${r.status}) ${r.attribution}`);
    }

    // ---- contact messages to mark handled
    const contactPlan: string[] = [];
    for (const id of HANDLED_CONTACT) {
      const m = await prisma.siteMessage.findUnique({ where: { id }, select: { status: true } });
      if (!m) throw new Error(`contact message ${id} missing`);
      console.log(`CONTACT  ${id.slice(0, 8)} ${m.status} -> ${m.status === "open" ? "mark handled" : "already handled"}`);
      if (m.status === "open") contactPlan.push(id);
    }

    if (!APPLY) {
      console.log("\nDRY RUN - pass --apply to write");
      return;
    }

    for (const p of plans) {
      if (!p.changes.length && !p.links.length) continue;
      await prisma.$transaction([
        prisma.problem.update({
          where: { id: p.id },
          data: {
            ...p.data,
            ...(p.links.length ? { links: { create: p.links.map((l, i) => ({ ...l, position: p.base + i })) } } : {}),
          } as never,
        }),
        ...(p.changes.length
          ? [
              prisma.problemActivity.createMany({
                data: p.changes.map(([k, o, n]) => ({
                  problemId: p.id,
                  userId: curator.id,
                  userName: curator.pseudonym,
                  type: "updated" as const,
                  field: LABEL.get(k) ?? k,
                  oldValue: o,
                  newValue: n,
                })),
              }),
            ]
          : []),
      ]);
      console.log(`updated ${p.slug}`);
    }
    for (const c of commentPlan) {
      await prisma.comment.create({
        data: { problemId: c.problemId, frontierId: c.frontierId, parentId: c.parentId, userId: curator.id, userName: curator.pseudonym, body: c.body },
      });
      console.log(`replied to ${c.who}`);
    }
    for (const d of dmPlan) {
      await prisma.directMessage.create({
        data: {
          userId: d.userId,
          senderId: curator.id,
          senderName: curator.pseudonym,
          kind: d.kind,
          body: d.body,
          problemId: d.problemId,
          parentId: d.parentId,
        },
      });
      console.log(`sent message to ${d.label}`);
    }
    for (const root of roots) {
      if (root.readAt === null) await prisma.directMessage.update({ where: { id: root.id }, data: { readAt: new Date() } });
    }
    if (newRows.length || frontier.historyNote !== DATA.frontier.historyNote) {
      await prisma.frontier.update({
        where: { id: frontier.id },
        data: { historyNote: DATA.frontier.historyNote, rows: { create: newRows } },
      });
      console.log(`frontier: ${newRows.length} row(s) added`);
    }
    for (const id of contactPlan) {
      await prisma.siteMessage.update({ where: { id }, data: { status: "handled", handledAt: new Date() } });
      console.log(`handled contact ${id.slice(0, 8)}`);
    }
    console.log("\nAPPLIED. Entry pages, lists and stats lag up to an hour.");
  } finally {
    await prisma.$disconnect();
  }
}

main();
