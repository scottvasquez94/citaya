-- T-057 · Una fecha se quita una sola vez por médico (RN-005; 07, modelo de
-- datos). Es la última barrera si falla `validarQuitarFecha` (T-014).
alter table public.fechas_quitadas
  add constraint fechas_quitadas_una_por_medico unique (medico_id, fecha);
