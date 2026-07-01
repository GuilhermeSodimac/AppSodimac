-- Garantir que administradores possam visualizar os papéis reais de todos os usuários
DROP POLICY IF EXISTS "admins read all roles" ON public.user_roles;
CREATE POLICY "admins read all roles"
ON public.user_roles
FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'admin'::public.app_role));

-- Recriar a função administrativa de atualização de perfil/papel de forma atômica
DROP FUNCTION IF EXISTS public.admin_upsert_profile(uuid, text, text, text, text, text);
DROP FUNCTION IF EXISTS public.admin_upsert_profile(uuid, text, text, text, text, text, public.app_role);

CREATE OR REPLACE FUNCTION public.admin_upsert_profile(
  _target uuid,
  _email text,
  _nome text,
  _cargo text,
  _responsavel_rh text,
  _status text,
  _role public.app_role DEFAULT NULL::public.app_role
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(), 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'forbidden';
  END IF;

  IF _status NOT IN ('ativo','inativo') THEN
    RAISE EXCEPTION 'invalid status';
  END IF;

  INSERT INTO public.profiles (user_id, email, nome, cargo, responsavel_rh, status)
  VALUES (
    _target,
    COALESCE(_email, ''),
    COALESCE(_nome, ''),
    COALESCE(_cargo, ''),
    COALESCE(_responsavel_rh, ''),
    COALESCE(_status, 'ativo')
  )
  ON CONFLICT (user_id) DO UPDATE
    SET email = EXCLUDED.email,
        nome = EXCLUDED.nome,
        cargo = EXCLUDED.cargo,
        responsavel_rh = EXCLUDED.responsavel_rh,
        status = EXCLUDED.status,
        updated_at = now();

  IF _role IS NOT NULL THEN
    DELETE FROM public.user_roles WHERE user_id = _target;
    INSERT INTO public.user_roles (user_id, role)
    VALUES (_target, _role)
    ON CONFLICT (user_id, role) DO NOTHING;
  END IF;

  RETURN true;
END;
$$;

GRANT EXECUTE ON FUNCTION public.admin_upsert_profile(uuid, text, text, text, text, text, public.app_role) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_upsert_profile(uuid, text, text, text, text, text, public.app_role) TO service_role;