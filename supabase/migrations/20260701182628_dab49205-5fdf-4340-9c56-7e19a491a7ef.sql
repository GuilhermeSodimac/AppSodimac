REVOKE EXECUTE ON FUNCTION public.admin_upsert_profile(uuid, text, text, text, text, text, public.app_role) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.admin_upsert_profile(uuid, text, text, text, text, text, public.app_role) FROM anon;
GRANT EXECUTE ON FUNCTION public.admin_upsert_profile(uuid, text, text, text, text, text, public.app_role) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_upsert_profile(uuid, text, text, text, text, text, public.app_role) TO service_role;

REVOKE EXECUTE ON FUNCTION public.admin_set_role(uuid, public.app_role) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.admin_set_role(uuid, public.app_role) FROM anon;
GRANT EXECUTE ON FUNCTION public.admin_set_role(uuid, public.app_role) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_set_role(uuid, public.app_role) TO service_role;

REVOKE EXECUTE ON FUNCTION public.admin_set_status(uuid, text) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.admin_set_status(uuid, text) FROM anon;
GRANT EXECUTE ON FUNCTION public.admin_set_status(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_set_status(uuid, text) TO service_role;