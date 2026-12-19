-- V4: avisos de consumo de minutos. Una fila por empresa, mes y umbral (80 o 100 %):
-- la clave primaria garantiza que cada aviso se envía una sola vez al mes.
create table public.avisos_consumo (
  empresa_id uuid not null references public.empresas (id) on delete cascade,
  mes date not null, -- primer día del mes, en la zona de la empresa
  umbral smallint not null check (umbral in (80, 100)),
  minutos_usados int not null,
  enviado_en timestamptz not null default now(),
  primary key (empresa_id, mes, umbral)
);

alter table public.avisos_consumo enable row level security;

create policy avisos_consumo_lectura on public.avisos_consumo for select to authenticated
  using (empresa_id in (select private.empresas_del_usuario()) or (select private.es_admin()));

grant select on public.avisos_consumo to authenticated;
grant select, insert, update, delete on public.avisos_consumo to service_role;
