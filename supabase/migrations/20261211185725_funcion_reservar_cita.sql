-- T-023 · reservar_cita (RN-007, RN-008, D-004, D-005).
-- Guarda una cita si el espacio pertenece a un horario vigente del médico
-- (no quitado en esa fecha) y está libre. Devuelve un jsonb:
--   {"cita": {...}}                    si se guardó;
--   {"error": "ESPACIO_NO_DISPONIBLE"} si el espacio no existe ese día;
--   {"error": "ESPACIO_TOMADO"}        si ya está reservado (índice de T-003);
--   {"error": "CODIGO_REPETIDO"}       si el código ya existe (T-004): el
--                                      servicio genera otro y reintenta.
-- Los datos del paciente, el plazo (RN-009) y la anticipación (RN-010,
-- RN-021) los valida antes el servicio reservarCita (T-026).

-- Bloqueo por médico y fecha, hasta el final de la transacción. Lo toman
-- reservar_cita y quitar_fecha: así una reserva y quitar esa fecha no se
-- cruzan (sin él, una reserva podría guardarse en una fecha recién quitada).
create function public.bloquear_medico_fecha(p_medico_id uuid, p_fecha date)
returns void
language sql
as $$
  select pg_advisory_xact_lock(hashtextextended('medico_fecha:' || p_medico_id || ':' || p_fecha, 0));
$$;

create function public.reservar_cita(
  p_medico_id uuid,
  p_fecha date,
  p_hora_inicio time,
  p_codigo text,
  p_nombre text,
  p_tipo_documento text,
  p_numero_documento text,
  p_telefono text,
  p_correo text
)
returns jsonb
language plpgsql
as $$
declare
  nueva public.citas;
  restriccion text;
begin
  perform public.bloquear_medico_fecha(p_medico_id, p_fecha);

  -- RN-001 y RN-007: el espacio cae en un horario del médico ese día de la
  -- semana, en la cuadrícula de 30 minutos. Se compara con hora_fin − 30 min
  -- (nunca da la vuelta a la medianoche; hora_fin ≥ 8:30 por T-056).
  if not exists (
       select 1
         from public.horarios_atencion h
        where h.medico_id = p_medico_id
          and h.dia_semana = extract(isodow from p_fecha)
          and p_hora_inicio >= h.hora_inicio
          and p_hora_inicio <= h.hora_fin - interval '30 minutes'
          and mod(extract(epoch from (p_hora_inicio - h.hora_inicio))::integer, 1800) = 0
     )
     or exists (
       select 1 from public.fechas_quitadas q
        where q.medico_id = p_medico_id and q.fecha = p_fecha
     )
  then
    return jsonb_build_object('error', 'ESPACIO_NO_DISPONIBLE');
  end if;

  begin
    insert into public.citas (
      medico_id, fecha, hora_inicio, codigo_cancelacion,
      nombre, tipo_documento, numero_documento, telefono, correo
    ) values (
      p_medico_id, p_fecha, p_hora_inicio, p_codigo,
      p_nombre, p_tipo_documento, p_numero_documento, p_telefono, p_correo
    )
    returning * into nueva;
  exception when unique_violation then
    get stacked diagnostics restriccion = constraint_name;
    if restriccion = 'citas_codigo_cancelacion_unico' then
      return jsonb_build_object('error', 'CODIGO_REPETIDO');
    end if;
    return jsonb_build_object('error', 'ESPACIO_TOMADO'); -- citas_un_reservada_por_espacio
  end;

  return jsonb_build_object('cita', to_jsonb(nueva));
end;
$$;

-- quitar_fecha (T-015) toma el mismo bloqueo antes de guardar la fecha.
create or replace function public.quitar_fecha(
  p_medico_id uuid,
  p_fecha date,
  p_ahora timestamptz
)
returns setof public.citas
language plpgsql
as $$
declare
  ahora_lima timestamp := (p_ahora at time zone 'UTC') - interval '5 hours';
begin
  perform public.bloquear_medico_fecha(p_medico_id, p_fecha);

  insert into public.fechas_quitadas (medico_id, fecha)
  values (p_medico_id, p_fecha);

  return query
  update public.citas c
     set estado = 'cancelada',
         cancelada_por = 'sistema'
   where c.medico_id = p_medico_id
     and c.fecha = p_fecha
     and c.estado = 'reservada'
     and (c.fecha + c.hora_inicio) > ahora_lima
  returning c.*;
end;
$$;

-- D-011: solo el servidor (service_role) ejecuta estas funciones.
revoke execute on function public.bloquear_medico_fecha(uuid, date) from public, anon, authenticated;
grant execute on function public.bloquear_medico_fecha(uuid, date) to service_role;
revoke execute on function public.reservar_cita(uuid, date, time, text, text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.reservar_cita(uuid, date, time, text, text, text, text, text, text) to service_role;
