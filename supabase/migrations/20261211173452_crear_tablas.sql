-- T-002 · Tablas de CitaYa (07, modelo de datos).
-- Fechas y horas de las citas en hora de Lima, sin zona horaria (D-010).
-- Fuera de esta migración, cada una en su tarea:
--   índice único parcial de citas cruzadas (T-003, D-004),
--   código de cancelación único (T-004), RLS (T-005).

create table public.medicos (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  especialidad text
);

-- Se repite cada semana (04-glosario). 1 = lunes … 6 = sábado.
create table public.horarios_atencion (
  id uuid primary key default gen_random_uuid(),
  medico_id uuid not null references public.medicos (id),
  dia_semana smallint not null,
  hora_inicio time not null,
  hora_fin time not null
);

create table public.fechas_quitadas (
  id uuid primary key default gen_random_uuid(),
  medico_id uuid not null references public.medicos (id),
  fecha date not null
);

-- No hay tabla de pacientes: sus datos van en cada cita (D-006).
-- Sin campos de salud (RN-019). La cita cancelada no se borra (RN-018).
create table public.citas (
  id uuid primary key default gen_random_uuid(),
  medico_id uuid not null references public.medicos (id),
  fecha date not null,
  hora_inicio time not null,
  estado text not null default 'reservada'
    constraint citas_estado_valido check (estado in ('reservada', 'cancelada')),
  cancelada_por text
    constraint citas_cancelada_por_valido
      check (cancelada_por in ('paciente', 'recepcionista', 'sistema')),
  codigo_cancelacion text not null,
  nombre text not null,
  tipo_documento text not null
    constraint citas_tipo_documento_valido check (tipo_documento in ('DNI', 'CE')),
  numero_documento text not null,
  telefono text not null,
  correo text not null,
  correo_no_enviado boolean not null default false,
  creada_en timestamptz not null default now(),
  -- RN-017: la cita cancelada registra quién canceló; la reservada, no.
  constraint citas_cancelada_por_segun_estado check (
    (estado = 'reservada' and cancelada_por is null)
    or (estado = 'cancelada' and cancelada_por is not null)
  )
);
