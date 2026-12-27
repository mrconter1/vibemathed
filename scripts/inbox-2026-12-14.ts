// 14 December 2026: the curator inbox, handled.
//
// Four open contact messages, one direct message and three comments on the
// Riemann hypothesis entries had been waiting (read with scripts/inbox.ts).
//
// - Quanyu Tang (9 Oct, wanted Partial not Resolved): the entry was published
//   as Partial on 15 October. Direct message, marked handled.
// - Sodelin's AI assistant (3 Nov, asks that a related manuscript be linked
//   from the Flouri et al. entry): answered by email draft (Desktop file), no
//   change to the entry. Marked handled.
// - Timur B (30 Nov, supplement to the identifying-codes entry): the Lean
//   formalization is linked and one sentence is added to the verification
//   note, tier unchanged. Direct message, marked handled.
// - Anonymous (7 Dec, revised Baker-to-Beal preprint v1.1.0): linked and noted
//   as not reviewed. Marked handled.
// - Tyler Orden (direct message, two independent computational checks): both
//   linked from the Hadamard 668 and Dinitz-Garg-Goemans entries; reply sent.
// - Three comments on the Riemann hypothesis entries: GRH is now scored 100
//   like RH, since it contains it (the scale ends at 100). The two stay two
//   entries, and the AI co-developed label stays, with replies saying why.
//
// Idempotent: a reply, message or link that is already there is skipped. Dry
// run by default; --apply writes. Production writes are the curator's to run.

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
  links?: Link[];
}

const GRH_NOTE =
  "GRH for Dirichlet L-functions is strictly stronger than the Riemann hypothesis, which it contains, and underpins a large conditional literature (primes in progressions, least quadratic nonresidues, Miller's primality test). Scored 100 with the Riemann hypothesis, the reference point of the scale: the stronger statement cannot sit below the one it implies, and 100 is the top. It is well above the quasi-Riemann hypothesis (85) and the forced Navier-Stokes entry (87).";

const ENTRIES: EntryEdit[] = [
  {
    slug: "generalized-riemann-hypothesis",
    set: { significance: 100, significanceNote: GRH_NOTE },
  },
  {
    slug: "minimum-identifying-code-density-of-the-rhombitrihexagonal-grid",
    append: {
      verificationNote:
        "Supplement of 30 November: the author reports that the unrestricted 11/30 lower bound on the coordinate graph now compiles in Lean 4.36 without sorry (RhombIntegrated.density_lower_approx), depending on five disclosed native_decide axioms. It was not read or rebuilt here, and the tier is unchanged.",
    },
    links: [
      {
        label: "Lean 4.36 formalization of the 11/30 lower bound (author's supplement, uses native_decide)",
        url: "https://github.com/TimurAutomation/identifying-codes-archimedean/tree/f97a85610b780c3f69b3759f91c6baf2e9e4d61a/formalization",
        kind: "lean-proof",
      },
    ],
  },
  {
    slug: "beal-s-conjecture-from-baker-s-explicit-abc-conjecture",
    append: {
      verificationNote:
        "The author's v1.1.0 revision of 7 December adds a second proof from one explicit numerical abc bound, still conditional. It was not read here; this review covers the earlier version.",
    },
    links: [
      {
        label: "Revised preprint v1.1.0 (7 December, not reviewed here)",
        url: "https://github.com/Aky-lab/beal-from-baker-abc/releases/tag/v1.1.0",
        kind: "paper",
      },
    ],
  },
  {
    slug: "hadamard-matrix-of-order-668",
    links: [
      {
        label: "Independent check: all 222,778 row pairs of the 668 by 668 matrix are orthogonal (Zenodo, Orden)",
        url: "https://doi.org/10.5281/zenodo.24852599",
        kind: "independent",
      },
    ],
  },
  {
    slug: "dinitz-garg-goemans-unsplittable-flow",
    links: [
      {
        label: "Independent computational check of the Isabelle counterexample instance (Zenodo, Orden; Isabelle not rerun)",
        url: "https://doi.org/10.5281/zenodo.24852601",
        kind: "independent",
      },
    ],
  },
];

const COMMENT_REPLIES = [
  {
    commentId: "b2094fa8-2b37-4672-95d4-2a0729142d8f",
    slug: "generalized-riemann-hypothesis",
    body: `You are right about the score. GRH for Dirichlet L-functions contains the Riemann hypothesis, so it cannot sit below it, and it now has the same 100 as RH (the scale ends at 100, with RH as its reference point).

On why the two are separate entries: the catalog keeps one entry per posed problem. The Riemann hypothesis is the statement for the Riemann zeta function and GRH is the statement for every Dirichlet L-function. They are two named problems that this one proof settles, so each has its own entry, and the entries link to each other.`,
  },
  {
    commentId: "76f26122-a2ff-4e91-b9b0-0d8fb181261b",
    slug: "generalized-riemann-hypothesis",
    body: `Thank you. GRH is now scored 100, the same as the Riemann hypothesis, since it contains it. The scale stops at 100, so it cannot go to 105.

The Riemann hypothesis keeps its own entry because it is a separate, named problem that the same proof settles: the catalog has one entry per posed problem and links the two to each other.`,
  },
  {
    commentId: "8929b59b-0384-4d2f-bc38-54834271ba02",
    slug: "riemann-hypothesis",
    body: `Thank you for the careful comment, and for quoting the announcement. The methodology page defines the two labels like this. AI-discovered means the model produced the central proof or object and humans verified and wrote it up. AI co-developed means named, essential steps came from the model inside a human-led proof.

We chose co-developed because of how the author describes the work: he chose the line of attack, the two ideas and the setting they were developed in, and Claude carried the finish. That is a human-led proof with essential model steps, which is the second definition. Your reading, that the model produced the central part of the argument, is a fair one, and the author's own words (Claude far outpaced him near the finish line) support part of it. If the author or Anthropic says more about who produced which parts, send the link and the label will be revisited.`,
  },
];

const DIRECT_MESSAGES = {
  tang: `Thank you for your message of 9 October, and sorry it took so long. Your entry on the strict Dirichlet Polya inequality was published on 15 October with the status Partial result, as you asked, at the Lean-checked tier. Nothing more is needed from you.`,
  timur: `Thank you for the supplement of 30 November. It is attached to your published entry. The Lean formalization of the 11/30 lower bound is linked, and one sentence in the verification note records what you report, including the five native_decide axioms. The tier stays as it is, because the formalization was not read or rebuilt here. Corrections are welcome.`,
  orden: `Thank you. Both checks are linked from the entries they concern, the Hadamard matrix of order 668 and the Dinitz-Garg-Goemans entry, labelled as independent computational checks of the stated numbers rather than reviews of the proofs. The tiers of those entries do not change. Thank you also for saying exactly what was and was not checked.`,
};

const HANDLED_CONTACT = [
  "96956b8c-f811-408c-a932-81c83c72adb7",
  "fc860aef-4a81-40cb-b6f8-a2aeec82790d",
  "a8311fd1-633e-4365-a584-0f0c266a6b80",
  "d3780eb5-2b36-4caf-8e3a-5b3d6fc3ef44",
];
const TANG_MESSAGE = "96956b8c-f811-408c-a932-81c83c72adb7";
const TIMUR_MESSAGE = "a8311fd1-633e-4365-a584-0f0c266a6b80";
const ORDEN_DM = "0936bd2b-1e55-4565-949a-15772088e1f4";

const norm = (u: string) => u.trim().replace(/\/+$/, "");

async function main() {
  // Local checks before any database access.
  for (const r of COMMENT_REPLIES) {
    if (r.body.length > COMMENT_MAX_LENGTH) throw new Error(`reply over ${COMMENT_MAX_LENGTH}`);
  }
  const outgoing = [
    ...COMMENT_REPLIES.map((r) => r.body),
    ...Object.values(DIRECT_MESSAGES),
    GRH_NOTE,
    ...ENTRIES.flatMap((e) => [...Object.values(e.append ?? {}), ...(e.links ?? []).map((l) => l.label)]),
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
    const commentPlan: { problemId: string; parentId: string; body: string; who: string }[] = [];
    for (const r of COMMENT_REPLIES) {
      const parent = await prisma.comment.findUnique({
        where: { id: r.commentId },
        select: { id: true, userName: true, problemId: true, problem: { select: { slug: true } } },
      });
      if (!parent || !parent.problemId) throw new Error(`comment ${r.commentId} missing`);
      if (parent.problem?.slug !== r.slug) throw new Error(`comment ${r.commentId} is on ${parent.problem?.slug}, expected ${r.slug}`);
      const already = await prisma.comment.findFirst({ where: { parentId: parent.id, userId: curator.id }, select: { id: true } });
      console.log(`COMMENT  reply under ${parent.userName} on ${r.slug} (${r.body.length} chars)${already ? "  ALREADY REPLIED - skip" : ""}`);
      if (!already) commentPlan.push({ problemId: parent.problemId, parentId: parent.id, body: r.body, who: parent.userName ?? "?" });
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
    const tang = await prisma.siteMessage.findUnique({ where: { id: TANG_MESSAGE }, select: { userId: true } });
    const timur = await prisma.siteMessage.findUnique({ where: { id: TIMUR_MESSAGE }, select: { userId: true } });
    const tangEntry = await prisma.problem.findUnique({
      where: { slug: "strict-dirichlet-polya-inequality-on-simply-connected-planar-domains" },
      select: { id: true, status: true, resolution: true },
    });
    if (!tangEntry || tangEntry.status !== "published" || tangEntry.resolution !== "partial") {
      throw new Error("Tang entry is not published as Partial");
    }
    const timurEntry = await prisma.problem.findUnique({
      where: { slug: "minimum-identifying-code-density-of-the-rhombitrihexagonal-grid" },
      select: { id: true },
    });
    await queueDm("Quanyu Tang", tang?.userId ?? null, DIRECT_MESSAGES.tang, null, "note", tangEntry.id);
    await queueDm("Timur B", timur?.userId ?? null, DIRECT_MESSAGES.timur, null, "note", timurEntry?.id ?? null);
    const root = await prisma.directMessage.findUnique({
      where: { id: ORDEN_DM },
      select: { id: true, senderId: true, userId: true, readAt: true },
    });
    if (!root || root.userId !== curator.id) throw new Error("Orden message is not addressed to the curator");
    await queueDm("Tyler Orden", root.senderId, DIRECT_MESSAGES.orden, root.id, "reply", null);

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
        data: { problemId: c.problemId, parentId: c.parentId, userId: curator.id, userName: curator.pseudonym, body: c.body },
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
    if (root.readAt === null) {
      await prisma.directMessage.update({ where: { id: root.id }, data: { readAt: new Date() } });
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
