-- T-015 · quitar_fecha(medico, fecha, ahora) (RN-005, RN-006, RN-017, D-005).
-- En una sola transacción (la de la llamada):
--   1. guarda la fecha quitada; si ya estaba quitada, la restricción única de
--      T-057 hace fallar todo (23505) y no se cancela nada;
--   2. cancela, con cancelada_por = 'sistema', las citas reservadas de ese
--      médico y esa fecha que todavía no empezaron.
-- Devuelve las citas canceladas (para los correos de T-016).
--
-- "Todavía no empezó" = su inicio, en hora de Lima, es posterior a p_ahora.
-- Las citas se guardan en hora de Lima con UTC−5 fijo (D-010): p_ahora se
-- pasa a hora de Lima restando 5 horas a su hora UTC.
-- Las validaciones de RN-005 (fecha pasada, médico que no atiende) las hace
-- antes el servicio con validarQuitarFecha (T-014).
create function public.quitar_fecha(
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

-- D-011: con la llave pública no se ejecuta nada. Postgres da permiso de
-- ejecución a todos por defecto; solo lo conserva el servidor (service_role).
revoke execute on function public.quitar_fecha(uuid, date, timestamptz) from public, anon, authenticated;
grant execute on function public.quitar_fecha(uuid, date, timestamptz) to service_role;
