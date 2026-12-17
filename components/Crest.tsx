// Club crest — shows the uploaded logo, or a grey circle until one is added
export default function Crest({ url, name, size = 28 }: { url?: string | null; name: string; size?: number }) {
  if (url) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={url} alt={`${name} crest`} width={size} height={size} className="shrink-0 object-contain" style={{ width: size, height: size }} />;
  }
  return <span aria-hidden className="shrink-0 rounded-full bg-line" style={{ width: size, height: size }} />;
}
