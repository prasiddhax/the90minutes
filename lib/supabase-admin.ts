import "server-only";
import { createClient } from "@supabase/supabase-js";

// SERVER ONLY. Uses the secret key, which can do anything — never import this in a browser component.
export function adminClient() {
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!key) throw new Error("SUPABASE_SECRET_KEY is not set on the server (Vercel → Settings → Environment Variables).");
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

// Checks the request comes from a logged-in OWNER. Returns their user id, or null.
export async function requireOwner(req: Request) {
  const token = req.headers.get("authorization")?.replace(/^Bearer /, "");
  if (!token) return null;
  const db = adminClient();
  const { data: { user } } = await db.auth.getUser(token);
  if (!user) return null;
  const { data } = await db.from("profiles").select("role").eq("id", user.id).maybeSingle();
  return data?.role === "owner" ? user.id : null;
}
