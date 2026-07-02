
CREATE OR REPLACE FUNCTION private.has_vaga_access(_vaga text, _user uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, private AS $$
  SELECT EXISTS (SELECT 1 FROM public.vaga_access WHERE vaga_id = _vaga AND user_id = _user)
$$;

CREATE OR REPLACE FUNCTION private.has_vaga_write_access(_vaga text, _user uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, private AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.vaga_access
    WHERE vaga_id = _vaga AND user_id = _user AND papel IN ('principal','secundario')
  )
$$;

CREATE OR REPLACE FUNCTION private.is_vaga_responsavel(_vaga text, _user uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, private AS $$
  SELECT EXISTS (SELECT 1 FROM public.vagas WHERE id = _vaga AND responsavel_user_id = _user)
$$;

DROP POLICY IF EXISTS "vagas read by role" ON public.vagas;
DROP POLICY IF EXISTS "vagas write admin editor" ON public.vagas;

CREATE POLICY "vagas read by role" ON public.vagas FOR SELECT USING (
  private.is_role('admin'::app_role)
  OR private.is_role('editor'::app_role)
  OR private.is_role('viewer'::app_role)
  OR (private.is_role('recrutador'::app_role) AND responsavel_user_id = auth.uid())
  OR (private.is_role('recrutador'::app_role) AND private.has_vaga_access(id, auth.uid()))
  OR visibilidade = 'todos'
);

CREATE POLICY "vagas write admin editor" ON public.vagas FOR ALL USING (
  private.is_role('admin'::app_role)
  OR private.is_role('editor'::app_role)
  OR (private.is_role('recrutador'::app_role) AND responsavel_user_id = auth.uid())
  OR (private.is_role('recrutador'::app_role) AND private.has_vaga_write_access(id, auth.uid()))
) WITH CHECK (
  private.is_role('admin'::app_role)
  OR private.is_role('editor'::app_role)
  OR (private.is_role('recrutador'::app_role) AND responsavel_user_id = auth.uid())
  OR (private.is_role('recrutador'::app_role) AND private.has_vaga_write_access(id, auth.uid()))
);

DROP POLICY IF EXISTS "vaga_access read" ON public.vaga_access;
DROP POLICY IF EXISTS "vaga_access write admin editor or principal" ON public.vaga_access;

CREATE POLICY "vaga_access read" ON public.vaga_access FOR SELECT USING (
  private.is_role('admin'::app_role)
  OR private.is_role('editor'::app_role)
  OR private.is_role('viewer'::app_role)
  OR user_id = auth.uid()
  OR private.is_vaga_responsavel(vaga_id, auth.uid())
);

CREATE POLICY "vaga_access write admin editor or principal" ON public.vaga_access FOR ALL USING (
  private.is_role('admin'::app_role)
  OR private.is_role('editor'::app_role)
  OR private.is_vaga_responsavel(vaga_id, auth.uid())
) WITH CHECK (
  private.is_role('admin'::app_role)
  OR private.is_role('editor'::app_role)
  OR private.is_vaga_responsavel(vaga_id, auth.uid())
);
