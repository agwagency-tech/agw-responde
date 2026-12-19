-- V2: las citas que reserva el agente se crean DURANTE la llamada, antes de
-- que exista la fila en llamadas. Se guarda el id de la conversación del
-- proveedor y el webhook post-llamada las enlaza con su llamada y su lead.
alter table public.citas add column proveedor_call_id text;

create index citas_proveedor_call_idx on public.citas (empresa_id, proveedor_call_id)
  where proveedor_call_id is not null;

comment on column public.citas.proveedor_call_id is
  'Id de la conversación de voz que creó la cita (null si no vino del agente).';
