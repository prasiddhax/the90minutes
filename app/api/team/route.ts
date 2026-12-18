import { adminClient, requireOwner } from "@/lib/supabase-admin";

const ROLES = ["admin", "editor", "reporter"];

// POST /api/team  { email, name, role }  -> sends an invite email
export async function POST(req: Request) {
  const owner = await requireOwner(req);
  if ("error" in owner) return Response.json({ error: owner.error }, { status: 403 });

  const { email, name, role } = await req.json();
  if (!email || !ROLES.includes(role)) return Response.json({ error: "Email and a valid role are required." }, { status: 400 });

  const origin = new URL(req.url).origin;
  let admin;
  try { admin = adminClient(); } catch (e) { return Response.json({ error: (e as Error).message }, { status: 500 }); }
  const { error } = await admin.auth.admin.inviteUserByEmail(String(email).trim().toLowerCase(), {
    data: { role, full_name: name ?? "" },
    redirectTo: `${origin}/admin/welcome`,
  });
  if (error) return Response.json({ error: error.message }, { status: 400 });
  return Response.json({ ok: true });
}

// DELETE /api/team  { id }  -> removes someone's access completely
export async function DELETE(req: Request) {
  const owner = await requireOwner(req);
  if ("error" in owner) return Response.json({ error: owner.error }, { status: 403 });
  const ownerId = owner.id;

  const { id } = await req.json();
  if (!id || id === ownerId) return Response.json({ error: "You can't remove yourself." }, { status: 400 });

  let admin;
  try { admin = adminClient(); } catch (e) { return Response.json({ error: (e as Error).message }, { status: 500 }); }
  const { error } = await admin.auth.admin.deleteUser(id);
  if (error) return Response.json({ error: error.message }, { status: 400 });
  return Response.json({ ok: true });
}
