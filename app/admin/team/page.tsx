"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { AdminTitle, Btn, Card, Label, useToast } from "@/components/admin/ui";
import { CAN, NoAccess, ROLE_INFO, useRole, type Role } from "@/components/admin/role";

type Person = { id: string; email: string | null; full_name: string | null; role: Role; created_at: string };

// TEAM ACCESS — owner invites editors/reporters and sets what they can do
export default function TeamPage() {
  const role = useRole();
  const toast = useToast();
  const [people, setPeople] = useState<Person[]>([]);
  const [me, setMe] = useState<string | null>(null);
  const [form, setForm] = useState({ email: "", name: "", role: "editor" as Role });
  const [busy, setBusy] = useState(false);

  async function load() {
    const { data: { user } } = await supabase.auth.getUser();
    setMe(user?.id ?? null);
    const { data } = await supabase.from("profiles").select("*").order("created_at");
    setPeople((data ?? []) as Person[]);
  }
  useEffect(() => { load(); }, []);

  if (!CAN.team(role)) return <NoAccess />;

  async function call(method: "POST" | "DELETE", body: object) {
    const { data: { session } } = await supabase.auth.getSession();
    const res = await fetch("/api/team", {
      method,
      headers: { "content-type": "application/json", authorization: `Bearer ${session?.access_token}` },
      body: JSON.stringify(body),
    });
    return res.json() as Promise<{ ok?: boolean; error?: string }>;
  }

  async function invite(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const r = await call("POST", form);
    setBusy(false);
    if (r.error) return toast.show(r.error, false);
    toast.show(`Invite sent to ${form.email}`);
    setForm({ email: "", name: "", role: form.role });
    setTimeout(load, 1500);
  }

  async function changeRole(p: Person, newRole: Role) {
    const { error } = await supabase.from("profiles").update({ role: newRole }).eq("id", p.id);
    if (error) return toast.show(error.message, false);
    toast.show(`${p.email} is now ${newRole}`);
    load();
  }

  async function remove(p: Person) {
    if (!confirm(`Remove ${p.email}? They will no longer be able to log in.`)) return;
    const r = await call("DELETE", { id: p.id });
    if (r.error) return toast.show(r.error, false);
    toast.show("Removed");
    load();
  }

  return (
    <>
      <AdminTitle title="Team access" />
      <div className="grid gap-4 xl:grid-cols-[1fr_380px]">
        <Card title="People">
          <div className="divide-y divide-line">
            {people.map((p) => (
              <div key={p.id} className="flex flex-wrap items-center gap-3 py-3">
                <span className="min-w-[200px] flex-1">
                  <span className="block font-semibold">{p.full_name || p.email}</span>
                  {p.full_name && <span className="text-sm text-ink-soft">{p.email}</span>}
                </span>
                {p.id === me ? (
                  <span className="label-caps text-brand-dark">You · {p.role}</span>
                ) : (
                  <>
                    <select className="field w-36" value={p.role} onChange={(e) => changeRole(p, e.target.value as Role)}>
                      {(["owner", "admin", "editor", "reporter"] as Role[]).map((r) => <option key={r} value={r}>{r}</option>)}
                    </select>
                    <Btn kind="danger" onClick={() => remove(p)}>Remove</Btn>
                  </>
                )}
              </div>
            ))}
          </div>
        </Card>

        <div className="space-y-4">
          <Card title="Invite someone">
            <form onSubmit={invite} className="space-y-3">
              <Label label="Email"><input className="field" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Label>
              <Label label="Name (optional)"><input className="field" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Label>
              <Label label="Role">
                <select className="field" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as Role })}>
                  <option value="editor">Editor</option>
                  <option value="reporter">Reporter</option>
                  <option value="admin">Admin</option>
                </select>
              </Label>
              <Btn kind="primary" className="w-full" disabled={busy}>{busy ? "Sending…" : "Send invite"}</Btn>
              <p className="text-xs text-ink-soft">They get an email with a link to set their password.</p>
            </form>
          </Card>
          <Card title="Roles">
            <div className="space-y-2 text-sm">
              {(Object.keys(ROLE_INFO) as Role[]).map((r) => (
                <p key={r}><b className="capitalize">{r}:</b> {ROLE_INFO[r]}</p>
              ))}
            </div>
          </Card>
        </div>
      </div>
      {toast.node}
    </>
  );
}
