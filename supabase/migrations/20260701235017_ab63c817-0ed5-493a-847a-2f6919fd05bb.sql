-- Fase 1: Schema aditivo (sem ALTER PUBLICATION, vagas já está no realtime)

ALTER TABLE public.vagas
  ADD COLUMN IF NOT EXISTS status_vaga text NOT NULL DEFAULT 'Em prospecção',
  ADD COLUMN IF NOT EXISTS data_abertura date,
  ADD COLUMN IF NOT EXISTS data_prevista_shortlist date,
  ADD COLUMN IF NOT EXISTS data_envio_shortlist date,
  ADD COLUMN IF NOT EXISTS data_fechamento date,
  ADD COLUMN IF NOT EXISTS motivo_fechamento text,
  ADD COLUMN IF NOT EXISTS favorita boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS pinned boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS visibilidade text NOT NULL DEFAULT 'responsaveis';

CREATE TABLE IF NOT EXISTS public.vaga_access (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  vaga_id text NOT NULL REFERENCES public.vagas(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  papel text NOT NULL CHECK (papel IN ('principal','secundario','acesso')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (vaga_id, user_id, papel)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.vaga_access TO authenticated;
GRANT ALL ON public.vaga_access TO service_role;
ALTER TABLE public.vaga_access ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "vaga_access read" ON public.vaga_access;
CREATE POLICY "vaga_access read" ON public.vaga_access
  FOR SELECT TO authenticated
  USING (
    private.is_role('admin'::app_role)
    OR private.is_role('editor'::app_role)
    OR private.is_role('viewer'::app_role)
    OR user_id = auth.uid()
    OR EXISTS (SELECT 1 FROM public.vagas v WHERE v.id = vaga_access.vaga_id AND v.responsavel_user_id = auth.uid())
  );

DROP POLICY IF EXISTS "vaga_access write admin editor or principal" ON public.vaga_access;
CREATE POLICY "vaga_access write admin editor or principal" ON public.vaga_access
  FOR ALL TO authenticated
  USING (
    private.is_role('admin'::app_role) OR private.is_role('editor'::app_role)
    OR EXISTS (SELECT 1 FROM public.vagas v WHERE v.id = vaga_access.vaga_id AND v.responsavel_user_id = auth.uid())
  )
  WITH CHECK (
    private.is_role('admin'::app_role) OR private.is_role('editor'::app_role)
    OR EXISTS (SELECT 1 FROM public.vagas v WHERE v.id = vaga_access.vaga_id AND v.responsavel_user_id = auth.uid())
  );

CREATE INDEX IF NOT EXISTS vaga_access_user_idx ON public.vaga_access(user_id);
CREATE INDEX IF NOT EXISTS vaga_access_vaga_idx ON public.vaga_access(vaga_id);

DROP POLICY IF EXISTS "vagas read by role" ON public.vagas;
CREATE POLICY "vagas read by role" ON public.vagas
  FOR SELECT TO authenticated
  USING (
    private.is_role('admin'::app_role)
    OR private.is_role('editor'::app_role)
    OR private.is_role('viewer'::app_role)
    OR (private.is_role('recrutador'::app_role) AND responsavel_user_id = auth.uid())
    OR (private.is_role('recrutador'::app_role) AND EXISTS (SELECT 1 FROM public.vaga_access a WHERE a.vaga_id = vagas.id AND a.user_id = auth.uid()))
    OR visibilidade = 'todos'
  );

DROP POLICY IF EXISTS "vagas write admin editor" ON public.vagas;
CREATE POLICY "vagas write admin editor" ON public.vagas
  FOR ALL TO authenticated
  USING (
    private.is_role('admin'::app_role) OR private.is_role('editor'::app_role)
    OR (private.is_role('recrutador'::app_role) AND responsavel_user_id = auth.uid())
    OR (private.is_role('recrutador'::app_role) AND EXISTS (SELECT 1 FROM public.vaga_access a WHERE a.vaga_id = vagas.id AND a.user_id = auth.uid() AND a.papel IN ('principal','secundario')))
  )
  WITH CHECK (
    private.is_role('admin'::app_role) OR private.is_role('editor'::app_role)
    OR (private.is_role('recrutador'::app_role) AND responsavel_user_id = auth.uid())
    OR (private.is_role('recrutador'::app_role) AND EXISTS (SELECT 1 FROM public.vaga_access a WHERE a.vaga_id = vagas.id AND a.user_id = auth.uid() AND a.papel IN ('principal','secundario')))
  );

CREATE TABLE IF NOT EXISTS public.vaga_historico (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  vaga_id text NOT NULL REFERENCES public.vagas(id) ON DELETE CASCADE,
  user_id uuid,
  user_nome text NOT NULL DEFAULT '',
  tipo text NOT NULL,
  descricao text NOT NULL DEFAULT '',
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.vaga_historico TO authenticated;
GRANT ALL ON public.vaga_historico TO service_role;
ALTER TABLE public.vaga_historico ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "vaga_historico read same as vaga" ON public.vaga_historico;
CREATE POLICY "vaga_historico read same as vaga" ON public.vaga_historico
  FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.vagas v WHERE v.id = vaga_historico.vaga_id));

DROP POLICY IF EXISTS "vaga_historico insert authenticated" ON public.vaga_historico;
CREATE POLICY "vaga_historico insert authenticated" ON public.vaga_historico
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE INDEX IF NOT EXISTS vaga_historico_vaga_idx ON public.vaga_historico(vaga_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.auditoria (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid,
  user_nome text NOT NULL DEFAULT '',
  acao text NOT NULL,
  entidade text NOT NULL,
  entidade_id text,
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.auditoria TO authenticated;
GRANT ALL ON public.auditoria TO service_role;
ALTER TABLE public.auditoria ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "auditoria admin read" ON public.auditoria;
CREATE POLICY "auditoria admin read" ON public.auditoria
  FOR SELECT TO authenticated
  USING (private.is_role('admin'::app_role));

DROP POLICY IF EXISTS "auditoria insert authenticated" ON public.auditoria;
CREATE POLICY "auditoria insert authenticated" ON public.auditoria
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE INDEX IF NOT EXISTS auditoria_created_idx ON public.auditoria(created_at DESC);
CREATE INDEX IF NOT EXISTS auditoria_entidade_idx ON public.auditoria(entidade, entidade_id);

CREATE TABLE IF NOT EXISTS public.saved_filters (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  escopo text NOT NULL,
  nome text NOT NULL,
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.saved_filters TO authenticated;
GRANT ALL ON public.saved_filters TO service_role;
ALTER TABLE public.saved_filters ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "saved_filters owner" ON public.saved_filters;
CREATE POLICY "saved_filters owner" ON public.saved_filters
  FOR ALL TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE INDEX IF NOT EXISTS saved_filters_user_idx ON public.saved_filters(user_id, escopo);