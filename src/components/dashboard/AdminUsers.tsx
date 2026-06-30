import { useEffect, useMemo, useState } from "react";
import { useProfiles, type Profile } from "@/lib/profiles-store";
import { useAuth, type Role } from "@/lib/auth-store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Search, UserPlus, ShieldCheck } from "lucide-react";

export function AdminUsers() {
  const { isAdmin, role, claimAdmin } = useAuth();
  const { profiles, load, loaded, upsertProfile, setRole, setStatus } = useProfiles();
  const [busca, setBusca] = useState("");
  const [fRole, setFRole] = useState<string>("todos");
  const [fStatus, setFStatus] = useState<string>("todos");
  const [editing, setEditing] = useState<Profile | null>(null);
  const [creating, setCreating] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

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

  async function tryClaim() {
    const ok = await claimAdmin();
    setMsg(ok ? "Você agora é o administrador." : "Já existe um administrador. Peça acesso a ele.");
    setTimeout(() => setMsg(null), 4000);
  }

  if (!isAdmin) {
    return (
      <div className="space-y-6">
        <header className="card-elev navy-grad p-6">
          <h1 className="text-2xl font-semibold">Administração</h1>
          <p className="opacity-80 text-sm mt-1">Esta área é restrita a administradores. Seu perfil atual: <strong>{role}</strong>.</p>
        </header>
        <div className="card-elev p-6 text-sm space-y-3">
          <p>Se ainda não há administrador definido no sistema, você pode reivindicar o papel agora:</p>
          <Button onClick={tryClaim}><ShieldCheck className="h-4 w-4 mr-2" /> Reivindicar Administrador</Button>
          {msg && <p className="text-xs text-muted-foreground">{msg}</p>}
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
          <p className="opacity-80 text-sm mt-1">Cadastre, edite e controle quem acessa o dashboard.</p>
        </div>
        <Button variant="secondary" onClick={() => setCreating(true)}><UserPlus className="h-4 w-4 mr-2" /> Novo usuário</Button>
      </header>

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
              <th className="px-4 py-3 text-left">Responsável RH</th>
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
                <td className="px-4 py-3 text-muted-foreground">{p.responsavel_rh || "—"}</td>
                <td className="px-4 py-3">
                  <select value={p.role} onChange={async (e) => { await setRole(p.user_id, e.target.value as Role); }} className="rounded-md border border-input bg-background px-2 py-1 text-xs">
                    <option value="admin">Administrador</option>
                    <option value="editor">Editor</option>
                    <option value="viewer">Visualizador</option>
                  </select>
                </td>
                <td className="px-4 py-3">
                  <button
                    onClick={() => setStatus(p.user_id, p.status === "ativo" ? "inativo" : "ativo")}
                    className={`text-xs rounded-full px-2 py-0.5 ${p.status === "ativo" ? "bg-success/15 text-success" : "bg-muted text-muted-foreground"}`}
                  >
                    {p.status === "ativo" ? "Ativo" : "Inativo"}
                  </button>
                </td>
                <td className="px-4 py-3 text-right">
                  <Button size="sm" variant="ghost" onClick={() => setEditing(p)}>Editar</Button>
                </td>
              </tr>
            ))}
            {!filtered.length && (
              <tr><td colSpan={7} className="px-4 py-10 text-center text-muted-foreground">Nenhum usuário encontrado.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="card-elev p-5 text-sm space-y-2">
        <h3 className="font-semibold">Perfis de acesso</h3>
        <ul className="text-xs text-muted-foreground space-y-1">
          <li>• <strong className="text-foreground">Administrador</strong>: acesso total — usuários, vagas, importação, exportação, restauração.</li>
          <li>• <strong className="text-foreground">Editor</strong>: edita vagas, importa, exporta e atualiza status.</li>
          <li>• <strong className="text-foreground">Visualizador</strong>: apenas visualiza dashboards.</li>
        </ul>
      </div>

      <UserDialog
        open={creating || !!editing}
        onClose={() => { setCreating(false); setEditing(null); }}
        profile={editing}
        onSave={async (p) => { await upsertProfile(p); }}
      />
    </div>
  );
}

function UserDialog({ open, onClose, profile, onSave }: { open: boolean; onClose: () => void; profile: Profile | null; onSave: (p: Omit<Profile, "role">) => Promise<void> }) {
  const [f, setF] = useState<Omit<Profile, "role">>({ user_id: "", email: "", nome: "", cargo: "", responsavel_rh: "", status: "ativo" });
  useEffect(() => {
    if (profile) setF({ user_id: profile.user_id, email: profile.email, nome: profile.nome, cargo: profile.cargo, responsavel_rh: profile.responsavel_rh, status: profile.status });
    else setF({ user_id: "", email: "", nome: "", cargo: "", responsavel_rh: "", status: "ativo" });
  }, [profile, open]);

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{profile ? "Editar usuário" : "Novo usuário"}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          {!profile && (
            <p className="text-xs text-muted-foreground bg-muted/50 p-3 rounded-md">
              Novos usuários devem se cadastrar na tela de login (auto-criação). Depois disso, eles aparecem aqui e você pode definir perfil, cargo e responsável. Para já preencher os dados de alguém existente, informe o User ID dele.
            </p>
          )}
          {!profile && (
            <div className="space-y-1">
              <Label className="text-xs">User ID (UUID do auth)</Label>
              <Input value={f.user_id} onChange={(e) => setF({ ...f, user_id: e.target.value })} placeholder="uuid..." />
            </div>
          )}
          <div className="space-y-1">
            <Label className="text-xs">Nome</Label>
            <Input value={f.nome} onChange={(e) => setF({ ...f, nome: e.target.value })} />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Email</Label>
            <Input value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Cargo</Label>
            <Input value={f.cargo} onChange={(e) => setF({ ...f, cargo: e.target.value })} />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Responsável RH (nome que aparece nas vagas)</Label>
            <Input value={f.responsavel_rh} onChange={(e) => setF({ ...f, responsavel_rh: e.target.value })} />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Status</Label>
            <select value={f.status} onChange={(e) => setF({ ...f, status: e.target.value as "ativo" | "inativo" })} className="w-full rounded-md border border-input bg-background px-2 py-2 text-sm">
              <option value="ativo">Ativo</option>
              <option value="inativo">Inativo</option>
            </select>
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>Cancelar</Button>
          <Button onClick={async () => { await onSave(f); onClose(); }} disabled={!f.user_id || !f.email}>Salvar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
