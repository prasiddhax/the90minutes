import "server-only";
import { createClient } from "@supabase/supabase-js";

// SERVER ONLY. Uses the secret key, which can do anything — never import this in a browser component.
export function adminClient() {
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!key) throw new Error("SUPABASE_SECRET_KEY is not set on the server (Vercel → Settings → Environment Variables).");
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

// Checks the request comes from a logged-in OWNER.
// Reads the role AS THAT PERSON (their own login), so it works with normal security rules.
export async function requireOwner(req: Request): Promise<{ id: string } | { error: string }> {
  const token = req.headers.get("authorization")?.replace(/^Bearer /, "");
  if (!token) return { error: "You're not logged in. Refresh the page and log in again." };

  const asUser = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: { user }, error } = await asUser.auth.getUser(token);
  if (error || !user) return { error: "Your login has expired. Log out and log in again." };

  const { data, error: roleError } = await asUser.from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (roleError) return { error: `Couldn't check your role: ${roleError.message}` };
  if (data?.role !== "owner") return { error: `Only the owner can manage people. Your role is "${data?.role ?? "none"}".` };
  return { id: user.id };
}
