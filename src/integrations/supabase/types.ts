export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      auditoria: {
        Row: {
          acao: string
          created_at: string
          entidade: string
          entidade_id: string | null
          id: string
          payload: Json
          user_id: string | null
          user_nome: string
        }
        Insert: {
          acao: string
          created_at?: string
          entidade: string
          entidade_id?: string | null
          id?: string
          payload?: Json
          user_id?: string | null
          user_nome?: string
        }
        Update: {
          acao?: string
          created_at?: string
          entidade?: string
          entidade_id?: string | null
          id?: string
          payload?: Json
          user_id?: string | null
          user_nome?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          cargo: string
          created_at: string
          email: string
          nome: string
          responsavel_rh: string
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          cargo?: string
          created_at?: string
          email?: string
          nome?: string
          responsavel_rh?: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          cargo?: string
          created_at?: string
          email?: string
          nome?: string
          responsavel_rh?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      saved_filters: {
        Row: {
          created_at: string
          escopo: string
          id: string
          nome: string
          payload: Json
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          escopo: string
          id?: string
          nome: string
          payload?: Json
          updated_at?: string
          user_id?: string
        }
        Update: {
          created_at?: string
          escopo?: string
          id?: string
          nome?: string
          payload?: Json
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      textos: {
        Row: {
          key: string
          updated_at: string
          value: string
        }
        Insert: {
          key: string
          updated_at?: string
          value?: string
        }
        Update: {
          key?: string
          updated_at?: string
          value?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      vaga_access: {
        Row: {
          created_at: string
          id: string
          papel: string
          user_id: string
          vaga_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          papel: string
          user_id: string
          vaga_id: string
        }
        Update: {
          created_at?: string
          id?: string
          papel?: string
          user_id?: string
          vaga_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "vaga_access_vaga_id_fkey"
            columns: ["vaga_id"]
            isOneToOne: false
            referencedRelation: "vagas"
            referencedColumns: ["id"]
          },
        ]
      }
      vaga_historico: {
        Row: {
          created_at: string
          descricao: string
          id: string
          payload: Json
          tipo: string
          user_id: string | null
          user_nome: string
          vaga_id: string
        }
        Insert: {
          created_at?: string
          descricao?: string
          id?: string
          payload?: Json
          tipo: string
          user_id?: string | null
          user_nome?: string
          vaga_id: string
        }
        Update: {
          created_at?: string
          descricao?: string
          id?: string
          payload?: Json
          tipo?: string
          user_id?: string | null
          user_nome?: string
          vaga_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "vaga_historico_vaga_id_fkey"
            columns: ["vaga_id"]
            isOneToOne: false
            referencedRelation: "vagas"
            referencedColumns: ["id"]
          },
        ]
      }
      vagas: {
        Row: {
          area: string
          candidatos: Json
          cfg: Json
          created_at: string
          data_abertura: string | null
          data_envio_shortlist: string | null
          data_fechamento: string | null
          data_prevista_shortlist: string | null
          favorita: boolean
          id: string
          motivo_fechamento: string | null
          nome: string
          ordem: number
          overrides: Json
          pinned: boolean
          responsavel_user_id: string | null
          senioridade: string
          status_vaga: string
          updated_at: string
          visibilidade: string
        }
        Insert: {
          area?: string
          candidatos?: Json
          cfg?: Json
          created_at?: string
          data_abertura?: string | null
          data_envio_shortlist?: string | null
          data_fechamento?: string | null
          data_prevista_shortlist?: string | null
          favorita?: boolean
          id: string
          motivo_fechamento?: string | null
          nome: string
          ordem?: number
          overrides?: Json
          pinned?: boolean
          responsavel_user_id?: string | null
          senioridade?: string
          status_vaga?: string
          updated_at?: string
          visibilidade?: string
        }
        Update: {
          area?: string
          candidatos?: Json
          cfg?: Json
          created_at?: string
          data_abertura?: string | null
          data_envio_shortlist?: string | null
          data_fechamento?: string | null
          data_prevista_shortlist?: string | null
          favorita?: boolean
          id?: string
          motivo_fechamento?: string | null
          nome?: string
          ordem?: number
          overrides?: Json
          pinned?: boolean
          responsavel_user_id?: string | null
          senioridade?: string
          status_vaga?: string
          updated_at?: string
          visibilidade?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_set_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _target: string
        }
        Returns: boolean
      }
      admin_set_status: {
        Args: { _status: string; _target: string }
        Returns: boolean
      }
      admin_upsert_profile: {
        Args: {
          _cargo: string
          _email: string
          _nome: string
          _responsavel_rh: string
          _role?: Database["public"]["Enums"]["app_role"]
          _status: string
          _target: string
        }
        Returns: boolean
      }
      claim_admin: { Args: never; Returns: boolean }
      claim_editor: { Args: never; Returns: boolean }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "editor" | "admin" | "viewer" | "recrutador"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["editor", "admin", "viewer", "recrutador"],
    },
  },
} as const
