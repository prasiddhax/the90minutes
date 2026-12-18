import { ImageResponse } from "next/og";
import { getLot, npr } from "@/lib/auction";

// Instagram-ready signing card: /api/auction-card/12  (1080×1350)
// ?size=square → 1080×1080, ?size=story → 1080×1920, ?download=1 → saves the file
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const lot = await getLot(Number(id));
  if (!lot) return new Response("Not found", { status: 404 });

  const url = new URL(req.url);
  const size = url.searchParams.get("size");
  const width = 1080;
  const height = size === "square" ? 1080 : size === "story" ? 1920 : 1350;
  const photo = lot.photo_url ?? lot.player?.photo_url ?? null;
  const crest = lot.club?.crest_url && !lot.club.crest_url.endsWith(".svg") ? lot.club.crest_url : null;
  const sold = lot.status === "sold";
  const headline = sold ? "SOLD" : lot.status === "unsold" ? "UNSOLD" : "ON THE BLOCK";

  const img = new ImageResponse(
    (
      <div style={{ width, height, display: "flex", flexDirection: "column", background: "#111111", color: "white", fontFamily: "sans-serif", position: "relative" }}>
        {photo && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={photo} alt="" width={width} height={height} style={{ position: "absolute", top: 0, left: 0, width, height, objectFit: "cover", objectPosition: "top" }} />
        )}
        <div style={{ position: "absolute", top: 0, left: 0, width, height, display: "flex", background: "linear-gradient(180deg, rgba(17,17,17,0.15) 0%, rgba(17,17,17,0.35) 40%, rgba(17,17,17,0.97) 75%)" }} />
        <div style={{ position: "absolute", top: 56, left: 64, right: 64, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", background: "#FF4A44", padding: "10px 22px", borderRadius: 8, fontSize: 34, fontWeight: 800, letterSpacing: 2 }}>{lot.auction.name.toUpperCase()}</div>
          <div style={{ display: "flex", fontSize: 44, fontWeight: 900 }}>90&apos;</div>
        </div>
        <div style={{ position: "absolute", left: 64, right: 64, bottom: 64, display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: 54, fontWeight: 900, color: sold ? "#FF4A44" : "#bbbbbb", letterSpacing: 6 }}>{headline}</div>
          <div style={{ display: "flex", fontSize: lot.name.length > 18 ? 96 : 124, fontWeight: 900, lineHeight: 0.95, marginTop: 8 }}>{lot.name.toUpperCase()}</div>
          {lot.position && <div style={{ display: "flex", fontSize: 36, opacity: 0.75, marginTop: 14 }}>{lot.position}{lot.from_club ? ` · from ${lot.from_club}` : ""}</div>}
          <div style={{ display: "flex", alignItems: "center", marginTop: 40, borderTop: "3px solid rgba(255,255,255,0.25)", paddingTop: 36 }}>
            {sold && crest && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={crest} alt="" width={120} height={120} style={{ width: 120, height: 120, objectFit: "contain", marginRight: 28 }} />
            )}
            <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
              <div style={{ display: "flex", fontSize: 30, opacity: 0.65 }}>{sold ? "JOINS" : "BASE PRICE"}</div>
              <div style={{ display: "flex", fontSize: 54, fontWeight: 800 }}>{sold ? lot.club?.name ?? "" : npr(lot.base_price)}</div>
            </div>
            {sold && <div style={{ display: "flex", fontSize: 72, fontWeight: 900, color: "#FF4A44" }}>{npr(lot.price)}</div>}
          </div>
          <div style={{ display: "flex", fontSize: 26, opacity: 0.5, marginTop: 28 }}>THE NINETY MINUTES · @the9tyminutes</div>
        </div>
      </div>
    ),
    { width, height, headers: { "Cache-Control": "public, max-age=60, s-maxage=300" } },
  );
  if (url.searchParams.get("download")) {
    img.headers.set("Content-Disposition", `attachment; filename="${lot.name.replace(/[^a-z0-9]+/gi, "-")}-${lot.status}.png"`);
  }
  return img;
}
