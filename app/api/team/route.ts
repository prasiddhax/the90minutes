import { adminClient, requireOwner } from "@/lib/supabase-admin";

const ROLES = ["admin", "editor", "reporter"];

// POST /api/team  { email, name, role }  -> sends an invite email
export async function POST(req: Request) {
  if (!(await requireOwner(req))) return Response.json({ error: "Only the owner can invite people." }, { status: 403 });

  const { email, name, role } = await req.json();
  if (!email || !ROLES.includes(role)) return Response.json({ error: "Email and a valid role are required." }, { status: 400 });

  const origin = new URL(req.url).origin;
  const { error } = await adminClient().auth.admin.inviteUserByEmail(String(email).trim().toLowerCase(), {
    data: { role, full_name: name ?? "" },
    redirectTo: `${origin}/admin/welcome`,
  });
  if (error) return Response.json({ error: error.message }, { status: 400 });
  return Response.json({ ok: true });
}

// DELETE /api/team  { id }  -> removes someone's access completely
export async function DELETE(req: Request) {
  const ownerId = await requireOwner(req);
  if (!ownerId) return Response.json({ error: "Only the owner can remove people." }, { status: 403 });

  const { id } = await req.json();
  if (!id || id === ownerId) return Response.json({ error: "You can't remove yourself." }, { status: 400 });

  const { error } = await adminClient().auth.admin.deleteUser(id);
  if (error) return Response.json({ error: error.message }, { status: 400 });
  return Response.json({ ok: true });
}
