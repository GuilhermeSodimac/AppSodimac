
REVOKE EXECUTE ON FUNCTION public.claim_admin() FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.claim_editor() FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.admin_set_role(uuid, public.app_role) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.admin_set_status(uuid, text) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.admin_upsert_profile(uuid, text, text, text, text, text) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM anon, public;

GRANT EXECUTE ON FUNCTION public.claim_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION public.claim_editor() TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_set_role(uuid, public.app_role) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_set_status(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_upsert_profile(uuid, text, text, text, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated;
