import { useId, type ComponentProps, type ReactNode } from "react";

/** The message sits outside the label, so the field keeps its own name and describes the error. */
export function Field({ label, error, hint, id, ...input }:
  { label: string; error?: string; hint?: string } & ComponentProps<"input">) {
  const generated = useId();
  const inputId = id ?? generated;
  const note = error ?? hint;
  return <div className="grid min-w-0 gap-2 text-sm">
    <label htmlFor={inputId}>{label}</label>
    <input {...input} id={inputId} aria-invalid={error ? true : undefined}
      aria-describedby={note ? `${inputId}-note` : undefined}
      className={`myth-input w-full min-w-0 ${error ? "border-hp-red!" : ""}`} />
    {note && <span id={`${inputId}-note`} role={error ? "alert" : undefined}
      className={`text-xs ${error ? "text-hp-red" : "text-text-muted"}`}>{note}</span>}
  </div>;
}

export function Notice({ tone = "info", children }: { tone?: "info" | "error" | "success"; children: ReactNode }) {
  const tones = {
    info: "border-gold-dim/60 text-text-secondary",
    error: "border-hp-red/60 text-hp-red",
    success: "border-emerald/50 text-emerald",
  };
  return <p role={tone === "error" ? "alert" : "status"} className={`rounded-xl border p-4 text-sm ${tones[tone]}`}>
    {children}
  </p>;
}

export function Choice({ checked, onSelect, name, children }:
  { checked: boolean; onSelect: () => void; name: string; children: ReactNode }) {
  return <label className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 text-sm transition-colors ${
    checked ? "border-emerald/70 bg-emerald/5" : "border-gold-dim/45 hover:border-gold-muted"}`}>
    <input type="radio" name={name} checked={checked} onChange={onSelect} className="mt-1 accent-[var(--color-emerald)]" />
    <span className="min-w-0 flex-1">{children}</span>
  </label>;
}
