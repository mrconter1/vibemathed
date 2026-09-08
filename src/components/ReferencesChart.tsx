"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ageAtSolve, type ChartProblem } from "@/lib/problems";
import { useChartSettings } from "@/lib/chart-settings";
import { TierToggle } from "@/components/TimeControls";
import { TeX, deTeX } from "@/components/TeX";
import { labelWidth, placeLabels } from "@/lib/scatter-labels";

// This chart plots SIGNIFICANCE (the AI-estimated problem weight) against how
// long the problem stood open. The dense band at 10 is the point: almost every
// AI-resolved problem is real but unfamous, regardless of age. The labeled
// points rising above are the strikes up the ladder. (Component/file kept
// named "References*" through two metric changes to avoid import churn.)

// Categorical colors validated against the --paper chart surface (#f3efe3):
//   #2a78d6 blue (proved), #eb6834 orange (disproved).
const SOLVE_TYPE_COLOR: Record<string, string> = {
  proved: "var(--accent-blue)",
  disproved: "var(--accent-orange)",
};

const SOLVE_TYPE_LABEL: Record<string, string> = {
  proved: "Proved",
  disproved: "Disproved",
};

// Points at or above this get a name label; below it the band is too dense.
// 40, not 35: the 35 band now holds four entries in one corner, and labeling
// them all cluttered the plot - they stay hover-discoverable instead.
const LABEL_THRESHOLD = 40;

const VIEW_W = 640;
const VIEW_H = 360;
// Top margin is label headroom: stacked outlier labels climb, and 20px put
// the top row outside the card. Cheaper than it looks - the plot loses 14px
// of height nobody reads, the labels stop colliding with the frame.
const MARGIN = { top: 34, right: 24, bottom: 44, left: 56 };
const PLOT_W = VIEW_W - MARGIN.left - MARGIN.right;
const PLOT_H = VIEW_H - MARGIN.top - MARGIN.bottom;

/// Labels near either edge anchor inward so they stay inside the viewBox -
/// the svg has overflow visible, and a centred label on an edge point would
/// poke out of the card (and on phones, widen the page). Shared with the
/// label packer, which has to measure the box the renderer actually draws.
function labelAnchorAt(cx: number): "start" | "middle" | "end" {
  if (cx > VIEW_W - 100) return "end";
  if (cx < MARGIN.left + 100) return "start";
  return "middle";
}

function niceMax(value: number, step: number) {
  return Math.max(step, Math.ceil(value / step) * step);
}

function ticks(max: number, step: number, min = 0) {
  const out: number[] = [];
  for (let v = min; v <= max; v += step) out.push(v);
  return out;
}

// The "major only" cut. Above it the chart drops the dense band and starts
// the y axis at the cut, so the survivors use the full height and every one
// is named. On by default: the band at 10 is the record's honest shape, but
// it is also what makes the top of the chart unreadable, and the top is what
// a first-time reader came for. One chart with a switch, not two charts -
// two copies of the same plot side by side read as two different datasets.
const MAJOR_CUT = 50;

export function ReferencesChart({ problems }: { problems: ChartProblem[] }) {
  const [activeSlug, setActiveSlug] = useState<string | null>(null);
  const [majorOnly, setMajorOnly] = useState(true);
  const minSignificance = majorOnly ? MAJOR_CUT : 0;
  const router = useRouter();
  // Legend chips toggle point groups (proved / disproved / under review),
  // persisted across reloads. Axes stay fixed so toggling declutters without
  // reflowing the plot.
  const {
    tier,
    setTier,
    hidden,
    toggleSeries: toggleGroup,
  } = useChartSettings("scatter");

  // Resolved entries plot as filled dots; CANDIDATE entries (a full solution
  // claimed and vetted, community review pending) plot as hollow rings so a
  // day-old announcement never masquerades as a landed result. Partials stay
  // out - a bound improvement has no "age at resolution". Each point also
  // needs a posed year (for age) and a significance score.
  const enriched = problems
    .filter((p) => p.resolution === "resolved" || p.resolution === "candidate")
    .map((p) => ({
      problem: p,
      age: ageAtSolve(p),
      significance: p.significance ?? null,
      claimed: p.resolution === "candidate",
    }));
  const plottable = enriched.filter(
    (
      d,
    ): d is {
      problem: ChartProblem;
      age: number;
      significance: number;
      claimed: boolean;
    } =>
      d.age !== null &&
      d.significance !== null &&
      d.significance >= minSignificance,
  );
  const pending = enriched.length - plottable.length;
  // Major view only: entries that clear the cut but have no posed year, so
  // they cannot be placed on an age axis at all. Worth naming rather than
  // silently dropping - this is how the percolation entry at 78 went missing
  // until it was dated.
  const aboveCutNoAge = minSignificance
    ? enriched.filter(
        (d) =>
          d.significance !== null &&
          d.significance >= minSignificance &&
          d.age === null,
      ).length
    : 0;
  // Dropped before `enriched` even exists: partials and variants improve a
  // bound or answer a nearby question, so "age at resolution" is not defined
  // for them. Counted so the footnote can say so instead of implying they
  // were dropped for missing data.
  const excluded = problems.length - enriched.length;
  const anyClaimed = plottable.some((d) => d.claimed);

  const xMax = niceMax(Math.max(1, ...plottable.map((d) => d.age)), 20);
  const yStep = 10;
  const yMax = niceMax(
    Math.max(1, ...plottable.map((d) => d.significance)),
    yStep,
  );
  // Major view: start the axis at the cut, rounded DOWN to a tick, so the
  // lowest points sit on the floor rather than a third of the way up.
  const yMin = minSignificance
    ? Math.floor(minSignificance / yStep) * yStep
    : 0;
  const ySpan = Math.max(yStep, yMax - yMin);

  const xTicks = ticks(xMax, 20);
  const yTicks = ticks(yMax, yStep, yMin);

  const x = (age: number) => MARGIN.left + (age / xMax) * PLOT_W;
  const y = (sig: number) =>
    MARGIN.top + PLOT_H - ((sig - yMin) / ySpan) * PLOT_H;

  // Legend reflects only series actually drawn as points.
  const seriesPresent = Array.from(
    new Set(plottable.map((d) => d.problem.solveType)),
  ).filter((t) => t in SOLVE_TYPE_COLOR);

  // The tier filter hides POINTS but never touches the axes above, which are
  // still scaled from the full plottable set. Deliberate, and the same reason
  // the legend toggles work this way: switching tiers keeps one frame, so the
  // three tiers can actually be compared against each other rather than each
  // being redrawn to fit itself.
  const shown = plottable.filter(
    (d) =>
      !hidden.has(d.problem.solveType) &&
      !(d.claimed && hidden.has("claimed")) &&
      (tier === "all" || d.problem.aiContribution === tier),
  );
  const active = shown.find((d) => d.problem.slug === activeSlug);

  // Draw the dense low band first so the labeled strikes sit on top of it.
  const drawOrder = [...shown].sort((a, b) => a.significance - b.significance);

  // Label de-collision. See src/lib/scatter-labels.ts for the packing and why
  // it drops rather than overprints. Three things matter at this call site:
  //
  // Placement runs over `shown`, not `plottable`, so the legend and tier
  // filters actually declutter the plot. Laying out hidden points reserved
  // space nothing occupied and pushed visible labels off their own dots.
  //
  // Order is by significance, highest first, so when the crowded middle band
  // runs out of room the name that survives is the one a reader came for.
  //
  // The anchor has to match what the renderer draws below, or the collision
  // test measures a box the label does not occupy.
  const labelYBySlug = placeLabels(
    shown
      .filter((d) => d.significance >= LABEL_THRESHOLD)
      .sort((a, b) => b.significance - a.significance)
      .map((d) => {
        const cx = x(d.age);
        return {
          key: d.problem.slug,
          cx,
          cy: y(d.significance),
          width: labelWidth(deTeX(d.problem.shortName)),
          anchor: labelAnchorAt(cx),
        };
      }),
    {
      minY: MARGIN.top,
      maxY: MARGIN.top + PLOT_H,
      minX: MARGIN.left,
      maxX: VIEW_W - MARGIN.right,
      // Every drawn dot is an obstacle. Clearing only other labels left text
      // written straight through the scatter.
      points: shown.map((d) => ({ x: x(d.age), y: y(d.significance) })),
    },
  );

  return (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 className="font-serif text-lg text-[var(--ink)]">
          Significance vs. age at resolution
        </h2>
        <ul className="flex flex-wrap gap-2.5 text-sm text-[var(--ink-secondary)]">
          {seriesPresent.map((type) => {
            const off = hidden.has(type);
            return (
              <li key={type}>
                <button
                  type="button"
                  onClick={() => toggleGroup(type)}
                  aria-pressed={!off}
                  className={`flex items-center gap-1.5 rounded px-1 py-0.5 transition-opacity ${
                    off ? "opacity-40 line-through" : ""
                  }`}
                >
                  <span
                    aria-hidden
                    className="inline-block h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: SOLVE_TYPE_COLOR[type] }}
                  />
                  {SOLVE_TYPE_LABEL[type] ?? type}
                </button>
              </li>
            );
          })}
          {anyClaimed && (
            <li>
              <button
                type="button"
                onClick={() => toggleGroup("claimed")}
                aria-pressed={!hidden.has("claimed")}
                className={`flex items-center gap-1.5 rounded px-1 py-0.5 transition-opacity ${
                  hidden.has("claimed") ? "opacity-40 line-through" : ""
                }`}
              >
                <span
                  aria-hidden
                  className="inline-block h-2.5 w-2.5 rounded-full border-2 border-[var(--ink-secondary)]"
                />
                Under review
              </button>
            </li>
          )}
        </ul>
      </div>

      <p className="mt-1 text-xs text-[var(--ink-muted)]">
        AI-estimated significance, 0-100. Notes marked v3 assess the added
        contribution; unmarked scores retain their historical basis.
        Hollow points are claimed solutions still under review. Click a point
        to open it.
      </p>

      <div
        className="relative mt-3"
        style={{ aspectRatio: `${VIEW_W} / ${VIEW_H}` }}
      >
        <svg
          viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
          className="h-full w-full overflow-visible"
          role="img"
          aria-label={
            minSignificance
              ? `Scatter chart of the ${plottable.length} entries scoring ${minSignificance} or above for AI-estimated significance, against how many years each problem was open before resolution. Every point is labelled.`
              : "Scatter chart of AI-estimated significance against how many years each problem was open before resolution. Most points form a band at 10; a few labeled points rise above."
          }
        >
          {/* gridlines */}
          {yTicks.map((t) => (
            <line
              key={`gy-${t}`}
              x1={MARGIN.left}
              x2={VIEW_W - MARGIN.right}
              y1={y(t)}
              y2={y(t)}
              stroke="var(--hairline)"
              strokeWidth={1}
            />
          ))}

          {/* axes */}
          <line
            x1={MARGIN.left}
            x2={VIEW_W - MARGIN.right}
            y1={VIEW_H - MARGIN.bottom}
            y2={VIEW_H - MARGIN.bottom}
            stroke="var(--ink-muted)"
            strokeWidth={1}
          />
          <line
            x1={MARGIN.left}
            x2={MARGIN.left}
            y1={MARGIN.top}
            y2={VIEW_H - MARGIN.bottom}
            stroke="var(--ink-muted)"
            strokeWidth={1}
          />

          {/* x ticks */}
          {xTicks.map((t) => (
            <text
              key={`xt-${t}`}
              x={x(t)}
              y={VIEW_H - MARGIN.bottom + 20}
              textAnchor="middle"
              className="font-mono"
              style={{
                fontSize: 12,
                fill: "var(--ink-muted)",
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {t}
            </text>
          ))}
          <text
            x={MARGIN.left + PLOT_W / 2}
            y={VIEW_H - 6}
            textAnchor="middle"
            style={{ fontSize: 12.5, fill: "var(--ink-secondary)" }}
          >
            Years open when resolved
          </text>

          {/* y ticks */}
          {yTicks.map((t) => (
            <text
              key={`yt-${t}`}
              x={MARGIN.left - 10}
              y={y(t)}
              dominantBaseline="middle"
              textAnchor="end"
              className="font-mono"
              style={{
                fontSize: 12,
                fill: "var(--ink-muted)",
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {t}
            </text>
          ))}
          <text
            x={-(MARGIN.top + PLOT_H / 2)}
            y={16}
            textAnchor="middle"
            transform="rotate(-90)"
            style={{ fontSize: 12.5, fill: "var(--ink-secondary)" }}
          >
            Significance (0-100)
          </text>

          {/* points */}
          {drawOrder.map(({ problem, age, significance, claimed }) => {
            const cx = x(age);
            const cy = y(significance);
            const color = SOLVE_TYPE_COLOR[problem.solveType] ?? "var(--ink)";
            const isActive = activeSlug === problem.slug;
            const isOutlier = significance >= LABEL_THRESHOLD;
            // Labels near either edge anchor inward so they stay inside the
            // viewBox - the svg has overflow visible, and a centred label on
            // an edge point would poke out of the card (and on phones, widen
            // the page).
            // Undefined when the packer found no clear slot: the label is
            // dropped, not stacked on top of a neighbour. When it is defined
            // it carries its own x and anchor, because a label may be placed
            // beside its dot rather than over it.
            const label = labelYBySlug.get(problem.slug);
            return (
              <g
                key={problem.slug}
                tabIndex={0}
                role="link"
                aria-label={`Open ${deTeX(problem.name)}`}
                onMouseEnter={() => setActiveSlug(problem.slug)}
                onMouseLeave={() => setActiveSlug(null)}
                onFocus={() => setActiveSlug(problem.slug)}
                onBlur={() => setActiveSlug(null)}
                onClick={() => router.push(`/problem/${problem.slug}`)}
                onKeyDown={(e) => {
                  if (e.key === "Enter")
                    router.push(`/problem/${problem.slug}`);
                }}
                style={{ cursor: "pointer", outline: "none" }}
              >
                {/* larger transparent hit target */}
                <circle cx={cx} cy={cy} r={14} fill="transparent" />
                {claimed ? (
                  // Hollow ring: claimed, still under review.
                  <circle
                    cx={cx}
                    cy={cy}
                    r={isActive ? 7 : isOutlier ? 6 : 4}
                    fill="var(--paper-raised)"
                    stroke={color}
                    strokeWidth={2}
                  />
                ) : (
                  <circle
                    cx={cx}
                    cy={cy}
                    r={isActive ? 7 : isOutlier ? 6 : 4}
                    fill={color}
                    fillOpacity={isOutlier || isActive ? 1 : 0.55}
                    stroke="var(--paper)"
                    strokeWidth={isOutlier ? 2 : 1}
                  />
                )}
                {isOutlier && label && (
                  <text
                    x={label.x}
                    y={label.y}
                    textAnchor={label.anchor}
                    // No halo. It used to paint a 3.5px paper-coloured stroke
                    // behind the glyphs so labels stayed legible over
                    // gridlines, which worked until Chrome's auto-dark got
                    // hold of it: the browser re-maps fill and stroke
                    // independently, so the backing turned into a hard bright
                    // outline around every label.
                    //
                    // Cheap to drop, because only outliers are labelled and
                    // outliers are by definition in the sparse corners of the
                    // plot, where there is nothing behind the text anyway. The
                    // fill steps up from --ink-secondary to --ink to carry the
                    // legibility the stroke was contributing.
                    style={{ fontSize: 12, fill: "var(--ink)" }}
                  >
                    {deTeX(problem.shortName)}
                  </text>
                )}
              </g>
            );
          })}
        </svg>

        {active && (
          <div
            className="pointer-events-none absolute z-10 w-56 rounded-md border border-[var(--hairline)] bg-[var(--paper-raised)] p-3 text-xs shadow-sm"
            style={{
              left: `${(x(active.age) / VIEW_W) * 100}%`,
              top: `${(y(active.significance) / VIEW_H) * 100}%`,
              transform: "translate(-50%, calc(-100% - 16px))",
            }}
          >
            <p className="font-serif text-sm text-[var(--ink)]">
              <TeX>{active.problem.name}</TeX>
            </p>
            <p className="mt-1 text-[var(--ink-secondary)]">
              {active.problem.field ??
                SOLVE_TYPE_LABEL[active.problem.solveType] ??
                active.problem.solveType}
            </p>
            <dl className="mt-2 grid grid-cols-2 gap-x-2 gap-y-1 font-mono text-[var(--ink-secondary)]">
              <dt className="text-[var(--ink-muted)]">Age</dt>
              <dd>{active.age}y</dd>
              <dt className="text-[var(--ink-muted)]">Significance</dt>
              <dd>{active.significance} / 100</dd>
              {active.claimed && (
                <>
                  <dt className="text-[var(--ink-muted)]">Status</dt>
                  <dd>under review</dd>
                </>
              )}
            </dl>
          </div>
        )}
      </div>

      {/* Both reasons a point is missing, separately, because conflating them
          misleads. This used to read "N of M entries lack a posed year or a
          score", with M the whole catalog - so it silently attributed the
          partials' exclusion to missing data and made the count look wrong.
          A reader reported exactly that about the zeta-zeros entry, which is
          out for the first reason, not the second. */}
      {minSignificance ? (
        <p className="mt-2 text-xs text-[var(--ink-muted)]">
          {`Only entries scoring ${minSignificance} or above; the full record has a dense band at 10 that hides them. `}
          {aboveCutNoAge > 0 &&
            `${aboveCutNoAge} more clear the cut but carry no posed year, so they have no age to plot against.`}
        </p>
      ) : (
        (excluded > 0 || pending > 0) && (
          <p className="mt-2 text-xs text-[var(--ink-muted)]">
            {excluded > 0 &&
              `${excluded} entries are partial results or variants, which have no age at resolution. `}
            {pending > 0 &&
              `${pending} of the remaining ${enriched.length} lack a posed year or a score.`}
          </p>
        )
      )}

      {tier !== "all" && (
        <p className="mt-1 text-xs text-[var(--accent-orange)]">
          {`Showing ${shown.length} of ${plottable.length} plotted points; the axes still cover all of them.`}
        </p>
      )}

      <div className="mt-2.5 flex flex-wrap items-center justify-center gap-1.5">
        <TierToggle value={tier} onChange={setTier} />
        <div
          role="group"
          aria-label="Significance floor"
          className="inline-flex overflow-hidden rounded border border-[var(--hairline)] bg-[var(--paper)]"
        >
          {FLOOR_OPTIONS.map((o, i) => (
            <button
              key={o.label}
              type="button"
              onClick={() => setMajorOnly(o.on)}
              aria-pressed={majorOnly === o.on}
              title={o.title}
              className={`px-2.5 py-1 text-xs transition-colors ${
                i > 0 ? "border-l border-[var(--hairline)]" : ""
              } ${
                majorOnly === o.on
                  ? "bg-[color-mix(in_srgb,var(--accent-blue)_12%,transparent)] font-medium text-[var(--accent-blue)]"
                  : "text-[var(--ink-secondary)] hover:text-[var(--ink)]"
              }`}
            >
              {o.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

const FLOOR_OPTIONS = [
  {
    on: true,
    label: `${MAJOR_CUT}+`,
    title: `Only entries scoring ${MAJOR_CUT} or above, every one named`,
  },
  {
    on: false,
    label: "All",
    title: "Every resolved and candidate entry with a score and a posed year",
  },
] as const;
