import { create } from "zustand";
import { supabase } from "@/integrations/supabase/client";

export type Role = "admin" | "editor" | "viewer";

type AuthState = {
  ready: boolean;
  userId: string | null;
  email: string | null;
  role: Role;
  isAdmin: boolean;
  isEditor: boolean; // true for admin OR editor (write capable)
  init: () => Promise<void>;
  signInEmail: (email: string, password: string) => Promise<{ error?: string }>;
  signUpEmail: (email: string, password: string) => Promise<{ error?: string }>;
  signOut: () => Promise<void>;
  claimAdmin: () => Promise<boolean>;
  refreshRole: () => Promise<void>;
};

let initialized = false;
const db = supabase as unknown as {
  from: (t: string) => {
    select: (s: string) => {
      eq: (k: string, v: string) => Promise<{ data: { role: Role }[] | null }>;
    };
  };
  rpc: (fn: string, args?: Record<string, unknown>) => Promise<{ data: unknown; error: { message: string } | null }>;
};

export const useAuth = create<AuthState>((set, get) => ({
  ready: false,
  userId: null,
  email: null,
  role: "viewer",
  isAdmin: false,
  isEditor: false,

  init: async () => {
    if (initialized) return;
    initialized = true;
    const { data: { session } } = await supabase.auth.getSession();
    if (session?.user) {
      set({ userId: session.user.id, email: session.user.email ?? null });
      await get().refreshRole();
    }
    set({ ready: true });
    supabase.auth.onAuthStateChange(async (_e, sess) => {
      if (sess?.user) {
        set({ userId: sess.user.id, email: sess.user.email ?? null });
        await get().refreshRole();
      } else {
        set({ userId: null, email: null, role: "viewer", isAdmin: false, isEditor: false });
      }
    });
  },

  signInEmail: async (email, password) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return { error: error?.message };
  },

  signUpEmail: async (email, password) => {
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: window.location.origin },
    });
    return { error: error?.message };
  },

  signOut: async () => {
    await supabase.auth.signOut();
  },

  claimAdmin: async () => {
    const { data, error } = await db.rpc("claim_admin");
    if (error) return false;
    await get().refreshRole();
    return Boolean(data);
  },

  refreshRole: async () => {
    const { userId } = get();
    if (!userId) {
      set({ role: "viewer", isAdmin: false, isEditor: false });
      return;
    }
    const { data } = await db.from("user_roles").select("role").eq("user_id", userId);
    const roles = (data ?? []).map((r) => r.role);
    const isAdmin = roles.includes("admin");
    const isEditor = isAdmin || roles.includes("editor");
    const role: Role = isAdmin ? "admin" : isEditor ? "editor" : "viewer";
    set({ role, isAdmin, isEditor });
  },
}));
