import { useEffect, useMemo, useState } from "react";
import { useProfiles, type Profile } from "@/lib/profiles-store";
import { useAuth, type Role } from "@/lib/auth-store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Search, UserPlus, ShieldCheck, KeyRound, Trash2 } from "lucide-react";

const ROLE_LABEL: Record<Role, string> = {
  admin: "Administrador",
  editor: "Editor",
  recrutador: "Recrutador",
  viewer: "Visualizador",
};

export function AdminUsers() {
  const { isAdmin, role, claimAdmin } = useAuth();
  const { profiles, load, loaded, upsertProfile, createUser, updatePassword, setStatus, deleteUser } = useProfiles();
  const [busca, setBusca] = useState("");
  const [fRole, setFRole] = useState<string>("todos");
  const [fStatus, setFStatus] = useState<string>("todos");
  const [editing, setEditing] = useState<Profile | null>(null);
  const [creating, setCreating] = useState(false);
  const [pwUser, setPwUser] = useState<Profile | null>(null);
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  useEffect(() => { if (!loaded) load(); }, [loaded, load]);

  const filtered = useMemo(() => {
    const term = busca.trim().toLowerCase();
    return profiles.filter((p) => {
      if (term && !p.nome.toLowerCase().includes(term) && !p.email.toLowerCase().includes(term)) return false;
      if (fRole !== "todos" && p.role !== fRole) return false;
      if (fStatus !== "todos" && p.status !== fStatus) return false;
      return true;
    });
  }, [profiles, busca, fRole, fStatus]);

  function notify(type: "ok" | "err", text: string) {
    setMsg({ type, text });
    setTimeout(() => setMsg(null), 4000);
  }

  async function tryClaim() {
    const ok = await claimAdmin();
    notify(ok ? "ok" : "err", ok ? "Você agora é o administrador." : "Já existe um administrador. Peça acesso a ele.");
  }

  if (!isAdmin) {
    return (
      <div className="space-y-6">
        <header className="card-elev navy-grad p-6">
          <h1 className="text-2xl font-semibold">Administração</h1>
          <p className="opacity-80 text-sm mt-1">Esta área é restrita a administradores. Seu perfil atual: <strong>{ROLE_LABEL[role]}</strong>.</p>
        </header>
        <div className="card-elev p-6 text-sm space-y-3">
          <p>Se ainda não há administrador definido no sistema, você pode reivindicar o papel agora:</p>
          <Button onClick={tryClaim}><ShieldCheck className="h-4 w-4 mr-2" /> Reivindicar Administrador</Button>
          {msg && <p className="text-xs text-muted-foreground">{msg.text}</p>}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <header className="card-elev navy-grad p-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-xs uppercase tracking-[0.2em] opacity-70">Configurações</div>
          <h1 className="text-3xl font-semibold mt-1">Usuários & Permissões</h1>
          <p className="opacity-80 text-sm mt-1">Cadastre, edite, altere senhas e defina o perfil de acesso.</p>
        </div>
        <Button variant="secondary" onClick={() => setCreating(true)}><UserPlus className="h-4 w-4 mr-2" /> Novo usuário</Button>
      </header>

      {msg && (
        <div className={`card-elev p-3 text-sm border-l-4 ${msg.type === "ok" ? "border-l-success" : "border-l-danger"}`}>{msg.text}</div>
      )}

      <div className="card-elev p-4 flex flex-wrap items-end gap-3">
        <div className="flex-1 min-w-[200px]">
          <Label className="text-[10px] uppercase tracking-wider text-muted-foreground">Buscar</Label>
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
            <input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Nome ou email..." className="w-full rounded-md border border-input bg-background pl-8 pr-2 py-1.5 text-sm outline-none focus:border-primary" />
          </div>
        </div>
        <div>
          <Label className="text-[10px] uppercase tracking-wider text-muted-foreground block">Perfil</Label>
          <select value={fRole} onChange={(e) => setFRole(e.target.value)} className="rounded-md border border-input bg-background px-2 py-1.5 text-sm">
            <option value="todos">Todos</option>
            <option value="admin">Administrador</option>
            <option value="editor">Editor</option>
            <option value="recrutador">Recrutador</option>
            <option value="viewer">Visualizador</option>
          </select>
        </div>
        <div>
          <Label className="text-[10px] uppercase tracking-wider text-muted-foreground block">Status</Label>
          <select value={fStatus} onChange={(e) => setFStatus(e.target.value)} className="rounded-md border border-input bg-background px-2 py-1.5 text-sm">
            <option value="todos">Todos</option>
            <option value="ativo">Ativo</option>
            <option value="inativo">Inativo</option>
          </select>
        </div>
      </div>

      <div className="card-elev overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-muted text-xs uppercase tracking-wider text-muted-foreground">
            <tr>
              <th className="px-4 py-3 text-left">Nome</th>
              <th className="px-4 py-3 text-left">Email</th>
              <th className="px-4 py-3 text-left">Cargo</th>
              <th className="px-4 py-3 text-left">Perfil</th>
              <th className="px-4 py-3 text-left">Status</th>
              <th className="px-4 py-3 text-right">Ações</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((p) => (
              <tr key={p.user_id} className="border-t">
                <td className="px-4 py-3 font-medium">{p.nome || "—"}</td>
                <td className="px-4 py-3 text-muted-foreground">{p.email}</td>
                <td className="px-4 py-3 text-muted-foreground">{p.cargo || "—"}</td>
                <td className="px-4 py-3">
                  <span className={roleBadgeClass(p.role, p.status)}>
                    {ROLE_LABEL[p.role]}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <button
                    onClick={async () => {
                      const { error } = await setStatus(p.user_id, p.status === "ativo" ? "inativo" : "ativo");
                      notify(error ? "err" : "ok", error ?? "Status atualizado.");
                    }}
                    className={`text-xs rounded-full px-2 py-0.5 ${p.status === "ativo" ? "bg-success/15 text-success" : "bg-muted text-muted-foreground"}`}
                  >
                    {p.status === "ativo" ? "Ativo" : "Inativo"}
                  </button>
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="flex items-center gap-1 justify-end">
                    <Button size="sm" variant="ghost" onClick={() => setEditing(p)}>Editar</Button>
                    <Button size="sm" variant="ghost" onClick={() => setPwUser(p)} title="Alterar senha"><KeyRound className="h-3.5 w-3.5" /></Button>
                    <Button size="sm" variant="ghost" className="text-danger" onClick={async () => {
                      if (!confirm(`Excluir usuário ${p.email}? Esta ação é irreversível.`)) return;
                      const { error } = await deleteUser(p.user_id);
                      notify(error ? "err" : "ok", error ?? "Usuário removido.");
                    }} title="Excluir"><Trash2 className="h-3.5 w-3.5" /></Button>
                  </div>
                </td>
              </tr>
            ))}
            {!filtered.length && (
              <tr><td colSpan={6} className="px-4 py-10 text-center text-muted-foreground">Nenhum usuário encontrado.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="card-elev p-5 text-sm space-y-2">
        <h3 className="font-semibold">Perfis de acesso</h3>
        <ul className="text-xs text-muted-foreground space-y-1">
          <li>• <strong className="text-foreground">Administrador</strong>: acesso total — usuários, senhas, todas as vagas.</li>
          <li>• <strong className="text-foreground">Editor</strong>: edita todas as vagas e importa dados.</li>
          <li>• <strong className="text-foreground">Recrutador</strong>: vê e edita apenas as vagas em que é Responsável RH.</li>
          <li>• <strong className="text-foreground">Visualizador</strong>: apenas leitura.</li>
        </ul>
      </div>

      <UserDialog
        open={creating || !!editing}
        mode={creating ? "create" : "edit"}
        profile={editing}
        onClose={() => { setCreating(false); setEditing(null); }}
        onSaveCreate={async (payload) => {
          const { error } = await createUser(payload);
          notify(error ? "err" : "ok", error ?? "Usuário criado com sucesso.");
          return !error;
        }}
        onSaveEdit={async (payload) => {
          const { error: e1 } = await upsertProfile({
            user_id: payload.user_id, email: payload.email, nome: payload.nome, cargo: payload.cargo,
            responsavel_rh: payload.responsavel_rh, status: payload.status, role: payload.role,
          });
          if (e1) { notify("err", e1); return false; }
          if (payload.newPassword) {
            const { error: e2 } = await updatePassword(payload.user_id, payload.newPassword);
            if (e2) { notify("err", e2); return false; }
          }
          notify("ok", payload.newPassword ? "Usuário e senha atualizados com sucesso." : "Usuário atualizado com sucesso.");
          return true;
        }}
      />

      <PasswordDialog
        open={!!pwUser}
        user={pwUser}
        onClose={() => setPwUser(null)}
        onSave={async (uid, pw) => {
          const { error } = await updatePassword(uid, pw);
          notify(error ? "err" : "ok", error ?? "Senha atualizada com sucesso.");
          return !error;
        }}
      />
    </div>
  );
}

function roleBadgeClass(role: Role, status: "ativo" | "inativo") {
  const base = "inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold shadow-sm";
  const inactive = status === "inativo" ? " opacity-50 grayscale" : "";
  const variants: Record<Role, string> = {
    admin: "border-primary/35 bg-primary/20 text-primary",
    editor: "border-success/35 bg-success/20 text-success",
    recrutador: "border-info/35 bg-info/20 text-info",
    viewer: "border-border bg-secondary text-secondary-foreground",
  };
  return `${base} ${variants[role]}${inactive}`;
}

type FormShape = {
  user_id: string; email: string; password: string; passwordConfirm: string;
  newPassword: string; newPasswordConfirm: string;
  nome: string; cargo: string; responsavel_rh: string;
  role: Role; status: "ativo" | "inativo";
};

const EMPTY: FormShape = {
  user_id: "", email: "", password: "", passwordConfirm: "",
  newPassword: "", newPasswordConfirm: "",
  nome: "", cargo: "", responsavel_rh: "",
  role: "viewer", status: "ativo",
};

function UserDialog({
  open, mode, profile, onClose, onSaveCreate, onSaveEdit,
}: {
  open: boolean; mode: "create" | "edit"; profile: Profile | null; onClose: () => void;
  onSaveCreate: (p: { email: string; password: string; nome: string; cargo: string; responsavelRh: string; role: Role; status: "ativo" | "inativo" }) => Promise<boolean>;
  onSaveEdit: (p: FormShape) => Promise<boolean>;
}) {
  const [f, setF] = useState<FormShape>(EMPTY);
  const [err, setErr] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setErr(null); setSaving(false);
    if (profile) setF({ ...EMPTY, user_id: profile.user_id, email: profile.email, nome: profile.nome, cargo: profile.cargo, responsavel_rh: profile.responsavel_rh, status: profile.status, role: profile.role });
    else setF(EMPTY);
  }, [profile, open]);

  async function submit() {
    setErr(null);
    if (!f.email) return setErr("Email é obrigatório.");
    if (mode === "create") {
      if (!f.password || f.password.length < 6) return setErr("A senha inicial precisa ter pelo menos 6 caracteres.");
      if (f.password !== f.passwordConfirm) return setErr("A confirmação de senha não confere.");
    } else if (f.newPassword || f.newPasswordConfirm) {
      if (f.newPassword.length < 6) return setErr("A nova senha precisa ter pelo menos 6 caracteres.");
      if (f.newPassword !== f.newPasswordConfirm) return setErr("A confirmação da nova senha não confere.");
    }
    setSaving(true);
    const ok = mode === "create"
      ? await onSaveCreate({ email: f.email, password: f.password, nome: f.nome, cargo: f.cargo, responsavelRh: f.responsavel_rh, role: f.role, status: f.status })
      : await onSaveEdit(f);
    setSaving(false);
    if (ok) onClose();
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{mode === "create" ? "Novo usuário" : "Editar usuário"}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <Row label="Nome"><Input value={f.nome} onChange={(e) => setF({ ...f, nome: e.target.value })} /></Row>
          <Row label="Email"><Input type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} disabled={mode === "edit"} /></Row>
          <Row label="Cargo"><Input value={f.cargo} onChange={(e) => setF({ ...f, cargo: e.target.value })} /></Row>
          <Row label="Responsável RH / Nome que aparece nas vagas"><Input value={f.responsavel_rh} onChange={(e) => setF({ ...f, responsavel_rh: e.target.value })} /></Row>

          <Row label="Perfil de acesso">
            <select value={f.role} onChange={(e) => setF({ ...f, role: e.target.value as Role })} className="w-full h-9 rounded-md border border-input bg-background px-2 text-sm">
              <option value="admin">Administrador</option>
              <option value="editor">Editor</option>
              <option value="recrutador">Recrutador</option>
              <option value="viewer">Visualizador</option>
            </select>
            <p className="text-[11px] text-muted-foreground mt-1">
              {f.role === "recrutador" && "Vê e edita apenas as vagas em que estiver como Responsável RH."}
              {f.role === "editor" && "Vê e edita todas as vagas."}
              {f.role === "admin" && "Acesso total incluindo gestão de usuários e senhas."}
              {f.role === "viewer" && "Apenas leitura."}
            </p>
          </Row>

          <Row label="Status">
            <select value={f.status} onChange={(e) => setF({ ...f, status: e.target.value as "ativo" | "inativo" })} className="w-full h-9 rounded-md border border-input bg-background px-2 text-sm">
              <option value="ativo">Ativo</option>
              <option value="inativo">Inativo</option>
            </select>
          </Row>

          {mode === "create" ? (
            <>
              <div className="border-t pt-3 mt-3">
                <p className="text-xs font-semibold mb-2">Senha inicial</p>
                <Row label="Senha"><Input type="password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></Row>
                <Row label="Confirmar senha"><Input type="password" value={f.passwordConfirm} onChange={(e) => setF({ ...f, passwordConfirm: e.target.value })} /></Row>
              </div>
            </>
          ) : (
            <div className="border-t pt-3 mt-3">
              <p className="text-xs font-semibold mb-2">Alterar senha (opcional)</p>
              <Row label="Nova senha"><Input type="password" value={f.newPassword} onChange={(e) => setF({ ...f, newPassword: e.target.value })} /></Row>
              <Row label="Confirmar nova senha"><Input type="password" value={f.newPasswordConfirm} onChange={(e) => setF({ ...f, newPasswordConfirm: e.target.value })} /></Row>
              <p className="text-[11px] text-muted-foreground mt-1">Deixe em branco para manter a senha atual.</p>
            </div>
          )}

          {err && <div className="text-xs text-danger">{err}</div>}
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose} disabled={saving}>Cancelar</Button>
          <Button onClick={submit} disabled={saving || !f.email}>{saving ? "Salvando…" : "Salvar"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function PasswordDialog({ open, user, onClose, onSave }: { open: boolean; user: Profile | null; onClose: () => void; onSave: (uid: string, pw: string) => Promise<boolean> }) {
  const [pw, setPw] = useState(""); const [pw2, setPw2] = useState(""); const [err, setErr] = useState<string | null>(null); const [saving, setSaving] = useState(false);
  useEffect(() => { setPw(""); setPw2(""); setErr(null); setSaving(false); }, [user, open]);
  async function submit() {
    if (!user) return;
    if (pw.length < 6) return setErr("A senha precisa ter pelo menos 6 caracteres.");
    if (pw !== pw2) return setErr("A confirmação não confere.");
    setSaving(true);
    const ok = await onSave(user.user_id, pw);
    setSaving(false);
    if (ok) onClose();
  }
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader><DialogTitle>Alterar senha — {user?.email}</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <Row label="Nova senha"><Input type="password" value={pw} onChange={(e) => setPw(e.target.value)} /></Row>
          <Row label="Confirmar nova senha"><Input type="password" value={pw2} onChange={(e) => setPw2(e.target.value)} /></Row>
          {err && <div className="text-xs text-danger">{err}</div>}
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose} disabled={saving}>Cancelar</Button>
          <Button onClick={submit} disabled={saving || !pw}>Salvar senha</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1">
      <Label className="text-xs">{label}</Label>
      {children}
    </div>
  );
}
