import { create } from "zustand";
import { supabase } from "@/integrations/supabase/client";
import type { Role } from "./auth-store";
import { adminCreateUser, adminUpdateProfile, adminUpdateUserPassword, adminSetUserStatus, adminDeleteUser } from "./admin.functions";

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
    try {
      await adminUpdateProfile({ data: { ...p, role: p.role ?? "viewer" } });
      set((state) => ({
        profiles: state.profiles.map((profile) =>
          profile.user_id === p.user_id
            ? { ...profile, ...p, role: p.role ?? profile.role }
            : profile,
        ),
      }));
      await get().load();
      return {};
    } catch (e) {
      return { error: (e as Error).message };
    }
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
    const profile = get().profiles.find((p) => p.user_id === userId);
    if (!profile) return { error: "Usuário não encontrado." };
    return get().upsertProfile({ ...profile, role });
  },

  setStatus: async (userId, status) => {
    try {
      await adminSetUserStatus({ data: { userId, status } });
      set((state) => ({
        profiles: state.profiles.map((profile) => profile.user_id === userId ? { ...profile, status } : profile),
      }));
      await get().load();
      return {};
    } catch (e) {
      return { error: (e as Error).message };
    }
  },
}));
