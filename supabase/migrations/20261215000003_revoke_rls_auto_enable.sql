-- La fonction d'événement créée par Supabase n'a pas à être appelable via l'API.
revoke execute on function public.rls_auto_enable() from anon, authenticated, public;
