"use client";

import { useRef, useState } from "react";
import { uploadImage } from "@/lib/upload";

// Shared admin building blocks

export function AdminTitle({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
      <h1 className="font-display text-[34px] font-bold uppercase leading-none md:text-[40px]">{title}</h1>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

export function Card({ title, children, className = "" }: { title?: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={`rounded-lg border border-line bg-surface p-5 ${className}`}>
      {title && <h2 className="mb-4 font-display text-xl font-semibold uppercase">{title}</h2>}
      {children}
    </div>
  );
}

type BtnProps = React.ButtonHTMLAttributes<HTMLButtonElement> & { kind?: "primary" | "dark" | "outline" | "danger" };
export function Btn({ kind = "outline", className = "", ...props }: BtnProps) {
  const styles = {
    primary: "bg-brand text-white hover:bg-brand-dark",
    dark: "bg-ink text-white hover:opacity-90",
    outline: "border border-line bg-surface hover:border-ink",
    danger: "border border-brand/40 bg-surface text-brand-dark hover:bg-brand-subtle",
  }[kind];
  return <button {...props} className={`rounded-md px-4 py-2.5 label-caps transition disabled:opacity-40 ${styles} ${className}`} />;
}

export function Label({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <label className="block space-y-1.5">
      <span className="label-caps text-ink-soft">{label}</span>
      {children}
      {hint && <span className="block text-xs text-ink-soft">{hint}</span>}
    </label>
  );
}

export function Pill({ text, tone = "grey" }: { text: string; tone?: "grey" | "dark" | "red" | "green" }) {
  const t = { grey: "bg-page text-ink-soft", dark: "bg-ink text-white", red: "bg-brand text-white", green: "bg-win text-white" }[tone];
  return <span className={`inline-block rounded px-2 py-0.5 label-caps ${t}`}>{text}</span>;
}

export function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <button type="button" onClick={() => onChange(!value)} className="flex w-full items-center justify-between gap-3 py-1 text-left">
      <span>{label}</span>
      <span className={`flex h-[22px] w-10 items-center rounded-full p-0.5 transition ${value ? "justify-end bg-win" : "justify-start bg-line"}`}>
        <span className="size-[18px] rounded-full bg-white shadow" />
      </span>
    </button>
  );
}

// Image picker that uploads straight to Supabase Storage
export function ImageUpload({ label, value, onChange, folder, keepPng = false, maxSize, round = false, guide }: {
  label: string;
  guide?: { size: string; ratio: string; format: string; weight: string; tip?: string };
  value: string | null;
  onChange: (url: string | null) => void;
  folder: string;
  keepPng?: boolean;
  maxSize?: number;
  round?: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function pick(file?: File) {
    if (!file) return;
    setBusy(true);
    setError("");
    try {
      onChange(await uploadImage(file, folder, { keepPng, maxSize }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed");
    }
    setBusy(false);
  }

  return (
    <div className="space-y-1.5">
      <span className="label-caps text-ink-soft">{label}</span>
      <div
        onClick={() => input.current?.click()}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => { e.preventDefault(); pick(e.dataTransfer.files[0]); }}
        className={`grid cursor-pointer place-items-center overflow-hidden border border-dashed border-line bg-page bg-contain bg-center bg-no-repeat text-center hover:border-ink ${round ? "mx-auto size-40 rounded-full" : "h-44 rounded-lg"}`}
        style={value ? { backgroundImage: `url(${value})` } : undefined}
      >
        {!value && (
          <span className="px-4">
            <span className="block font-display text-lg font-semibold">{busy ? "Uploading…" : "Drop image or click to upload"}</span>
            <span className="text-xs text-ink-soft">Drag a photo here or click to choose</span>
          </span>
        )}
        {value && busy && <span className="rounded bg-white/90 px-2 py-1 text-sm">Uploading…</span>}
      </div>
      <input ref={input} type="file" accept="image/*" hidden onChange={(e) => pick(e.target.files?.[0])} />
      {guide && (
        <div className="rounded-md bg-page p-3 text-xs leading-5 text-ink-soft">
          <p><b className="text-ink">Best size:</b> {guide.size} ({guide.ratio})</p>
          <p><b className="text-ink">Format:</b> {guide.format} · <b className="text-ink">Max:</b> {guide.weight}</p>
          {guide.tip && <p className="mt-1">{guide.tip}</p>}
        </div>
      )}
      {value && <button type="button" onClick={() => onChange(null)} className="text-xs text-brand-dark underline">Remove image</button>}
      {error && <p className="text-sm text-brand-dark">{error}</p>}
    </div>
  );
}

// Converts between the database's UTC time and the <input type="datetime-local"> (your computer's time — Nepal)
export function toLocalInput(iso: string | null) {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
export function fromLocalInput(value: string) {
  return value ? new Date(value).toISOString() : null;
}

export function useToast() {
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null);
  const show = (text: string, ok = true) => {
    setMsg({ text, ok });
    setTimeout(() => setMsg(null), 2500);
  };
  const node = msg ? (
    <div className={`fixed bottom-5 right-5 z-50 rounded-lg px-4 py-3 text-white shadow-lg ${msg.ok ? "bg-ink" : "bg-brand-dark"}`}>{msg.text}</div>
  ) : null;
  return { show, node };
}
