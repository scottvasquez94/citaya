-- T-068 y T-069 · Esquema `agente`, sus vistas y el rol agente_lectura (07 v2, D-017, D-019).
-- Lo usa solo el servidor MCP citaya-db, en Supabase LOCAL (principio 8).
-- OJO: el próximo `supabase db push` la llevaría a la nube, y eso pide
-- aprobación (00 v2). En la nube el rol existe pero no tiene contraseña:
-- no puede iniciar sesión (D-019).

-- Rol (T-069). Los roles son de todo el servidor y sobreviven a `db reset`:
-- se crea solo si no existe. Se crea con LOGIN y sin contraseña (H-12);
-- la contraseña la pone solo el dueño, con `poetry run clave-agente` (T-070).
do $$
begin
  if not exists (select from pg_roles where rolname = 'agente_lectura') then
    create role agente_lectura login;
  end if;
end
$$;

-- Sin SUPERUSER, CREATEDB, CREATEROLE, REPLICATION ni BYPASSRLS: son los
-- valores por defecto de `create role`, y en Supabase `postgres` no puede
-- nombrarlos (no es superusuario). La prueba de T-069 los revisa.
alter role agente_lectura with login;

-- Barreras de la base (D-017, D-018): toda transacción es de solo lectura y
-- ninguna consulta dura más de 5 segundos. Se aplican al iniciar sesión.
alter role agente_lectura set default_transaction_read_only = on;
alter role agente_lectura set statement_timeout = '5s';

-- Esquema (T-068). No se expone en la API de Supabase (H-11): no está en
-- `api.schemas` de supabase/config.jsonc.
create schema agente;
revoke all on schema agente from public, anon, authenticated;
grant usage on schema agente to agente_lectura;

-- Vistas de dueño `postgres`: leen las tablas sin dar al rol acceso a ellas
-- (se saltan el RLS de D-011; por eso anon y authenticated no tienen permiso).
-- Sin datos del paciente (principio 1, Q-036).
create view agente.medicos as
  select id, nombre, especialidad
  from public.medicos;

create view agente.horarios_atencion as
  select id, medico_id, dia_semana, hora_inicio, hora_fin
  from public.horarios_atencion;

create view agente.fechas_quitadas as
  select id, medico_id, fecha
  from public.fechas_quitadas;

-- Sin nombre, tipo_documento, numero_documento, telefono, correo ni
-- codigo_cancelacion (con él se cancela una cita ajena, RN-015).
create view agente.citas as
  select id, medico_id, fecha, hora_inicio, estado, cancelada_por, correo_no_enviado, creada_en
  from public.citas;

comment on schema agente is
  'Vistas de solo lectura para el MCP citaya-db (07 v2, D-017). Sin datos personales.';

-- Solo `select` para agente_lectura; nada para nadie más.
revoke all on all tables in schema agente from public, anon, authenticated, service_role;
grant select on all tables in schema agente to agente_lectura;
