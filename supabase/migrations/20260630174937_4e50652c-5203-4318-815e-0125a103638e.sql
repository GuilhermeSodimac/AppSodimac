
-- Role enum + tabela
CREATE TYPE public.app_role AS ENUM ('editor');

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "users read own roles" ON public.user_roles
  FOR SELECT TO authenticated USING (user_id = auth.uid());

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;

-- claim_editor: se ainda não há editor, o primeiro usuário logado vira editor.
CREATE OR REPLACE FUNCTION public.claim_editor()
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE uid uuid := auth.uid();
BEGIN
  IF uid IS NULL THEN RETURN false; END IF;
  IF EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = uid AND role = 'editor') THEN
    RETURN true;
  END IF;
  IF EXISTS (SELECT 1 FROM public.user_roles WHERE role = 'editor') THEN
    RETURN false;
  END IF;
  INSERT INTO public.user_roles (user_id, role) VALUES (uid, 'editor');
  RETURN true;
END;
$$;
GRANT EXECUTE ON FUNCTION public.claim_editor() TO authenticated;

-- updated_at trigger
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END;
$$;

-- Vagas
CREATE TABLE public.vagas (
  id text PRIMARY KEY,
  nome text NOT NULL,
  area text NOT NULL DEFAULT '—',
  senioridade text NOT NULL DEFAULT '—',
  cfg jsonb NOT NULL DEFAULT '{}'::jsonb,
  candidatos jsonb NOT NULL DEFAULT '[]'::jsonb,
  overrides jsonb NOT NULL DEFAULT '{}'::jsonb,
  ordem int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.vagas TO authenticated;
GRANT ALL ON public.vagas TO service_role;
ALTER TABLE public.vagas ENABLE ROW LEVEL SECURITY;
CREATE POLICY "vagas read authenticated" ON public.vagas
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "vagas write editor" ON public.vagas
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'editor'))
  WITH CHECK (public.has_role(auth.uid(), 'editor'));
CREATE TRIGGER vagas_set_updated_at BEFORE UPDATE ON public.vagas
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Textos
CREATE TABLE public.textos (
  key text PRIMARY KEY,
  value text NOT NULL DEFAULT '',
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.textos TO authenticated;
GRANT ALL ON public.textos TO service_role;
ALTER TABLE public.textos ENABLE ROW LEVEL SECURITY;
CREATE POLICY "textos read authenticated" ON public.textos
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "textos write editor" ON public.textos
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'editor'))
  WITH CHECK (public.has_role(auth.uid(), 'editor'));
CREATE TRIGGER textos_set_updated_at BEFORE UPDATE ON public.textos
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.vagas;
ALTER PUBLICATION supabase_realtime ADD TABLE public.textos;
