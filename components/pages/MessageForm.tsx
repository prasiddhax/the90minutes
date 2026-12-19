"use client";

import { useState } from "react";

// Builds an email in the visitor's own mail app — no data stored on our side
export default function MessageForm({ email, topics }: { email: string; topics: string[] }) {
  const [f, setF] = useState({ name: "", topic: topics[0], message: "" });
  const href = `mailto:${email}?subject=${encodeURIComponent(`${f.topic}${f.name ? ` — ${f.name}` : ""}`)}&body=${encodeURIComponent(`${f.message}\n\n— ${f.name}`)}`;
  return (
    <form onSubmit={(e) => { e.preventDefault(); window.location.href = href; }} className="space-y-4 rounded-2xl bg-surface p-6 ring-1 ring-line md:p-8">
      <p className="font-display text-3xl font-bold uppercase">Send a message</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block"><span className="mb-1 block label-caps text-ink-soft">Your name</span>
          <input className="field w-full" required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
        <label className="block"><span className="mb-1 block label-caps text-ink-soft">About</span>
          <select className="field w-full" value={f.topic} onChange={(e) => setF({ ...f, topic: e.target.value })}>
            {topics.map((t) => <option key={t}>{t}</option>)}
          </select></label>
      </div>
      <label className="block"><span className="mb-1 block label-caps text-ink-soft">Message</span>
        <textarea className="field h-36 w-full" required value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} placeholder="Tell us what's on your mind…" /></label>
      <button className="w-full rounded-md bg-brand px-6 py-3.5 label-caps text-white transition hover:bg-ink">Write email →</button>
      <p className="text-center text-xs text-ink-soft">Opens your email app with the message ready to send.</p>
    </form>
  );
}
