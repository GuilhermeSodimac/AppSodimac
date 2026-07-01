import { create } from "zustand";
import { supabase } from "@/integrations/supabase/client";
import type { Role } from "./auth-store";
import { adminCreateUser, adminUpdateUserPassword, adminDeleteUser } from "./admin.functions";

export type Profile = {
  user_id: string;
  email: string;
  nome: string;
  cargo: string;
  responsavel_rh: string;
  status: "ativo" | "inativo";
  role: Role;
};

const db = supabase as unknown as {
  from: (t: string) => {
    select: (s?: string) => Promise<{ data: unknown[] | null; error: unknown }>;
  };
  rpc: (fn: string, args?: Record<string, unknown>) => Promise<{ data: unknown; error: { message: string } | null }>;
};

type State = {
  profiles: Profile[];
  loaded: boolean;
  load: () => Promise<void>;
  upsertProfile: (p: Omit<Profile, "role"> & { role?: Role }) => Promise<{ error?: string }>;
  createUser: (input: { email: string; password: string; nome: string; cargo: string; responsavelRh: string; role: Role; status: "ativo" | "inativo" }) => Promise<{ error?: string }>;
  updatePassword: (userId: string, newPassword: string) => Promise<{ error?: string }>;
  deleteUser: (userId: string) => Promise<{ error?: string }>;
  setRole: (userId: string, role: Role) => Promise<{ error?: string }>;
  setStatus: (userId: string, status: "ativo" | "inativo") => Promise<{ error?: string }>;
};

function rolesToRole(roles: string[]): Role {
  if (roles.includes("admin")) return "admin";
  if (roles.includes("editor")) return "editor";
  if (roles.includes("recrutador")) return "recrutador";
  return "viewer";
}

export const useProfiles = create<State>((set, get) => ({
  profiles: [],
  loaded: false,

  load: async () => {
    const [pRes, rRes] = await Promise.all([
      db.from("profiles").select("*"),
      db.from("user_roles").select("user_id, role"),
    ]);
    const profs = ((pRes.data as Omit<Profile, "role">[]) ?? []);
    const rolesByUser = new Map<string, string[]>();
    ((rRes.data as { user_id: string; role: string }[] | null) ?? []).forEach((r) => {
      const arr = rolesByUser.get(r.user_id) ?? [];
      arr.push(r.role);
      rolesByUser.set(r.user_id, arr);
    });
    const merged: Profile[] = profs.map((p) => ({ ...p, role: rolesToRole(rolesByUser.get(p.user_id) ?? []) }));
    set({ profiles: merged, loaded: true });
  },

  upsertProfile: async (p) => {
    const args: Record<string, unknown> = {
      _target: p.user_id,
      _email: p.email,
      _nome: p.nome,
      _cargo: p.cargo,
      _responsavel_rh: p.responsavel_rh,
      _status: p.status,
    };
    if (p.role) args._role = p.role;
    const { error } = await db.rpc("admin_upsert_profile", args);
    if (error) return { error: error.message };
    await get().load();
    return {};
  },

  createUser: async (input) => {
    try {
      await adminCreateUser({ data: input });
      await get().load();
      return {};
    } catch (e) {
      return { error: (e as Error).message };
    }
  },

  updatePassword: async (userId, newPassword) => {
    try {
      await adminUpdateUserPassword({ data: { userId, newPassword } });
      return {};
    } catch (e) {
      return { error: (e as Error).message };
    }
  },

  deleteUser: async (userId) => {
    try {
      await adminDeleteUser({ data: { userId } });
      await get().load();
      return {};
    } catch (e) {
      return { error: (e as Error).message };
    }
  },

  setRole: async (userId, role) => {
    const { error } = await db.rpc("admin_set_role", { _target: userId, _role: role });
    if (error) return { error: error.message };
    await get().load();
    return {};
  },

  setStatus: async (userId, status) => {
    const { error } = await db.rpc("admin_set_status", { _target: userId, _status: status });
    if (error) return { error: error.message };
    await get().load();
    return {};
  },
}));
