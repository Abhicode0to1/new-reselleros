// @vitest-environment jsdom
/**
 * StatusPill paints with the app's tokens, never with Tailwind's own palette.
 *
 * Until 30 Nov 2026 it was the one primitive still writing `bg-emerald-500/10
 * text-emerald-700 dark:text-emerald-300`, `blue-500`, `teal-500` — colours that exist
 * nowhere else in the app and bypass the measured `-soft` / `-ink` pairs in globals.css.
 * The scan below fails the day one of those comes back; the render checks pin the
 * mapping so a status cannot silently fall to the slate fallback.
 */
import { describe, it, expect, afterEach } from "vitest";
import { render, cleanup, screen } from "@testing-library/react";
import fs from "node:fs";
import path from "node:path";
import { StatusPill } from "./status-pill";

afterEach(cleanup);

const SRC = fs.readFileSync(path.join(process.cwd(), "src/components/ui/status-pill.tsx"), "utf8");
/* Assert against code, not the header comment that explains what was removed (L46). */
const CODE = SRC.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");

describe("StatusPill uses tokens", () => {
  it("has no Tailwind palette colour class in its code", () => {
    // bg-emerald-500, text-blue-700, border-teal-500/20, bg-slate-400 …
    expect(CODE).not.toMatch(/\b(?:bg|text|border)-(?:emerald|amber|rose|blue|teal|slate|green|red|orange|gray|zinc)-\d{2,3}\b/);
  });

  it("carries no dark: variants — the tokens switch themselves", () => {
    expect(CODE).not.toMatch(/\bdark:/);
  });

  it.each([
    ["active",    "bg-emerald-soft", "text-emerald-ink", "Active"],
    ["paid",      "bg-emerald-soft", "text-emerald-ink", "Paid"],
    ["accepted",  "bg-emerald-soft", "text-emerald-ink", "Accepted"],
    ["expiring",  "bg-amber-soft",   "text-amber-ink",   "Expiring Soon"],
    ["pending",   "bg-amber-soft",   "text-amber-ink",   "Pending"],
    ["sent",      "bg-indigo-soft",  "text-indigo-ink",  "Sent"],
    ["overdue",   "bg-rose-soft",    "text-rose-ink",    "Overdue"],
    ["draft",     "bg-slate-soft",   "text-slate",       "Draft"],
    ["cancelled", "bg-slate-soft",   "text-slate",       "Cancelled"],
  ])("%s → %s %s, reads %s", (status, bg, text, word) => {
    const { container } = render(<StatusPill status={status} />);
    const pill = container.firstElementChild as HTMLElement;
    expect(pill.className).toContain(bg);
    expect(pill.className).toContain(text);
    expect(screen.getByText(word)).toBeTruthy();
  });

  it("an unknown status falls to slate and shows the raw word, never 'Unknown' over a real status", () => {
    const { container } = render(<StatusPill status="On hold" />);
    expect((container.firstElementChild as HTMLElement).className).toContain("bg-slate-soft");
    expect(screen.getByText("On hold")).toBeTruthy();
  });

  it("pulses only for the live states", () => {
    const live = render(<StatusPill status="overdue" />);
    expect(live.container.querySelector(".animate-ping")).not.toBeNull();
    cleanup();
    const still = render(<StatusPill status="paid" />);
    expect(still.container.querySelector(".animate-ping")).toBeNull();
    cleanup();
    const off = render(<StatusPill status="active" showPulse={false} />);
    expect(off.container.querySelector(".animate-ping")).toBeNull();
  });

  it("a label overrides the default word", () => {
    render(<StatusPill status="sent" label="Drafts & Pending" />);
    expect(screen.getByText("Drafts & Pending")).toBeTruthy();
  });
});
