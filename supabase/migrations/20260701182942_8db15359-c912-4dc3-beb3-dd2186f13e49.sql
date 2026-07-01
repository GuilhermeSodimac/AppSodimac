REVOKE EXECUTE ON FUNCTION public.claim_admin() FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.claim_admin() FROM anon;
REVOKE EXECUTE ON FUNCTION public.claim_admin() FROM authenticated;
GRANT EXECUTE ON FUNCTION public.claim_admin() TO service_role;