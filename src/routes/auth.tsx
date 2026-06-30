import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/lib/auth-store";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Entrar — Reporte Executivo de Vagas" },
      { name: "description", content: "Acesse o dashboard executivo de vagas estratégicas." },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const { ready, userId, init, signInEmail, signUpEmail } = useAuth();
  const [mode, setMode] = useState<"in" | "up">("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => { init(); }, [init]);
  useEffect(() => { if (ready && userId) navigate({ to: "/" }); }, [ready, userId, navigate]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    const fn = mode === "in" ? signInEmail : signUpEmail;
    const { error } = await fn(email, password);
    setBusy(false);
    if (error) setMsg(error);
    else if (mode === "up") setMsg("Conta criada! Confirme seu email se solicitado e faça login.");
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4">
      <form onSubmit={submit} className="card-elev w-full max-w-md p-8 space-y-4">
        <div className="space-y-1 text-center">
          <div className="mx-auto h-10 w-10 rounded-lg navy-grad" />
          <h1 className="text-2xl font-semibold mt-3">Reporte Executivo de Vagas</h1>
          <p className="text-sm text-muted-foreground">
            {mode === "in" ? "Entre com sua conta para acessar o dashboard." : "Crie sua conta para começar."}
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="pw">Senha</Label>
          <Input id="pw" type="password" autoComplete={mode === "in" ? "current-password" : "new-password"} required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>

        {msg && <div className="text-sm text-danger">{msg}</div>}

        <Button type="submit" className="w-full" disabled={busy}>
          {busy ? "Aguarde..." : mode === "in" ? "Entrar" : "Criar conta"}
        </Button>

        <button type="button" onClick={() => { setMode(mode === "in" ? "up" : "in"); setMsg(null); }} className="text-sm text-muted-foreground hover:text-foreground w-full text-center">
          {mode === "in" ? "Não tem conta? Criar conta" : "Já tenho conta — entrar"}
        </button>

        <p className="text-xs text-muted-foreground text-center pt-2 border-t">
          O primeiro usuário cadastrado pode reivindicar o papel de <strong>editor</strong> dentro do dashboard.
          Os demais usuários poderão visualizar mas não editar.
        </p>
      </form>
    </div>
  );
}
