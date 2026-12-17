-- Datos de demostración: una empresa por sector con 30 llamadas de los últimos 45 días.
-- Las empresas demo llevan ids fijos que empiezan por 00000000-0000-0000-0000-00000000000.
-- Antes del primer cliente real: borrar con
--   delete from public.empresas where id::text like '00000000-0000-0000-0000-00000000000%';

insert into public.empresas (id, nombre, sector, plan, minutos_incluidos, horario, voice_agent_id)
values
  ('00000000-0000-0000-0000-000000000001', 'Demo Inmobiliaria Palma', 'inmobiliaria', 'growth', 600,
   '{"lun-vie": [["09:30","14:00"],["16:30","19:30"]], "sab": [["10:00","13:00"]]}', 'demo-agent-inmo'),
  ('00000000-0000-0000-0000-000000000002', 'Demo Fisio Llevant', 'fisio', 'starter', 300,
   '{"lun-vie": [["08:00","14:00"],["16:00","20:00"]]}', 'demo-agent-fisio'),
  ('00000000-0000-0000-0000-000000000003', 'Demo Taller Son Castelló', 'taller', 'starter', 300,
   '{"lun-vie": [["08:00","13:30"],["15:00","18:30"]]}', 'demo-agent-taller')
on conflict (id) do nothing;

do $$
declare
  emp record;
  i int;
  r double precision;
  v_inicio timestamptz;
  v_resultado public.resultado_llamada;
  v_dur int;
  v_llamada uuid;
  v_lead uuid;
  v_nombre text;
  v_tel text;
  v_motivo text;
  v_datos jsonb;
  v_resumen text;
  nombres text[] := array['Marta Ferrer','Joan Pons','Laura Gómez','Pere Vidal','Ana Ruiz','Miquel Coll',
                          'Sofía Martín','Toni Bauzà','Elena Ramis','David Serra','Carmen López','Xisco Mas'];
begin
  perform setseed(0.42);
  for emp in select id, sector from public.empresas where id::text like '00000000-0000-0000-0000-00000000000%' loop
    if exists (select 1 from public.llamadas where empresa_id = emp.id) then
      continue;
    end if;
    for i in 1..30 loop
      r := random();
      v_resultado := case when r < 0.30 then 'cita' when r < 0.55 then 'lead' when r < 0.80 then 'info'
                          when r < 0.90 then 'transferida' else 'colgada' end;
      -- Mayoría fuera de horario: tarde-noche o fin de semana.
      v_inicio := date_trunc('day', now() - make_interval(days => (random() * 44)::int))
                  + make_interval(hours => (array[7,13,14,15,20,21,22])[1 + floor(random() * 7)::int],
                                  mins => floor(random() * 60)::int);
      v_dur := case when v_resultado = 'colgada' then 8 + floor(random() * 20)::int
                    else 45 + floor(random() * 240)::int end;
      v_nombre := nombres[1 + floor(random() * array_length(nombres, 1))::int];
      v_tel := '+34 6' || lpad(floor(random() * 100000000)::text, 8, '0');

      case emp.sector
        when 'inmobiliaria' then
          v_motivo := (array['Quiere valorar su piso en Son Armadams','Interesado en el ático de Santa Catalina',
                             'Busca alquiler de larga duración en Palma','Quiere vender un chalet en Marratxí'])[1 + floor(random() * 4)::int];
          v_datos := jsonb_build_object('tipo', (array['propietario','comprador','inquilino'])[1 + floor(random() * 3)::int]);
        when 'fisio' then
          v_motivo := (array['Primera visita, molestias de espalda','Revisión tras sesión anterior',
                             'Pide cita para readaptación deportiva','Consulta de precios de bono de 5 sesiones'])[1 + floor(random() * 4)::int];
          v_datos := jsonb_build_object('primera_visita', random() < 0.5);
        else
          v_motivo := (array['Revisión de frenos','Cambio de aceite y filtros','Ruido en la suspensión',
                             'Pre-ITV'])[1 + floor(random() * 4)::int];
          v_datos := jsonb_build_object('matricula', lpad(floor(random() * 10000)::text, 4, '0') || ' ' ||
                                        (array['KLM','JHX','MBC','LDP'])[1 + floor(random() * 4)::int]);
      end case;

      v_resumen := case v_resultado
        when 'cita' then v_nombre || ' reserva cita. ' || v_motivo || '.'
        when 'lead' then v_nombre || ' deja sus datos para que le llamen. ' || v_motivo || '.'
        when 'info' then 'Pregunta por horario y ubicación. No deja datos.'
        when 'transferida' then 'Pide hablar con una persona; se transfiere la llamada.'
        else 'Cuelga antes de indicar el motivo.' end;

      insert into public.llamadas (empresa_id, proveedor, proveedor_call_id, inicio, duracion_s, duracion_facturable_s,
                                   telefono_llamante, motivo_desvio, fuera_de_horario, resultado, resumen, transcripcion, idioma)
      values (emp.id, 'demo', 'demo-' || emp.id || '-' || i, v_inicio, v_dur, v_dur, v_tel,
              (case when extract(hour from v_inicio at time zone 'Europe/Madrid') between 9 and 19 then 'sin_contestar' else 'fuera_horario' end)::public.motivo_desvio,
              not (extract(hour from v_inicio at time zone 'Europe/Madrid') between 9 and 19),
              v_resultado, v_resumen,
              case when v_resultado in ('cita','lead','info') then
                'Asistente: Hola, soy el asistente virtual. Esta llamada se transcribe. ¿En qué puedo ayudarle?' || E'\n' ||
                'Cliente: ' || v_motivo || '.' || E'\n' ||
                'Asistente: Perfecto, tomo nota.' end,
              case when random() < 0.8 then 'es' else 'en' end)
      returning id into v_llamada;

      if v_resultado in ('cita', 'lead') then
        insert into public.leads (empresa_id, llamada_id, nombre, telefono, motivo, datos, creado_en)
        values (emp.id, v_llamada, v_nombre, v_tel, v_motivo, v_datos, v_inicio)
        returning id into v_lead;
      end if;

      if v_resultado = 'cita' then
        insert into public.citas (empresa_id, llamada_id, lead_id, cita_externa_id, titulo, inicio, fin, estado)
        select emp.id, v_llamada, v_lead, 'demo-' || v_llamada, v_motivo, t, t + interval '45 minutes',
               case when t < now() then 'completada'::public.estado_cita else 'confirmada'::public.estado_cita end
        from (select date_trunc('day', v_inicio) + make_interval(days => 1 + floor(random() * 10)::int,
                     hours => (array[9,10,11,12,17,18])[1 + floor(random() * 6)::int]) as t) s;
      end if;
    end loop;
  end loop;
end $$;

-- Citas futuras para que el calendario de la demo tenga contenido: 8 por empresa
-- en las próximas tres semanas, cada una con su llamada de los últimos días.
do $$
declare
  emp record;
  i int;
  v_llamada uuid;
  v_lead uuid;
  v_inicio timestamptz;
  v_cita timestamptz;
  v_motivo text;
  v_nombre text;
  v_tel text;
begin
  perform setseed(0.7);
  for emp in select id, sector from public.empresas where id::text like '00000000-0000-0000-0000-00000000000%' loop
    if exists (select 1 from public.llamadas where empresa_id = emp.id and proveedor_call_id like 'demo-futuro-%') then
      continue;
    end if;
    for i in 1..8 loop
      v_inicio := date_trunc('hour', now()) - make_interval(days => floor(random() * 5)::int, hours => 1 + floor(random() * 10)::int);
      v_cita := date_trunc('day', now()) + make_interval(days => 1 + floor(random() * 20)::int,
                hours => (array[8,9,10,11,15,16,17])[1 + floor(random() * 7)::int], mins => (array[0,30])[1 + floor(random() * 2)::int]);
      v_nombre := (array['Marta Ferrer','Joan Pons','Laura Gómez','Pere Vidal','Ana Ruiz','Miquel Coll','Sofía Martín','Toni Bauzà'])[i];
      v_tel := '+34 6' || lpad(floor(random() * 100000000)::text, 8, '0');
      v_motivo := case emp.sector
        when 'inmobiliaria' then (array['Visita al piso de Santa Catalina','Valoración de vivienda en Son Armadams','Visita al ático de Portixol'])[1 + floor(random() * 3)::int]
        when 'fisio' then (array['Primera visita, dolor lumbar','Sesión de readaptación','Revisión de hombro'])[1 + floor(random() * 3)::int]
        else (array['Revisión de frenos','Cambio de aceite','Pre-ITV'])[1 + floor(random() * 3)::int] end;

      insert into public.llamadas (empresa_id, proveedor, proveedor_call_id, inicio, duracion_s, duracion_facturable_s,
                                   telefono_llamante, motivo_desvio, fuera_de_horario, resultado, resumen, transcripcion, idioma)
      values (emp.id, 'demo', 'demo-futuro-' || emp.id || '-' || i, v_inicio, 90 + floor(random() * 150)::int, 90 + floor(random() * 150)::int,
              v_tel, 'fuera_horario', true, 'cita', v_nombre || ' reserva cita. ' || v_motivo || '.',
              'Asistente: Hola, soy el asistente virtual. Esta llamada se transcribe. ¿En qué puedo ayudarle?' || E'\n' ||
              'Cliente: ' || v_motivo || '.' || E'\n' || 'Asistente: Tengo hueco, se la reservo.', 'es')
      returning id into v_llamada;

      insert into public.leads (empresa_id, llamada_id, nombre, telefono, motivo, creado_en)
      values (emp.id, v_llamada, v_nombre, v_tel, v_motivo, v_inicio)
      returning id into v_lead;

      insert into public.citas (empresa_id, llamada_id, lead_id, cita_externa_id, titulo, inicio, fin, estado)
      values (emp.id, v_llamada, v_lead, 'demo-' || v_llamada, v_motivo, v_cita, v_cita + interval '45 minutes', 'confirmada');
    end loop;
  end loop;
end $$;
