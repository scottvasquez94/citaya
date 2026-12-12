-- T-005 · RLS en las cuatro tablas, sin políticas (D-011, RN-020, principio 1).
-- La llave pública (anónima) llega al navegador: con RLS activo y sin
-- políticas, con ella no se lee ni se escribe nada. Toda consulta pasa por el
-- servidor, que usa la llave service_role (salta RLS) y aplica las reglas.
-- No se agregan políticas para `anon` ni para `authenticated`: la
-- recepcionista también consulta a través del servidor.
alter table public.medicos enable row level security;
alter table public.horarios_atencion enable row level security;
alter table public.fechas_quitadas enable row level security;
alter table public.citas enable row level security;
