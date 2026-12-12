-- T-030 · cancelar_cita(id, cancelada_por) (RN-017, RN-018).
-- Pasa una cita reservada a cancelada, registrando quién la canceló. No
-- borra la fila. Un solo update: si dos personas cancelan a la vez, solo una
-- lo logra. Devuelve un jsonb:
--   {"cita": {...}}                  si se canceló;
--   {"error": "CITA_YA_CANCELADA"}   si ya estaba cancelada;
--   {"error": "CITA_NO_ENCONTRADA"}  si el id no existe (interno).
-- Los plazos (RN-014, RN-016) los valida antes el servicio (T-031, T-032).
create function public.cancelar_cita(p_cita_id uuid, p_cancelada_por text)
returns jsonb
language plpgsql
as $$
declare
  cancelada public.citas;
begin
  update public.citas
     set estado = 'cancelada',
         cancelada_por = p_cancelada_por
   where id = p_cita_id
     and estado = 'reservada'
  returning * into cancelada;

  if found then
    return jsonb_build_object('cita', to_jsonb(cancelada));
  end if;
  if exists (select 1 from public.citas where id = p_cita_id) then
    return jsonb_build_object('error', 'CITA_YA_CANCELADA');
  end if;
  return jsonb_build_object('error', 'CITA_NO_ENCONTRADA');
end;
$$;

-- D-011: solo el servidor (service_role).
revoke execute on function public.cancelar_cita(uuid, text) from public, anon, authenticated;
grant execute on function public.cancelar_cita(uuid, text) to service_role;
