"use client";

import { useState } from "react";

// Share to Facebook / WhatsApp / X, or copy the link
export default function ShareButtons({ title }: { title: string }) {
  const [copied, setCopied] = useState(false);
  const url = typeof window !== "undefined" ? window.location.href : "";
  const enc = encodeURIComponent;
  const links = [
    ["Facebook", `https://www.facebook.com/sharer/sharer.php?u=${enc(url)}`],
    ["WhatsApp", `https://wa.me/?text=${enc(`${title} ${url}`)}`],
    ["X", `https://twitter.com/intent/tweet?text=${enc(title)}&url=${enc(url)}`],
  ];

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="mr-1 label-caps text-ink-soft">Share</span>
      {links.map(([label, href]) => (
        <a key={label} href={href} target="_blank" rel="noopener" className="rounded-full border border-line bg-surface px-3 py-1 label-caps hover:border-ink">
          {label}
        </a>
      ))}
      <button
        onClick={() => {
          navigator.clipboard.writeText(window.location.href);
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        }}
        className="rounded-full border border-line bg-surface px-3 py-1 label-caps hover:border-ink"
      >
        {copied ? "Copied ✓" : "Copy link"}
      </button>
    </div>
  );
}
