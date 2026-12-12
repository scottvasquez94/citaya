-- T-054 · Permisos de las tablas para el servidor (D-011).
-- Los proyectos nuevos de Supabase en la nube ya no dan permisos automáticos
-- sobre las tablas de `public` (en Supabase local, sí). Sin esto, el servidor
-- recibe "permission denied for table medicos".
-- Solo `service_role` (la llave del servidor) puede leer y escribir. Las
-- llaves pública y de sesión (`anon`, `authenticated`) no reciben nada: con
-- ellas no se lee ni se escribe ninguna tabla (D-011, RN-020).
grant select, insert, update, delete
  on public.medicos, public.horarios_atencion, public.fechas_quitadas, public.citas
  to service_role;

revoke all
  on public.medicos, public.horarios_atencion, public.fechas_quitadas, public.citas
  from anon, authenticated;
