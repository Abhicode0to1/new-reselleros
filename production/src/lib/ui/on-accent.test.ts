/**
 * Text on a full-tone fill is `text-on-accent`, never `text-white`.
 *
 * ─── WHY ────────────────────────────────────────────────────────────────────────
 * The dark theme LIGHTENS amber, rose, emerald and slate so they read on dark paper.
 * White text on those lightened fills then fails AA — measured 30 Nov 2026:
 * white on amber 2.99:1, on rose 3.29:1, on emerald 1.86:1, on slate 2.60:1 (dark).
 * `--on-accent` (globals.css) is white in light and the dark paper in dark, so one
 * class is right in both themes. This scan fails on a `text-white` that sits in the
 * same class string as one of those fills, in the shared component folders — the
 * place every feature copies its buttons from.
 *
 * Like `grid-flow-col-reset.test.ts`, this is a source scan because jsdom computes
 * no colour: a rendering test would pass before and after.
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";

const ROOTS = ["src/components/ui", "src/components/shared", "src/components/layout"].map((p) =>
  path.join(process.cwd(), p)
);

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

  it("scanned the shared component folders", () => {
    expect(files.length).toBeGreaterThan(40);
  });

  it("no shared component writes text-white on an amber / rose / emerald / slate fill", () => {
    const hits: string[] = [];
    for (const f of files) {
      const code = fs.readFileSync(f, "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
      const m = OFFENDER.exec(code);
      if (m) hits.push(`${path.relative(process.cwd(), f)}: ${m[0].slice(0, 80)}`);
    }
    expect(hits, "use text-on-accent (globals.css --on-accent) on a token fill").toEqual([]);
  });

  it("the token exists in both themes and in the Tailwind map", () => {
    const css = fs.readFileSync(path.join(process.cwd(), "src/app/globals.css"), "utf8");
    expect(css.match(/--on-accent:/g)?.length).toBe(2);
    const tw = fs.readFileSync(path.join(process.cwd(), "tailwind.config.ts"), "utf8");
    expect(tw).toContain('"on-accent": "hsl(var(--on-accent) / <alpha-value>)"');
    expect(tw).not.toContain('foreground: "hsl(0 0% 100% / <alpha-value>)"');
  });
});
