import { createClient } from "@supabase/supabase-js";

// One shared connection, used by both server pages and the browser (admin, votes, live updates).
// The publishable key is safe in the browser — Row Level Security decides what it can do.
export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!
);
