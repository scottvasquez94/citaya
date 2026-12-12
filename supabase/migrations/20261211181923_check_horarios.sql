-- T-056 · Reglas del horario de atención en la base de datos (07, modelo de
-- datos). Son la última barrera si falla `validarHorario` (T-009, T-010).

-- RN-002: de lunes a sábado (1 = lunes … 6 = sábado).
alter table public.horarios_atencion
  add constraint horarios_dia_lunes_a_sabado
    check (dia_semana between 1 and 6);

-- RN-002: entre las 8:00 y las 18:00.
alter table public.horarios_atencion
  add constraint horarios_dentro_del_consultorio
    check (hora_inicio >= time '08:00' and hora_fin <= time '18:00');

-- RN-003: empieza y termina en hora exacta o media hora (:00 o :30), sin
-- segundos.
alter table public.horarios_atencion
  add constraint horarios_en_media_hora
    check (
      date_trunc('minute', hora_inicio::interval) = hora_inicio::interval
      and extract(minute from hora_inicio) in (0, 30)
      and date_trunc('minute', hora_fin::interval) = hora_fin::interval
      and extract(minute from hora_fin) in (0, 30)
    );

-- RN-003: el fin va después del inicio.
alter table public.horarios_atencion
  add constraint horarios_fin_despues_del_inicio
    check (hora_fin > hora_inicio);
