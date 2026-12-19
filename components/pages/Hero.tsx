// Big red editorial header used on About / Advertise / Contact
export default function Hero({ kicker, title, lead, children }: { kicker: string; title: React.ReactNode; lead?: string; children?: React.ReactNode }) {
  return (
    <section className="relative overflow-hidden bg-brand text-white">
      <span aria-hidden className="pointer-events-none absolute -right-10 -top-24 select-none font-display text-[360px] font-bold leading-none text-white/10 md:-top-40 md:text-[560px]">90&apos;</span>
      <div className="relative mx-auto max-w-6xl px-4 py-14 md:px-6 md:py-24">
        <p className="label-caps opacity-90">{kicker}</p>
        <h1 className="mt-3 max-w-4xl font-display text-[48px] font-bold uppercase leading-[0.92] md:text-[96px]">{title}</h1>
        {lead && <p className="mt-6 max-w-2xl text-lg leading-8 text-white/90 md:text-xl">{lead}</p>}
        {children && <div className="mt-8">{children}</div>}
      </div>
    </section>
  );
}

export function Heading({ kicker, title }: { kicker?: string; title: string }) {
  return (
    <div className="mb-6">
      {kicker && <p className="label-caps text-brand-dark">{kicker}</p>}
      <h2 className="font-display text-[36px] font-bold uppercase leading-none md:text-[48px]">{title}</h2>
    </div>
  );
}
