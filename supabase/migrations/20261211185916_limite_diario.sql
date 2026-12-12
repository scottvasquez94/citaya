-- T-024 · reservar_cita con el límite de 2 citas activas por documento y día
-- (RN-011, D-005). Cuenta por tipo y número de documento (Q-026), sumando
-- los dos médicos; las canceladas no cuentan.
-- Antes de contar toma un bloqueo por documento y fecha: dos reservas
-- simultáneas del mismo documento se atienden una después de la otra.
-- Orden de bloqueos: siempre médico y fecha, después documento y fecha (así
-- dos reservas nunca se esperan en círculo).

create or replace function public.reservar_cita(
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
  activas integer;
begin
  perform public.bloquear_medico_fecha(p_medico_id, p_fecha);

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

  -- RN-011
  perform pg_advisory_xact_lock(
    hashtextextended('documento_fecha:' || p_tipo_documento || ':' || p_numero_documento || ':' || p_fecha, 0)
  );
  select count(*) into activas
    from public.citas c
   where c.tipo_documento = p_tipo_documento
     and c.numero_documento = p_numero_documento
     and c.fecha = p_fecha
     and c.estado = 'reservada';
  if activas >= 2 then
    return jsonb_build_object('error', 'LIMITE_DIARIO');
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
    return jsonb_build_object('error', 'ESPACIO_TOMADO');
  end;

  return jsonb_build_object('cita', to_jsonb(nueva));
end;
$$;
