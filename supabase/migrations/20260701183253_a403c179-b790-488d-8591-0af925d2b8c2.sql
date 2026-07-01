REVOKE EXECUTE ON FUNCTION private.is_role(public.app_role) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION private.is_role(public.app_role) FROM anon;
GRANT EXECUTE ON FUNCTION private.is_role(public.app_role) TO authenticated;
GRANT EXECUTE ON FUNCTION private.is_role(public.app_role) TO service_role;