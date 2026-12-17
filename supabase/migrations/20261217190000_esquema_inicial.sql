-- AGW Responde: esquema inicial (F1)
-- Multiempresa con RLS. Portal v0 de solo lectura: los usuarios autenticados
-- solo leen; las escrituras las hace el servidor con service_role.

create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

-- Tipos -------------------------------------------------------------------
create type public.sector as enum ('inmobiliaria', 'fisio', 'taller');
create type public.rol_empresa as enum ('owner', 'staff');
create type public.plan_agw as enum ('starter', 'growth', 'business');
create type public.resultado_llamada as enum ('lead', 'cita', 'info', 'transferida', 'colgada');
create type public.motivo_desvio as enum ('fuera_horario', 'sin_contestar', 'desconocido');
create type public.estado_cita as enum ('confirmada', 'reprogramada', 'cancelada', 'completada');

-- Empresas ----------------------------------------------------------------
create table public.empresas (
  id uuid primary key default gen_random_uuid(),
  nombre text not null check (length(trim(nombre)) > 0),
  sector public.sector not null,
  zona_horaria text not null default 'Europe/Madrid',
  horario jsonb not null default '{}'::jsonb,
  calcom_event_type_id bigint,
  voice_agent_id text unique,
  telefono_desvio text,
  plan public.plan_agw not null default 'starter',
  minutos_incluidos integer not null default 300 check (minutos_incluidos >= 0),
  precio_exceso_eur numeric(6, 2) not null default 0.25 check (precio_exceso_eur >= 0),
  ciclo_inicio date not null default current_date,
  transcripcion_activa boolean not null default true,
  creado_en timestamptz not null default now()
);

-- Usuarios ----------------------------------------------------------------
create table public.usuarios_empresa (
  user_id uuid not null references auth.users (id) on delete cascade,
  empresa_id uuid not null references public.empresas (id) on delete cascade,
  rol public.rol_empresa not null default 'owner',
  creado_en timestamptz not null default now(),
  primary key (user_id, empresa_id)
);
create index usuarios_empresa_empresa_idx on public.usuarios_empresa (empresa_id);

-- Personal de AGW: ve todas las empresas.
create table public.agw_admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  creado_en timestamptz not null default now()
);

-- Llamadas ----------------------------------------------------------------
create table public.llamadas (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas (id) on delete cascade,
  proveedor text not null default 'elevenlabs',
  proveedor_call_id text not null,
  inicio timestamptz not null,
  duracion_s integer not null default 0 check (duracion_s >= 0),
  duracion_facturable_s integer not null default 0 check (duracion_facturable_s >= 0),
  telefono_llamante text,
  motivo_desvio public.motivo_desvio not null default 'desconocido',
  fuera_de_horario boolean not null default false,
  resultado public.resultado_llamada not null,
  -- Recuperada: llamada desviada que terminó en lead o cita.
  recuperada boolean generated always as (resultado in ('lead', 'cita')) stored,
  resumen text,
  transcripcion text,
  idioma text,
  creado_en timestamptz not null default now(),
  unique (proveedor, proveedor_call_id),
  unique (empresa_id, id)
);
create index llamadas_empresa_inicio_idx on public.llamadas (empresa_id, inicio desc);

-- Leads -------------------------------------------------------------------
create table public.leads (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas (id) on delete cascade,
  llamada_id uuid,
  nombre text,
  telefono text,
  motivo text,
  -- Campos propios del sector, validados con zod en el servidor. Sin datos de salud.
  datos jsonb not null default '{}'::jsonb,
  creado_en timestamptz not null default now(),
  unique (empresa_id, id),
  foreign key (empresa_id, llamada_id) references public.llamadas (empresa_id, id) on delete set null (llamada_id)
);
create index leads_empresa_creado_idx on public.leads (empresa_id, creado_en desc);
create index leads_llamada_idx on public.leads (empresa_id, llamada_id);

-- Citas -------------------------------------------------------------------
create table public.citas (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas (id) on delete cascade,
  llamada_id uuid,
  lead_id uuid,
  cita_externa_id text not null unique, -- uid de la reserva en Cal.com
  titulo text,
  inicio timestamptz not null,
  fin timestamptz not null,
  estado public.estado_cita not null default 'confirmada',
  creado_en timestamptz not null default now(),
  check (fin > inicio),
  foreign key (empresa_id, llamada_id) references public.llamadas (empresa_id, id) on delete set null (llamada_id),
  foreign key (empresa_id, lead_id) references public.leads (empresa_id, id) on delete set null (lead_id)
);
create index citas_empresa_inicio_idx on public.citas (empresa_id, inicio);
create index citas_llamada_idx on public.citas (empresa_id, llamada_id);
create index citas_lead_idx on public.citas (empresa_id, lead_id);

-- Eventos de webhook (idempotencia) ---------------------------------------
create table public.eventos_webhook (
  id uuid primary key default gen_random_uuid(),
  proveedor text not null,
  evento_id text not null,
  empresa_id uuid references public.empresas (id) on delete set null,
  payload jsonb not null,
  recibido_en timestamptz not null default now(),
  procesado_en timestamptz,
  error text,
  unique (proveedor, evento_id)
);
create index eventos_webhook_empresa_idx on public.eventos_webhook (empresa_id, recibido_en desc);

-- Funciones auxiliares para RLS -------------------------------------------
create or replace function private.es_admin()
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (select 1 from public.agw_admins where user_id = (select auth.uid()));
$$;

create or replace function private.empresas_del_usuario()
returns setof uuid
language sql stable security definer
set search_path = ''
as $$
  select empresa_id from public.usuarios_empresa where user_id = (select auth.uid());
$$;

revoke execute on function private.es_admin() from public, anon;
revoke execute on function private.empresas_del_usuario() from public, anon;
grant execute on function private.es_admin() to authenticated;
grant execute on function private.empresas_del_usuario() to authenticated;

-- RLS: solo lectura para usuarios autenticados -----------------------------
alter table public.empresas enable row level security;
alter table public.usuarios_empresa enable row level security;
alter table public.agw_admins enable row level security;
alter table public.llamadas enable row level security;
alter table public.leads enable row level security;
alter table public.citas enable row level security;
alter table public.eventos_webhook enable row level security;

revoke all on all tables in schema public from anon;
revoke insert, update, delete, truncate on all tables in schema public from authenticated;

create policy empresas_lectura on public.empresas for select to authenticated
  using (id in (select private.empresas_del_usuario()) or (select private.es_admin()));

create policy usuarios_empresa_lectura on public.usuarios_empresa for select to authenticated
  using (user_id = (select auth.uid()) or (select private.es_admin()));

create policy agw_admins_lectura on public.agw_admins for select to authenticated
  using (user_id = (select auth.uid()));

create policy llamadas_lectura on public.llamadas for select to authenticated
  using (empresa_id in (select private.empresas_del_usuario()) or (select private.es_admin()));

create policy leads_lectura on public.leads for select to authenticated
  using (empresa_id in (select private.empresas_del_usuario()) or (select private.es_admin()));

create policy citas_lectura on public.citas for select to authenticated
  using (empresa_id in (select private.empresas_del_usuario()) or (select private.es_admin()));

create policy eventos_webhook_lectura on public.eventos_webhook for select to authenticated
  using ((select private.es_admin()));

-- Consumo mensual (mes natural en la zona horaria de la empresa) -----------
create view public.consumo_mensual
with (security_invoker = true)
as
select
  e.id as empresa_id,
  date_trunc('month', l.inicio at time zone e.zona_horaria)::date as mes,
  count(*)::int as llamadas,
  count(*) filter (where l.recuperada)::int as recuperadas,
  count(*) filter (where l.resultado = 'cita')::int as citas,
  count(*) filter (where l.resultado = 'lead')::int as leads,
  ceil(sum(l.duracion_facturable_s) / 60.0)::int as minutos_usados,
  e.minutos_incluidos,
  greatest(ceil(sum(l.duracion_facturable_s) / 60.0)::int - e.minutos_incluidos, 0) as minutos_exceso,
  round(greatest(ceil(sum(l.duracion_facturable_s) / 60.0) - e.minutos_incluidos, 0) * e.precio_exceso_eur, 2) as importe_exceso_eur
from public.empresas e
join public.llamadas l on l.empresa_id = e.id
group by e.id, mes, e.minutos_incluidos, e.precio_exceso_eur;

revoke all on public.consumo_mensual from anon;
grant select on public.consumo_mensual to authenticated;
