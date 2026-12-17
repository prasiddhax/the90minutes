import { supabase } from "@/lib/supabase";

// Shrinks a photo in the browser before upload (keeps Supabase's free 1 GB storage going a long way),
// then stores it in the "media" bucket and returns its public URL.
export async function uploadImage(file: File, folder: string, opts: { maxSize?: number; keepPng?: boolean } = {}) {
  const max = opts.maxSize ?? 1600;
  let blob: Blob = file;
  let ext = file.name.split(".").pop()?.toLowerCase() ?? "jpg";

  if (file.type !== "image/svg+xml" && file.type !== "image/gif") {
    const img = await createImageBitmap(file);
    const scale = Math.min(1, max / Math.max(img.width, img.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.width * scale);
    canvas.height = Math.round(img.height * scale);
    canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);

    const png = opts.keepPng || file.type === "image/png";
    const type = png ? "image/png" : "image/webp";
    ext = png ? "png" : "webp";
    blob = await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Could not process image"))), type, 0.82)
    );
  }

  const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const { error } = await supabase.storage.from("media").upload(path, blob, { contentType: blob.type || file.type, upsert: false });
  if (error) throw error;
  return supabase.storage.from("media").getPublicUrl(path).data.publicUrl;
}
