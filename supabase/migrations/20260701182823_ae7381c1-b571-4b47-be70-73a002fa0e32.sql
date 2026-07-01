REVOKE EXECUTE ON FUNCTION public.admin_upsert_profile(uuid, text, text, text, text, text, public.app_role) FROM authenticated;
GRANT EXECUTE ON FUNCTION public.admin_upsert_profile(uuid, text, text, text, text, text, public.app_role) TO service_role;

REVOKE EXECUTE ON FUNCTION public.admin_set_role(uuid, public.app_role) FROM authenticated;
GRANT EXECUTE ON FUNCTION public.admin_set_role(uuid, public.app_role) TO service_role;

REVOKE EXECUTE ON FUNCTION public.admin_set_status(uuid, text) FROM authenticated;
GRANT EXECUTE ON FUNCTION public.admin_set_status(uuid, text) TO service_role;

REVOKE EXECUTE ON FUNCTION public.claim_editor() FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.claim_editor() FROM anon;
REVOKE EXECUTE ON FUNCTION public.claim_editor() FROM authenticated;
GRANT EXECUTE ON FUNCTION public.claim_editor() TO service_role;