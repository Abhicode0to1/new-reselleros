/**
 * StatusPill — the lifecycle status of a subscription, quote, invoice or payment, as a
 * pill with a dot that pulses for the live states (active, expiring, overdue).
 *
 * ─── TOKENS, NOT THE TAILWIND PALETTE (30 Nov 2026) ──────────────────────────────
 * Until today this was the one primitive still painted with Tailwind's own palette —
 * `bg-emerald-500/10 text-emerald-700`, `blue-500`, `teal-500`, `slate-600` — each with a
 * hand-written `dark:` twin. Those are not the app's colours: `emerald` here is
 * hsl(142 71% 28%), Tailwind's emerald-700 is a different green, and the blue and teal
 * exist nowhere else in the app. Every other state surface (Badge, FieldPill, Money, KPI)
 * reads the `-soft` fill + `-ink` text pairs from globals.css, which already carry a
 * measured AA pair per theme, so this now does too — and the `dark:` variants go,
 * because the tokens switch themselves.
 *
 * Mapping: green states → emerald, attention → amber, red → rose, informational
 * (sent) → indigo, inactive (draft, cancelled, unknown) → slate. `accepted` was teal and
 * is now emerald: a quote the customer accepted is the same kind of good news as a paid
 * invoice, and the word on the pill tells them apart. `status-pill.test.tsx` fails if a
 * palette class comes back.
 */
import * as React from "react";
import { cn } from "@/lib/utils";

export type StatusType =
  | "active"
  | "expiring"
  | "overdue"
  | "draft"
  | "paid"
  | "pending"
  | "accepted"
  | "sent"
  | "cancelled"
  | "completed";

interface StatusPillProps extends React.HTMLAttributes<HTMLSpanElement> {
  status: StatusType | string;
  label?: string;
  showPulse?: boolean;
  size?: "sm" | "md";
}

/** One tone = one fill + one readable text colour + one dot, all from globals.css. */
type Tone = "emerald" | "amber" | "rose" | "indigo" | "slate";

const TONE_CLASSES: Record<Tone, { bg: string; text: string; border: string; dot: string }> = {
  emerald: { bg: "bg-emerald-soft", text: "text-emerald-ink", border: "border-emerald/20", dot: "bg-emerald" },
  amber:   { bg: "bg-amber-soft",   text: "text-amber-ink",   border: "border-amber/20",   dot: "bg-amber" },
  rose:    { bg: "bg-rose-soft",    text: "text-rose-ink",    border: "border-rose/20",    dot: "bg-rose" },
  indigo:  { bg: "bg-indigo-soft",  text: "text-indigo-ink",  border: "border-indigo/20",  dot: "bg-indigo" },
  /* slate has no -ink token: slate on slate-soft is 6.67:1 light / 5.4:1 dark, measured. */
  slate:   { bg: "bg-slate-soft",   text: "text-slate",       border: "border-slate/20",   dot: "bg-slate" },
};

const STATUS: Record<StatusType, { tone: Tone; label: string }> = {
  active:    { tone: "emerald", label: "Active" },
  paid:      { tone: "emerald", label: "Paid" },
  completed: { tone: "emerald", label: "Completed" },
  accepted:  { tone: "emerald", label: "Accepted" },
  expiring:  { tone: "amber",   label: "Expiring Soon" },
  pending:   { tone: "amber",   label: "Pending" },
  sent:      { tone: "indigo",  label: "Sent" },
  overdue:   { tone: "rose",    label: "Overdue" },
  draft:     { tone: "slate",   label: "Draft" },
  cancelled: { tone: "slate",   label: "Cancelled" },
};

/** The live states: a pulsing dot says "this is changing on its own". */
const PULSING: ReadonlySet<string> = new Set(["active", "expiring", "overdue"]);

export function StatusPill({
  status,
  label,
  showPulse = true,
  size = "md",
  className,
  ...props
}: StatusPillProps) {
  const key = (status || "").toLowerCase();
  const known = (STATUS as Record<string, { tone: Tone; label: string } | undefined>)[key];
  const tone = TONE_CLASSES[known?.tone ?? "slate"];
  const displayText = label || known?.label || status || "Unknown";
  const isPulsing = showPulse && PULSING.has(key);

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border font-medium tracking-wide transition-colors",
        size === "sm" ? "text-2xs px-2 py-0.25" : "text-xs px-2.5 py-0.5",
        tone.bg,
        tone.text,
        tone.border,
        className
      )}
      {...props}
    >
      <span className="relative flex h-2 w-2 items-center justify-center">
        {isPulsing && (
          <span
            className={cn(
              "absolute inline-flex h-full w-full animate-ping rounded-full opacity-75",
              tone.dot
            )}
          />
        )}
        <span className={cn("relative inline-flex h-1.5 w-1.5 rounded-full", tone.dot)} />
      </span>
      <span>{displayText}</span>
    </span>
  );
}
