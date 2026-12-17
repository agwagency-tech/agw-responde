-- Permisos explícitos. Los proyectos nuevos de Supabase no conceden permisos
-- por defecto sobre tablas nuevas, así que se declaran aquí.
-- authenticated: solo lectura (filtrada por RLS). service_role: servidor.
grant select on all tables in schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to service_role;
grant usage on all sequences in schema public to service_role;
grant execute on function private.es_admin() to service_role;
grant execute on function private.empresas_del_usuario() to service_role;
