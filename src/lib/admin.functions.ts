import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

type Role = "admin" | "editor" | "recrutador" | "viewer";

async function assertAdmin(supabase: unknown, userId: string) {
  const client = supabase as {
    from: (table: string) => {
      select: (columns: string) => {
        eq: (column: string, value: string) => { eq: (column: string, value: string) => { limit: (count: number) => Promise<{ data: unknown[] | null; error: { message: string } | null }> } };
      };
    };
  };
  const { data, error } = await client
    .from("user_roles")
    .select("id")
    .eq("user_id", userId)
    .eq("role", "admin")
    .limit(1);
  if (error) throw new Error(error.message);
  if (!data?.length) throw new Error("Forbidden — apenas administradores.");
}

async function assertAdminPrivileged(userId: string) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin
    .from("user_roles")
    .select("id")
    .eq("user_id", userId)
    .eq("role", "admin")
    .limit(1);
  if (error) throw new Error(error.message);
  if (!data?.length) throw new Error("Forbidden — apenas administradores.");
}

export const adminCreateUser = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: {
    email: string; password: string; nome: string; cargo?: string;
    responsavelRh?: string; role: Role; status?: "ativo" | "inativo";
  }) => data)
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    if (!data.email || !data.password || data.password.length < 6) {
      throw new Error("Email e senha (mínimo 6 caracteres) são obrigatórios.");
    }
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: created, error: createErr } = await supabaseAdmin.auth.admin.createUser({
      email: data.email,
      password: data.password,
      email_confirm: true,
      user_metadata: { nome: data.nome },
    });
    if (createErr || !created?.user) {
      throw new Error(`Erro ao criar usuário: ${createErr?.message ?? "desconhecido"}`);
    }
    const uid = created.user.id;

    const admin = supabaseAdmin as unknown as { rpc: (fn: string, args: Record<string, unknown>) => Promise<{ error: { message: string } | null }> };
    const { error: profErr } = await admin.rpc("admin_upsert_profile", {
      _target: uid,
      _email: data.email,
      _nome: data.nome ?? "",
      _cargo: data.cargo ?? "",
      _responsavel_rh: data.responsavelRh ?? "",
      _status: data.status ?? "ativo",
      _role: data.role,
    });
    if (profErr) throw new Error(profErr.message);
    return { ok: true, userId: uid };
  });

export const adminClaimFirstUser = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: currentRoles, error: currentErr } = await supabaseAdmin
      .from("user_roles")
      .select("role")
      .eq("user_id", context.userId);
    if (currentErr) throw new Error(currentErr.message);
    if ((currentRoles ?? []).some((r) => r.role === "admin")) return { ok: true };

    const { data: existingAdmins, error: lookupErr } = await supabaseAdmin
      .from("user_roles")
      .select("id")
      .eq("role", "admin")
      .limit(1);
    if (lookupErr) throw new Error(lookupErr.message);
    if ((existingAdmins ?? []).length > 0) return { ok: false };

    const { error: insertErr } = await supabaseAdmin
      .from("user_roles")
      .upsert([
        { user_id: context.userId, role: "admin" },
        { user_id: context.userId, role: "editor" },
      ], { onConflict: "user_id,role" });
    if (insertErr) throw new Error(insertErr.message);
    return { ok: true };
  });

export const adminUpdateProfile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: {
    user_id: string; email: string; nome: string; cargo?: string;
    responsavel_rh?: string; role: Role; status: "ativo" | "inativo";
  }) => data)
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    if (!data.user_id || !data.email) throw new Error("Usuário e email são obrigatórios.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { error: authErr } = await supabaseAdmin.auth.admin.updateUserById(data.user_id, {
      user_metadata: { nome: data.nome ?? "" },
      email_confirm: true,
    } as { user_metadata: { nome: string }; email_confirm: boolean });
    if (authErr) throw new Error(authErr.message);

    const admin = supabaseAdmin as unknown as { rpc: (fn: string, args: Record<string, unknown>) => Promise<{ error: { message: string } | null }> };
    const { error: profErr } = await admin.rpc("admin_upsert_profile", {
      _target: data.user_id,
      _email: data.email,
      _nome: data.nome ?? "",
      _cargo: data.cargo ?? "",
      _responsavel_rh: data.responsavel_rh ?? "",
      _status: data.status,
      _role: data.role,
    });
    if (profErr) throw new Error(profErr.message);
    return { ok: true };
  });

export const adminUpdateUserPassword = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { userId: string; newPassword: string }) => data)
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    if (!data.newPassword || data.newPassword.length < 6) {
      throw new Error("A senha precisa ter pelo menos 6 caracteres.");
    }
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.auth.admin.updateUserById(data.userId, {
      password: data.newPassword,
      email_confirm: true,
    } as { password: string; email_confirm: boolean });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const adminSetUserStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { userId: string; status: "ativo" | "inativo" }) => data)
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const admin = supabaseAdmin as unknown as { rpc: (fn: string, args: Record<string, unknown>) => Promise<{ error: { message: string } | null }> };
    const { error } = await admin.rpc("admin_set_status", { _target: data.userId, _status: data.status });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const adminDeleteUser = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { userId: string }) => data)
  .handler(async ({ data, context }) => {
    await assertAdminPrivileged(context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.auth.admin.deleteUser(data.userId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });
