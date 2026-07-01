
-- Substituir a policy de leitura de vagas para restringir recrutadores
DROP POLICY IF EXISTS "vagas read authenticated" ON public.vagas;
CREATE POLICY "vagas read by role"
  ON public.vagas FOR SELECT
  TO authenticated
  USING (
    public.has_role(auth.uid(), 'admin')
    OR public.has_role(auth.uid(), 'editor')
    OR public.has_role(auth.uid(), 'viewer')
    OR (
      public.has_role(auth.uid(), 'recrutador')
      AND responsavel_user_id = auth.uid()
    )
  );

-- Substituir a policy de escrita para permitir recrutador apenas nas suas
DROP POLICY IF EXISTS "vagas write editor" ON public.vagas;
CREATE POLICY "vagas write admin editor"
  ON public.vagas FOR ALL
  TO authenticated
  USING (
    public.has_role(auth.uid(), 'admin')
    OR public.has_role(auth.uid(), 'editor')
    OR (
      public.has_role(auth.uid(), 'recrutador')
      AND responsavel_user_id = auth.uid()
    )
  )
  WITH CHECK (
    public.has_role(auth.uid(), 'admin')
    OR public.has_role(auth.uid(), 'editor')
    OR (
      public.has_role(auth.uid(), 'recrutador')
      AND responsavel_user_id = auth.uid()
    )
  );
