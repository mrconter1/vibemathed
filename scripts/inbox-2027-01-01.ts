// 1 January 2027: the curator inbox (read with scripts/inbox.ts, claims checked
// against the sources first; texts in inbox-2027-01-01.json).
//
// - Luojun (email): right about priority on Kusner, so the date and the credit
//   change. The answer goes by email, outside this script.
// - Tae Coshida: the homotopy types statement audited again. Answered.
// - Pink (report): an earlier proof by Casper exists. Entry re-sourced.
// - MellowGander562 (comment): a second proof for mixing shifts. Noted.
//
// Everything specific is in the json, so the next round can copy this file and
// change only the header and the json name. Idempotent. Dry run by default;
// --apply writes.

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
  set?: Record<string, string | number | string[]>;
  append?: Record<string, string>;
  replace?: Record<string, { from: string; to: string }[]>;
  links?: Link[];
  unlink?: string[];
}

interface CommentReply {
  commentId: string;
  slug?: string;
  frontier?: string;
  body: string;
}
interface Dm {
  /// Exactly one: the account that submitted this entry, or that filed this report.
  submitterOf?: string;
  reporterOf?: string;
  kind: string;
  body: string;
}
const DATA = JSON.parse(readFileSync(join(__dirname, "inbox-2027-01-01.json"), "utf8")) as {
  entries: EntryEdit[];
  commentReplies: CommentReply[];
  directMessages: Dm[];
  handledContacts: string[];
  handledReports: string[];
};
const ENTRIES = DATA.entries;
const COMMENT_REPLIES = DATA.commentReplies;
const norm = (u: string) => u.trim().replace(/\/+$/, "");

async function main() {
  // Local checks before any database access.
  for (const r of COMMENT_REPLIES) {
    if (r.body.length > COMMENT_MAX_LENGTH) throw new Error(`reply over ${COMMENT_MAX_LENGTH}`);
  }
  const outgoing = [
    ...COMMENT_REPLIES.map((r) => r.body),
    ...DATA.directMessages.map((m) => m.body),
    ...ENTRIES.flatMap((e) => [...Object.values(e.set ?? {}).map(String), ...Object.values(e.append ?? {}), ...Object.values(e.replace ?? {}).flat().map((r) => r.to), ...(e.links ?? []).map((l) => l.label)]),
  ];
  if (outgoing.some((t) => /—/.test(t))) throw new Error("em dash");
  for (const m of DATA.directMessages) {
    if (charLength(canonical(m.body)) > MESSAGE_MAX) throw new Error("direct message over the cap");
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
      data: Record<string, string | number | string[]>;
      changes: [string, string | null, string][];
      links: Link[];
      unlink: string[];
      base: number;
    }[] = [];
    for (const e of ENTRIES) {
      const p = await prisma.problem.findUnique({
        where: { slug: e.slug },
        include: { links: { select: { url: true, label: true, kind: true } } },
      });
      if (!p) throw new Error(`${e.slug} not found`);
      if (p.status !== "published") throw new Error(`${e.slug} is ${p.status}`);
      const row = p as unknown as Record<string, string | number | string[] | null>;
      const want: Record<string, string | number | string[]> = { ...(e.set ?? {}) };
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
      const data: Record<string, string | number | string[]> = {};
      const changes: [string, string | null, string][] = [];
      for (const [k, v0] of Object.entries(want)) {
        const v = typeof v0 === "string" ? canonical(v0) : v0;
        if (JSON.stringify(row[k]) === JSON.stringify(v)) continue;
        data[k] = v;
        changes.push([k, row[k] === null || row[k] === undefined ? null : String(row[k]), String(v)]);
      }
      const unlink = (e.unlink ?? []).filter((u) => p.links.some((x) => x.url === u));
      const kept = p.links.filter((x) => !unlink.includes(x.url));
      const links = (e.links ?? []).filter(
        (l, i, all) => !p.links.some((x) => norm(x.url) === norm(l.url)) && all.findIndex((y) => norm(y.url) === norm(l.url)) === i,
      );
      const v = checkStoredEntry({
        specs: SPECS,
        fields: data,
        links: [...kept, ...links],
        sourceUrl: (data.sourceUrl as string | undefined) ?? p.sourceUrl,
      });
      for (const x of v) console.log(`  RULE ${e.slug}: ${x.field}: ${x.problem}`);
      if (v.length) throw new Error(`${e.slug} would be refused`);
      if (kept.length + links.length > 16) throw new Error(`${e.slug}: over 16 links`);
      console.log(`ENTRY    ${e.slug}`);
      for (const [k, o, n] of changes) {
        console.log(`  ${k}: ${k.endsWith("Note") ? `${charLength(o ?? "")} -> ${charLength(n)} chars` : `${o ?? "(empty)"} -> ${n}`}`);
      }
      for (const l of links) console.log(`  + link [${l.kind}] ${l.label}`);
      for (const u of unlink) console.log(`  - link ${u}`);
      if (!changes.length && !links.length && !unlink.length) console.log("  nothing to change");
      plans.push({ id: p.id, slug: e.slug, data, changes, links, unlink, base: p.links.length });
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
    for (const m of DATA.directMessages) {
      const entry = m.submitterOf
        ? await prisma.problem.findUnique({ where: { slug: m.submitterOf }, select: { id: true, submittedById: true } })
        : null;
      const report = m.reporterOf
        ? await prisma.problemReport.findUnique({ where: { id: m.reporterOf }, select: { userId: true, problemId: true } })
        : null;
      if (!entry && !report) throw new Error("direct message without a recipient");
      await queueDm(m.submitterOf ?? `reporter ${m.reporterOf}`, entry?.submittedById ?? report?.userId ?? null, m.body, null, m.kind, entry?.id ?? report?.problemId ?? null);
    }

    // ---- contact messages to mark handled
    const contactPlan: string[] = [];
    for (const id of DATA.handledContacts) {
      const m = await prisma.siteMessage.findUnique({ where: { id }, select: { status: true } });
      if (!m) throw new Error(`contact message ${id} missing`);
      console.log(`CONTACT  ${id.slice(0, 8)} ${m.status} -> ${m.status === "open" ? "mark handled" : "already handled"}`);
      if (m.status === "open") contactPlan.push(id);
    }

    const reportPlan: string[] = [];
    for (const id of DATA.handledReports) {
      const m = await prisma.problemReport.findUnique({ where: { id }, select: { status: true } });
      if (!m) throw new Error(`report ${id} missing`);
      console.log(`REPORT   ${id.slice(0, 8)} ${m.status} -> ${m.status === "open" ? "mark handled" : "already handled"}`);
      if (m.status === "open") reportPlan.push(id);
    }

    if (!APPLY) {
      console.log("\nDRY RUN - pass --apply to write");
      return;
    }

    for (const p of plans) {
      if (!p.changes.length && !p.links.length && !p.unlink.length) continue;
      await prisma.$transaction([
        prisma.problemLink.deleteMany({ where: { problemId: p.id, url: { in: p.unlink } } }),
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
    for (const id of contactPlan) {
      await prisma.siteMessage.update({ where: { id }, data: { status: "handled", handledAt: new Date() } });
      console.log(`handled contact ${id.slice(0, 8)}`);
    }
    for (const id of reportPlan) {
      await prisma.problemReport.update({ where: { id }, data: { status: "handled", handledAt: new Date() } });
      console.log(`handled report ${id.slice(0, 8)}`);
    }
    console.log("\nAPPLIED. Entry pages, lists and stats lag up to an hour.");
  } finally {
    await prisma.$disconnect();
  }
}

main();
