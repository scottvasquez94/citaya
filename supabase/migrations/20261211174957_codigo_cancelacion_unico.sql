-- T-004 · El código de cancelación es único (RN-013, D-009).
-- Vale para todas las citas, también las canceladas: un código nunca se
-- reutiliza, así que nunca encuentra la cita de otra persona (RN-015).
alter table public.citas
  add constraint citas_codigo_cancelacion_unico unique (codigo_cancelacion);
