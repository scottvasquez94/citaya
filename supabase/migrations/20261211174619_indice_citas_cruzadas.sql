-- T-003 · Nunca dos citas cruzadas (RN-008, principio 2, D-004).
-- Un médico no puede tener dos citas reservadas en el mismo espacio, aunque
-- dos personas reserven a la vez: la segunda falla con el error 23505 y la
-- aplicación muestra ESPACIO_TOMADO.
-- Solo cuenta las citas reservadas: una cita cancelada libera su espacio
-- (RN-018) y la fila cancelada se conserva.
create unique index citas_un_reservada_por_espacio
  on public.citas (medico_id, fecha, hora_inicio)
  where estado = 'reservada';
