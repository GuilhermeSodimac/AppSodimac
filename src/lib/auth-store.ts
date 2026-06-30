import { create } from "zustand";
import { supabase } from "@/integrations/supabase/client";

type AuthState = {
  ready: boolean;
  userId: string | null;
  email: string | null;
  isEditor: boolean;
  init: () => Promise<void>;
  signInEmail: (email: string, password: string) => Promise<{ error?: string }>;
  signUpEmail: (email: string, password: string) => Promise<{ error?: string }>;
  signOut: () => Promise<void>;
  claimEditor: () => Promise<boolean>;
  refreshRole: () => Promise<void>;
};

let initialized = false;

export const useAuth = create<AuthState>((set, get) => ({
  ready: false,
  userId: null,
  email: null,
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
    supabase.auth.onAuthStateChange(async (_event, sess) => {
      if (sess?.user) {
        set({ userId: sess.user.id, email: sess.user.email ?? null });
        await get().refreshRole();
      } else {
        set({ userId: null, email: null, isEditor: false });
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

  claimEditor: async () => {
    const { data, error } = await supabase.rpc("claim_editor" as never);
    if (error) return false;
    await get().refreshRole();
    return Boolean(data);
  },

  refreshRole: async () => {
    const { userId } = get();
    if (!userId) {
      set({ isEditor: false });
      return;
    }
    const { data } = await (supabase as never as { from: (t: string) => { select: (s: string) => { eq: (k: string, v: string) => { eq: (k: string, v: string) => { maybeSingle: () => Promise<{ data: unknown }> } } } } })
      .from("user_roles")
      .select("role")
      .eq("user_id", userId)
      .eq("role", "editor")
      .maybeSingle();
    set({ isEditor: !!data });
  },
}));
