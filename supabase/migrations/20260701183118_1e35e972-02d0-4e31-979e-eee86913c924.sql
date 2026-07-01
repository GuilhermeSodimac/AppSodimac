CREATE OR REPLACE FUNCTION public.is_role(_role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = auth.uid()
      AND role = _role
  )
$$;

REVOKE EXECUTE ON FUNCTION public.is_role(public.app_role) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.is_role(public.app_role) FROM anon;
REVOKE EXECUTE ON FUNCTION public.is_role(public.app_role) FROM authenticated;
GRANT EXECUTE ON FUNCTION public.is_role(public.app_role) TO service_role;

DROP POLICY IF EXISTS "profiles admin all" ON public.profiles;
DROP POLICY IF EXISTS "vagas read by role" ON public.vagas;
DROP POLICY IF EXISTS "vagas write admin editor" ON public.vagas;
DROP POLICY IF EXISTS "textos write editor" ON public.textos;
DROP POLICY IF EXISTS "admins read all roles" ON public.user_roles;

CREATE POLICY "profiles admin all"
ON public.profiles
FOR ALL
TO authenticated
USING (public.is_role('admin'::public.app_role))
WITH CHECK (public.is_role('admin'::public.app_role));

CREATE POLICY "vagas read by role"
ON public.vagas
FOR SELECT
TO authenticated
USING (
  public.is_role('admin'::public.app_role)
  OR public.is_role('editor'::public.app_role)
  OR public.is_role('viewer'::public.app_role)
  OR (public.is_role('recrutador'::public.app_role) AND responsavel_user_id = auth.uid())
);

CREATE POLICY "vagas write admin editor"
ON public.vagas
FOR ALL
TO authenticated
USING (
  public.is_role('admin'::public.app_role)
  OR public.is_role('editor'::public.app_role)
  OR (public.is_role('recrutador'::public.app_role) AND responsavel_user_id = auth.uid())
)
WITH CHECK (
  public.is_role('admin'::public.app_role)
  OR public.is_role('editor'::public.app_role)
  OR (public.is_role('recrutador'::public.app_role) AND responsavel_user_id = auth.uid())
);

CREATE POLICY "textos write editor"
ON public.textos
FOR ALL
TO authenticated
USING (public.is_role('admin'::public.app_role) OR public.is_role('editor'::public.app_role))
WITH CHECK (public.is_role('admin'::public.app_role) OR public.is_role('editor'::public.app_role));

CREATE POLICY "admins read all roles"
ON public.user_roles
FOR SELECT
TO authenticated
USING (public.is_role('admin'::public.app_role));

REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM anon;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM authenticated;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO service_role;