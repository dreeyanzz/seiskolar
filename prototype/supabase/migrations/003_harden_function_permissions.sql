-- Hardens function search_path and revokes anonymous EXECUTE privileges
-- on SECURITY DEFINER helper functions and account provisioning RPC.

ALTER FUNCTION public.prevent_audit_mutation() SET search_path = public;

REVOKE EXECUTE ON FUNCTION public.my_role() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.my_school_id() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.my_region_code() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.my_email() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.provision_user_account(text, text, text, text, text, text) FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.my_role() TO authenticated;
GRANT EXECUTE ON FUNCTION public.my_school_id() TO authenticated;
GRANT EXECUTE ON FUNCTION public.my_region_code() TO authenticated;
GRANT EXECUTE ON FUNCTION public.my_email() TO authenticated;
GRANT EXECUTE ON FUNCTION public.provision_user_account(text, text, text, text, text, text) TO authenticated;
