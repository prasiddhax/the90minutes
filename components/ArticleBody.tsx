import YouTube from "@/components/YouTube";
import { youtubeId } from "@/lib/format";

// Turns the simple text you type in the admin editor into a formatted article:
//   blank line        -> new paragraph
//   ## Heading        -> sub-heading
//   > Quote text      -> pull quote
//   - item            -> bullet list
//   YouTube link      -> embedded video (on its own line)
//   **bold**          -> bold
export default function ArticleBody({ text }: { text: string }) {
  const blocks = text.replace(/\r\n/g, "\n").split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean);

  return (
    <div className="space-y-5 text-[17px] leading-[1.7]">
      {blocks.map((block, i) => {
        if (youtubeId(block) && !block.includes(" ")) return <YouTube key={i} url={block} />;
        if (block.startsWith("## ")) return <h2 key={i} className="pt-2 font-display text-[28px] font-semibold uppercase leading-tight">{block.slice(3)}</h2>;
        if (block.startsWith("> ")) {
          return (
            <blockquote key={i} className="border-l-4 border-brand pl-4 font-display text-[26px] font-semibold uppercase leading-tight">
              {inline(block.replace(/^> ?/gm, ""))}
            </blockquote>
          );
        }
        if (block.split("\n").every((l) => l.startsWith("- "))) {
          return (
            <ul key={i} className="list-disc space-y-1 pl-6">
              {block.split("\n").map((l, k) => <li key={k}>{inline(l.slice(2))}</li>)}
            </ul>
          );
        }
        return <p key={i}>{inline(block)}</p>;
      })}
    </div>
  );
}

// **bold** and line breaks inside a paragraph
function inline(text: string) {
  return text.split("\n").map((line, li, arr) => (
    <span key={li}>
      {line.split(/(\*\*[^*]+\*\*)/g).map((part, k) =>
        part.startsWith("**") && part.endsWith("**") ? <strong key={k}>{part.slice(2, -2)}</strong> : part
      )}
      {li < arr.length - 1 && <br />}
    </span>
  ));
}
