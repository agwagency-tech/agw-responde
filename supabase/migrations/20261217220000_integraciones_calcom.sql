-- E1: conexión con Cal.com por empresa. La API key nunca se guarda en claro:
-- va a Supabase Vault y aquí solo queda el id del secreto.
create table public.integraciones_calcom (
  empresa_id uuid primary key references public.empresas (id) on delete cascade,
  secreto_id uuid not null,
  estado text not null check (estado in ('ok', 'error')),
  ultimo_error text,
  comprobado_en timestamptz not null default now()
);

alter table public.integraciones_calcom enable row level security;

-- Solo el personal de AGW ve el estado de la conexión. El cliente no.
create policy "admin lee integraciones_calcom" on public.integraciones_calcom
  for select to authenticated
  using ((select private.es_admin()));

revoke all on public.integraciones_calcom from anon, authenticated;
grant select on public.integraciones_calcom to authenticated;
grant select, insert, update, delete on public.integraciones_calcom to service_role;

-- Guardar o rotar la API key de una empresa. Solo el servidor (service_role).
create or replace function public.calcom_guardar_clave(p_empresa uuid, p_clave text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
begin
  if p_clave is null or length(trim(p_clave)) = 0 then
    raise exception 'clave vacía';
  end if;
  select secreto_id into v_id from public.integraciones_calcom where empresa_id = p_empresa;
  if v_id is null then
    v_id := vault.create_secret(p_clave, 'calcom_' || p_empresa::text, 'API key de Cal.com');
  else
    perform vault.update_secret(v_id, p_clave);
  end if;
  insert into public.integraciones_calcom (empresa_id, secreto_id, estado, ultimo_error, comprobado_en)
  values (p_empresa, v_id, 'ok', null, now())
  on conflict (empresa_id) do update
    set secreto_id = excluded.secreto_id, estado = 'ok', ultimo_error = null, comprobado_en = now();
end;
$$;

-- Leer la API key descifrada. Solo el servidor (service_role).
create or replace function public.calcom_leer_clave(p_empresa uuid)
returns text
language sql
security definer
set search_path = ''
as $$
  select d.decrypted_secret
  from public.integraciones_calcom i
  join vault.decrypted_secrets d on d.id = i.secreto_id
  where i.empresa_id = p_empresa;
$$;

revoke all on function public.calcom_guardar_clave(uuid, text) from public, anon, authenticated;
revoke all on function public.calcom_leer_clave(uuid) from public, anon, authenticated;
grant execute on function public.calcom_guardar_clave(uuid, text) to service_role;
grant execute on function public.calcom_leer_clave(uuid) to service_role;
