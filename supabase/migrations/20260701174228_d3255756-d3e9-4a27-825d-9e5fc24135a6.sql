
-- 1) Novo valor no enum de papéis (não pode ser usado na mesma transação)
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'recrutador';

-- 2) Coluna de vínculo direto com o usuário responsável
ALTER TABLE public.vagas
  ADD COLUMN IF NOT EXISTS responsavel_user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS vagas_responsavel_user_id_idx
  ON public.vagas (responsavel_user_id);

-- 3) Backfill: tentar casar cfg->>'responsavel' com profiles.nome (case-insensitive)
UPDATE public.vagas v
SET responsavel_user_id = p.user_id
FROM public.profiles p
WHERE v.responsavel_user_id IS NULL
  AND p.status = 'ativo'
  AND (
    lower(btrim(coalesce(v.cfg->>'responsavel',''))) = lower(btrim(p.nome))
    OR lower(btrim(coalesce(v.cfg->>'responsavel',''))) = lower(btrim(p.email))
    OR lower(btrim(coalesce(v.cfg->>'responsavel',''))) = lower(btrim(p.responsavel_rh))
  );

-- 4) Corrige admin_upsert_profile para receber o perfil de acesso e gravar em user_roles atomicamente
CREATE OR REPLACE FUNCTION public.admin_upsert_profile(
  _target uuid,
  _email text,
  _nome text,
  _cargo text,
  _responsavel_rh text,
  _status text,
  _role public.app_role DEFAULT NULL
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'forbidden';
  END IF;

  INSERT INTO public.profiles (user_id, email, nome, cargo, responsavel_rh, status)
  VALUES (_target, COALESCE(_email,''), COALESCE(_nome,''), COALESCE(_cargo,''), COALESCE(_responsavel_rh,''), COALESCE(_status,'ativo'))
  ON CONFLICT (user_id) DO UPDATE
    SET email = EXCLUDED.email,
        nome = EXCLUDED.nome,
        cargo = EXCLUDED.cargo,
        responsavel_rh = EXCLUDED.responsavel_rh,
        status = EXCLUDED.status;

  IF _role IS NOT NULL THEN
    DELETE FROM public.user_roles WHERE user_id = _target;
    INSERT INTO public.user_roles (user_id, role) VALUES (_target, _role) ON CONFLICT DO NOTHING;
  END IF;

  RETURN true;
END;
$function$;

-- 5) admin_set_role não empilha mais o papel 'editor' junto com 'admin'
CREATE OR REPLACE FUNCTION public.admin_set_role(_target uuid, _role public.app_role)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'forbidden';
  END IF;
  DELETE FROM public.user_roles WHERE user_id = _target;
  INSERT INTO public.user_roles (user_id, role) VALUES (_target, _role) ON CONFLICT DO NOTHING;
  RETURN true;
END;
$function$;
