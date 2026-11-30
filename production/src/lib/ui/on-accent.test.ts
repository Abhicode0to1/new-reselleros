/**
 * Text on a full-tone fill is `text-on-accent`, never `text-white`.
 *
 * ─── WHY ────────────────────────────────────────────────────────────────────────
 * The dark theme LIGHTENS amber, rose, emerald and slate so they read on dark paper.
 * White text on those lightened fills then fails AA — measured 30 Nov 2026:
 * white on amber 2.99:1, on rose 3.29:1, on emerald 1.86:1, on slate 2.60:1 (dark).
 * `--on-accent` (globals.css) is white in light and the dark paper in dark, so one
 * class is right in both themes. This scan fails on a `text-white` that sits in the
 * same class string as one of those fills, anywhere under src — it started on the
 * shared component folders and was widened the same day, once the 21 copies in
 * features and pages were counted.
 *
 * Like `grid-flow-col-reset.test.ts`, this is a source scan because jsdom computes
 * no colour: a rendering test would pass before and after.
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";

const ROOTS = [path.join(process.cwd(), "src")];

/* AGENTS.md §13: the Billing & Subscriptions section belongs to a colleague and is not
   edited from here. These five lines still carry text-white on a token fill (2.99:1 and
   worse in dark); they are listed, not fixed, until the owner lifts the block. Remove a
   path from this list the day it is fixed — a listed file that is already clean fails
   below, so the list cannot go stale. */
const BLOCKED_UNTIL_OWNER_LIFTS = [
  "src/components/features/quotes/solution-package-picker.tsx",
  "src/components/features/quotes/add-line-item-dialog.tsx",
  "src/components/features/quotes/lifecycle-stepper.tsx",
  "src/components/features/subscriptions/reconcile-google-dialog.tsx",
  "src/app/(app)/customers/page.tsx",
].map((p) => path.join(process.cwd(), p));

function tsxFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...tsxFiles(full));
    else if (/\.tsx?$/.test(entry.name) && !/\.test\.tsx?$/.test(entry.name)) out.push(full);
  }
  return out;
}

/* A fill and `text-white` inside one string literal or template literal. */
const OFFENDER =
  /["'`][^"'`\n]*\bbg-(?:amber|rose|emerald|slate)(?:\/\d+)?\b[^"'`\n]*\btext-white\b[^"'`\n]*["'`]|["'`][^"'`\n]*\btext-white\b[^"'`\n]*\bbg-(?:amber|rose|emerald|slate)(?:\/\d+)?\b[^"'`\n]*["'`]/;

describe("text on a token fill is on-accent", () => {
  const files = ROOTS.flatMap(tsxFiles);

  it("scanned the whole app", () => {
    expect(files.length).toBeGreaterThan(400);
  });

  it("nothing outside the blocked section writes text-white on an amber / rose / emerald / slate fill", () => {
    const hits: string[] = [];
    for (const f of files) {
      if (BLOCKED_UNTIL_OWNER_LIFTS.includes(f)) continue;
      const code = fs.readFileSync(f, "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
      const m = OFFENDER.exec(code);
      if (m) hits.push(`${path.relative(process.cwd(), f)}: ${m[0].slice(0, 80)}`);
    }
    expect(hits, "use text-on-accent (globals.css --on-accent) on a token fill").toEqual([]);
  });

  it("every blocked-section entry still has the defect (else drop it from the list)", () => {
    for (const f of BLOCKED_UNTIL_OWNER_LIFTS) {
      const code = fs.readFileSync(f, "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
      expect(OFFENDER.test(code), `${path.relative(process.cwd(), f)} is clean now: remove it from BLOCKED_UNTIL_OWNER_LIFTS`).toBe(true);
    }
  });

  it("the token exists in both themes and in the Tailwind map", () => {
    const css = fs.readFileSync(path.join(process.cwd(), "src/app/globals.css"), "utf8");
    expect(css.match(/--on-accent:/g)?.length).toBe(2);
    const tw = fs.readFileSync(path.join(process.cwd(), "tailwind.config.ts"), "utf8");
    expect(tw).toContain('"on-accent": "hsl(var(--on-accent) / <alpha-value>)"');
    expect(tw).not.toContain('foreground: "hsl(0 0% 100% / <alpha-value>)"');
  });
});
