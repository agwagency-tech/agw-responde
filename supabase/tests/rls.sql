-- Test de RLS. Se ejecuta dentro de una transacción que se deshace al final:
-- no deja usuarios ni filas. Falla con una excepción si un usuario ve otra empresa.
-- Uso: pegar en el SQL editor de Supabase o ejecutar con psql.
begin;

insert into auth.users (id, email, aud, role)
values ('11111111-1111-1111-1111-111111111111', 'test-inmo@agw.invalid', 'authenticated', 'authenticated'),
       ('22222222-2222-2222-2222-222222222222', 'test-admin@agw.invalid', 'authenticated', 'authenticated'),
       ('33333333-3333-3333-3333-333333333333', 'test-sin-empresa@agw.invalid', 'authenticated', 'authenticated');
insert into public.usuarios_empresa (user_id, empresa_id)
values ('11111111-1111-1111-1111-111111111111', '00000000-0000-0000-0000-000000000001');
insert into public.agw_admins (user_id) values ('22222222-2222-2222-2222-222222222222');
insert into public.integraciones_calcom (empresa_id, secreto_id, estado)
values ('00000000-0000-0000-0000-000000000002', gen_random_uuid(), 'ok');
insert into public.avisos_consumo (empresa_id, mes, umbral, minutos_usados)
values ('00000000-0000-0000-0000-000000000002', '2026-12-01', 80, 240);

-- Usuario de la inmobiliaria: solo su empresa.
set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}';
do $$
begin
  if (select count(*) from public.empresas) <> 1 then raise exception 'RLS empresas: ve más de una empresa'; end if;
  if exists (select 1 from public.llamadas where empresa_id <> '00000000-0000-0000-0000-000000000001') then
    raise exception 'RLS llamadas: ve llamadas de otra empresa'; end if;
  if exists (select 1 from public.leads where empresa_id <> '00000000-0000-0000-0000-000000000001') then
    raise exception 'RLS leads: ve leads de otra empresa'; end if;
  if exists (select 1 from public.citas where empresa_id <> '00000000-0000-0000-0000-000000000001') then
    raise exception 'RLS citas: ve citas de otra empresa'; end if;
  if exists (select 1 from public.consumo_mensual where empresa_id <> '00000000-0000-0000-0000-000000000001') then
    raise exception 'RLS consumo_mensual: ve consumo de otra empresa'; end if;
  if exists (select 1 from public.avisos_consumo where empresa_id <> '00000000-0000-0000-0000-000000000001') then
    raise exception 'RLS avisos_consumo: ve avisos de otra empresa'; end if;
  if (select count(*) from public.llamadas) = 0 then raise exception 'RLS llamadas: no ve las suyas'; end if;
  if exists (select 1 from public.eventos_webhook) then raise exception 'RLS eventos_webhook: visible sin ser admin'; end if;
  if exists (select 1 from public.integraciones_calcom) then raise exception 'RLS integraciones_calcom: visible sin ser admin'; end if;
end $$;

-- La API key de Cal.com no se puede leer desde una sesión de usuario.
do $$
begin
  begin
    perform public.calcom_leer_clave('00000000-0000-0000-0000-000000000001');
    raise exception 'Vault: un usuario pudo leer la API key de Cal.com';
  exception when insufficient_privilege then null;
  end;
end $$;

-- Escritura bloqueada para usuarios autenticados (portal v0 de solo lectura).
do $$
begin
  begin
    update public.empresas set nombre = 'x' where id = '00000000-0000-0000-0000-000000000001';
    raise exception 'RLS: un usuario pudo modificar empresas';
  exception when insufficient_privilege then null;
  end;
end $$;

-- Usuario sin empresa: no ve nada.
set local request.jwt.claims = '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated"}';
do $$
begin
  if exists (select 1 from public.empresas) or exists (select 1 from public.llamadas) then
    raise exception 'RLS: un usuario sin empresa ve datos'; end if;
end $$;

-- Admin de AGW: ve las tres empresas demo.
set local request.jwt.claims = '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}';
do $$
begin
  if not exists (select 1 from public.integraciones_calcom where empresa_id = '00000000-0000-0000-0000-000000000002') then
    raise exception 'RLS admin: no ve integraciones_calcom'; end if;
  if (select count(*) from public.empresas where id::text like '00000000-0000-0000-0000-00000000000%') <> 3 then
    raise exception 'RLS admin: no ve todas las empresas'; end if;
end $$;

-- Anónimo: nada.
set local role anon;
do $$
begin
  begin
    perform 1 from public.empresas;
    raise exception 'RLS anon: puede leer empresas';
  exception when insufficient_privilege then null;
  end;
end $$;

reset role;
rollback;
select 'RLS OK' as resultado;
