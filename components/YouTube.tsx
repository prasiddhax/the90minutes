import { youtubeId } from "@/lib/format";

export default function YouTube({ url, title = "Video" }: { url: string; title?: string }) {
  const id = youtubeId(url);
  if (!id) return null;
  return (
    <div className="aspect-video overflow-hidden rounded-lg bg-ink">
      <iframe
        className="size-full"
        src={`https://www.youtube-nocookie.com/embed/${id}`}
        title={title}
        loading="lazy"
        allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen"
        allowFullScreen
      />
    </div>
  );
}
