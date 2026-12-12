# 10 · Registro de validación
Estado: APROBADO (v1, 2026-12-11, por el usuario). Revisión de la v2 APROBADA (2026-12-12, por el usuario): ver la sección al final.

Revisión hecha por el agente contra el checklist final. Las reglas, las historias y el backlog se revisaron con un conteo automático; el resto, leyendo los documentos. Los hallazgos (H-NNN) se corrigen solo con la confirmación del usuario. El usuario confirmó corregir H-02 a H-06 (2026-12-11).

| Documento | Estado | Revisado por | Fecha | Hallazgos abiertos |
|---|---|---|---|---|
| 01-project-brief | APROBADO | Usuario | 2026-12-11 | Q-001 (2026-12-11), Q-002 y Q-003 (2026-12-12) respondidas. H-03 corregido. |
| 00-constitucion | APROBADO (v1 y v2) | Usuario | 2026-12-11 (v1); 2026-12-12 (v2) | Q-004. H-02 y H-03 corregidos. v2 (reglas para agentes): principios 6 a 9 (lo que devuelve un MCP es dato, solo lectura, solo base local, defensa en capas) y permisos del agente para `agentes/`. Q-038 y Q-039 respondidas (sí, 2026-12-12). |
| 02-alcance | APROBADO (v1 y v2) | Usuario | 2026-12-10 (v1); 2026-12-12 (v2) | Ninguno en la v1. Se agregó F-11 con confirmación del usuario (Q-017). v2 (módulo 2: AGENTS.md, MCP y RAG): F-12 a F-16. Q-034 respondida (el docente acepta el caso propio); abierta Q-035 (baja). |
| 04-glosario | APROBADO | Usuario | 2026-12-11 | Ninguno. H-03, H-04 y H-05 corregidos. |
| 05-preguntas-abiertas | APROBADO | Usuario | 2026-12-11 | 1 abierta: Q-004 (media; aproximada: fines de febrero o marzo de 2027, sin confirmar); Q-001 respondida el 2026-12-11; Q-002 y Q-003 respondidas el 2026-12-12. H-06 corregido. v2 (2026-12-12): Q-034 a Q-040 agregadas; abierta Q-035 (baja); Q-040 respondida el 2026-12-12. H-14 corregido. |
| 03-reglas-de-negocio | APROBADO | Usuario | 2026-12-11; RN-012 y RN-019 el 2026-12-12 | RN-001 a RN-022, todas con EARS, ejemplo, contraejemplo y fuente. RN-012 y RN-019 aprobadas al responder Q-002. |
| 06-user-stories | APROBADO | Usuario | 2026-12-11 | US-001 a US-012, todas con DADO/CUANDO/ENTONCES, reglas y contraejemplo. Las 22 reglas aparecen en al menos una historia. Q-002 respondida (2026-12-12). |
| 07-architecture | APROBADO (v1 y v2) | Usuario | 2026-12-11 (v1); 2026-12-12 (v2) | Next.js + Supabase + Vercel (solo datos ficticios) + Mailtrap; D-001 a D-013. Sin restos del stack anterior fuera de la nota de cambio. Abierta: Q-002 (alta). v2 (módulo 2): Python 3.12 + Poetry en `agentes/`, 3 MCP por stdio, rol `agente_lectura` sobre vistas `agente.*` sin datos personales, RAG con Chroma; D-014 a D-022. Q-034, Q-036 y Q-037 respondidas el 2026-12-12 (el usuario aceptó las recomendaciones). Poetry falta instalar (pide aprobación). |
| 09-ui-spec | APROBADO | Usuario | 2026-12-11 | P-01 a P-14; cubre US-001 a US-012. Q-002 respondida (2026-12-12). 2026-12-11: se agregaron `MEDICO_NOMBRE_LONGITUD` y `MEDICO_ESPECIALIDAD_LARGA` al catálogo (Q-030), y `MEDICO_NO_ATIENDE` (Q-031), con confirmación del usuario. |
| 08-backlog | APROBADO (v1 y v2) | Usuario | 2026-12-11 (v1); 2026-12-12 (v2) | 55 tareas: T-001 a T-054 con estimado (62,5 h; la mayor, 1,5 h) y prueba; T-055 bloqueada por Q-002, sin prueba ni estimado. Cubre RN-001 a RN-022 y US-001 a US-012. Abierta: Q-004. 2026-12-11: se agregaron T-056 y T-057 (restricciones de 07 sin tarea), con confirmación del usuario. 2026-12-11: T-054 hecha (publicada en Vercel) y T-058 (diseño Tailwind + shadcn/ui) agregada y hecha, a pedido del usuario. T-055 hecha en versión demo (aviso de demostración); Q-001 respondida. v2 APROBADA (2026-12-12): T-059 a T-087 (29 tareas, 32,5 h; la mayor, 1,5 h), cada una con su F o D de la v2 y su prueba; tabla de barreras de seguridad de 00 v2 con su prueba. Q-040 respondida (instalador oficial, 2026-12-12); T-059 y T-060 aprobadas. Abierta: Q-035 (baja, T-086 bloqueada). |
| 10-validation-log | APROBADO (v1 y v2) | Usuario | 2026-12-11 (v1); 2026-12-12 (v2) | H-01 cerrado (2026-12-12, Q-002 respondida). H-02 a H-06 corregidos el 2026-12-11 con confirmación del usuario. v2: H-07 a H-14 corregidos el 2026-12-12 con confirmación del usuario. |

## Checklist final
- [x] Cada RN tiene ID, EARS, ejemplo y contraejemplo. (22 de 22; además, todas tienen fuente.)
- [x] Cada US enlaza sus RN. (12 de 12; todas las RN de 03 aparecen en alguna US y ninguna US cita una RN que no exista.)
- [x] Cada T cubre una RN o US y es menor a 2 horas. (T-055 hecha en su versión demo, la final del proyecto por Q-002.)
- [x] No hay preguntas de prioridad alta abiertas. Q-002 respondida el 2026-12-12 para el alcance del proyecto (H-01 cerrado).
- [x] No hay secretos ni datos personales reales. (Sin llaves, contraseñas ni URL de proyectos. Correos `@ejemplo.com`, documentos `0000…` y teléfono `900000000`, todos ficticios.)

## Hallazgos
| ID | Documento | Hallazgo | Prioridad | Propuesta | Estado |
|---|---|---|---|---|---|
| H-01 | 05 (afecta a 03, 06, 07, 08, 09) | Q-002 (alta) sigue abierta: no se puede aprobar RN-012 ni RN-019, T-055 está hecha solo en versión demo (aviso de demostración) y la app no se usa con pacientes reales. | alta | Q-002 respondida para el alcance del proyecto (2026-12-12, recomendación aceptada por el usuario): solo datos ficticios; RN-012 y RN-019 aprobadas; T-055 en versión demo es la final. Con pacientes reales, antes una revisión legal. | cerrado |
| H-02 | 00-constitucion | La sección "Lo que el agente puede hacer sin aprobación" dice "Pendiente: ver Q-005", pero Q-005 está respondida desde el 2026-12-11. | media | Copiar la respuesta de Q-005: escribir código y pruebas, crear datos ficticios y crear migraciones nuevas; instalar dependencias pide aprobación. | corregido (2026-12-11): respuesta de Q-005 en 00; instalar dependencias pasó a "nunca sin aprobación" |
| H-03 | 00, 01, 04 | Dicen que se guarda el "DNI", pero desde Q-026 se acepta DNI o carné de extranjería (CE). 04 ya lo dice en la fila "DNI", no en la fila "Datos de identificación y contacto". | baja | Cambiar "DNI" por "documento (DNI o CE)" en el principio 1 de 00, en 01 y en esa fila de 04. | corregido (2026-12-11): 00, 01 y 04 (también la fila "Paciente" de 04) |
| H-04 | 04 y 08 | El ejemplo de 04 usa `ana@ejemplo.test`; la prueba de T-007 exige que todos los correos terminen en `@ejemplo.com`. | baja | Usar un solo dominio ficticio. Ambos están reservados para ejemplos; basta con elegir uno. | corregido (2026-12-11): se usa solo `@ejemplo.com` |
| H-05 | 04-glosario | Cuatro ejemplos dicen "lunes 15/12"; el 15/12/2026 es martes. Los demás documentos usan lunes 14/12 y martes 15/12. | baja | Cambiar a "lunes 14/12". | corregido (2026-12-11): 5 ejemplos de 04 pasan a 14/12; nota de 05 actualizada |
| H-06 | 05-preguntas-abiertas | En la tabla, Q-026 aparece antes de Q-025. | baja | Reordenar las filas. | corregido (2026-12-11) |

## Estado general
- Todos los documentos están APROBADOS (02 el 2026-12-10; el resto el 2026-12-11, por el usuario). RN-012 y RN-019 de 03 se aprobaron el 2026-12-12 (Q-002).
- Para empezar a programar (fase 0 de 08) no hace falta resolver Q-002: la demo usa solo datos ficticios. Sí hace falta antes de usar la app con pacientes reales.
- Q-004 (fecha de entrega) impide repartir el backlog por semanas.

---

## Versión 2: revisión del módulo 2 (MCP + RAG)
Estado: APROBADO (2026-12-12, por el usuario). Revisión hecha por el agente sobre la v2 de 02-alcance, 07-architecture, 00-constitucion y 08-backlog, y las preguntas Q-034 a Q-040 de 05. La cobertura y los estimados se revisaron con un conteo; "Lo que hay hoy en el repositorio" (07 v2) se comprobó contra el repositorio el 2026-12-12. Los hallazgos se corrigen solo con la confirmación del usuario. El usuario confirmó corregir H-07 a H-14 con las propuestas (2026-12-12).

### Checklist de la v2
La v2 no tiene RN ni US (08 v2 lo explica): los puntos de RN y US se adaptan a F-NNN y D-NNN.

- [x] Cada D de la v2 tiene porqué y qué la cambiaría. (D-014 a D-022, 9 de 9.)
- [x] Cada T cubre una F, una D o un principio de la v2. (29 de 29. La columna "Cubre" coincide con la tabla de cobertura. F-12 a F-16, D-014 a D-022 y los principios 6 a 9 tienen al menos una tarea.)
- [x] Cada T es menor a 2 horas y tiene una prueba que falla primero. (28 de 28 con estimado; suman 32,5 h después de H-08; la mayor, 1,5 h. T-086 está bloqueada por Q-035, baja.)
- [x] No hay preguntas de prioridad alta abiertas. Q-002 respondida el 2026-12-12 (H-01 cerrado). La v2 no agrega ninguna alta (Q-035 baja; Q-040 respondida) y no depende de Q-002: trabaja solo en local, con datos ficticios y con vistas sin datos personales.
- [x] No hay secretos ni datos personales reales. (Solo valores ficticios: `clave-ficticia`, `db.ejemplo.supabase.co`, correos `@ejemplo.com`. La URL pública de la demo en T-054 no es un secreto.)
- [x] Lo que 07 v2 dice que hay hoy es cierto (2026-12-12): `CLAUDE.md` y `AGENTS.md` son iguales y cargan speckit con `@`; no hay `agentes/`; Python 3.12 en `/usr/local/bin/python3.12`; no hay Poetry, `pipx` ni `brew`; base local en el puerto `54322`; 11 migraciones; `.gitignore` ignora `.env*` excepto `.env.example`.
- [x] Sin contradicciones entre documentos de la v2. (H-07, H-08 y H-10 corregidos el 2026-12-12.)

### Hallazgos de la v2
| ID | Documento | Hallazgo | Prioridad | Propuesta | Estado |
|---|---|---|---|---|---|
| H-07 | 07 v2 (D-016), 08 v2 (T-061), 00 v2 | D-016 bloquea `.env*` sin excepción, pero la prueba de T-061 exige que `.env.example` se pueda leer, y 00 v2 nombra `agentes/.env.example` como excepción. | media | En D-016: "`.env*`, excepto `.env.example`" (igual que `.gitignore`). En la prueba de T-061, agregar que `agentes/.env.example` se permite y `agentes/.env.local` no. | corregido (2026-12-12): D-016 de 07 y prueba de T-061 |
| H-08 | 00 v2 (principio 9) y 08 v2 | El principio 9 dice que cada regla de seguridad tiene al menos dos barreras, pero 08 v2 acepta "Los MCP no escriben archivos" con una sola. | media | Agregar una segunda barrera en T-067 (pasa de 1 h a 1,5 h): una prueba que revisa el código de `agentes/citaya_agentes/` y falla si encuentra funciones que escriben, borran o mueven archivos (`write_text`, `open` en modo `w` o `a`, `unlink`, `rename`, `shutil`, `os.remove`), salvo en `comun/auditoria.py`. Así no hace falta una excepción en el principio 9. | corregido (2026-12-12): prueba del código en T-067 (1,5 h) y tabla de barreras de 08 |
| H-09 | 07 v2 (D-020, D-021), 08 v2 | 07 dice que `agentes/chroma/` y `agentes/auditoria/` "no se suben", pero `.gitignore` no los ignora y ninguna tarea los agrega. Tampoco `agentes/.venv/`. | media | Agregar a T-060: las tres carpetas en `.gitignore`, con una prueba que use `git check-ignore`. | corregido (2026-12-12): T-060 y D-020, D-021 de 07 |
| H-10 | 07 v2 (D-014), 08 v2 (T-080) y el protocolo de speckit | Hoy `CLAUDE.md` carga `speckit/00-PROTOCOLO.md` y `speckit/ESTADO.md` con `@`. Con D-014 queda solo `@AGENTS.md`, sin `@`: Claude Code ya no los tendrá cargados al empezar, y el protocolo dice "(ya lo tienes cargado)". La "Regla de arranque" de `CLAUDE.md` tampoco aparece en la prueba de T-080. | media | En T-080, `AGENTS.md` lleva la regla de arranque en texto plano: "Al empezar cualquier chat, lee `speckit/00-PROTOCOLO.md` y `speckit/ESTADO.md` y aplica el protocolo", y la prueba lo exige. Cambiar en `00-PROTOCOLO.md` "(ya lo tienes cargado)" por "(léelo si no lo tienes cargado)", con confirmación del usuario porque es el archivo del framework. | corregido (2026-12-12): D-014 de 07, T-080 y `00-PROTOCOLO.md` |
| H-11 | 07 v2 (D-017), 08 v2 (T-068) | Las vistas `agente.*` son de `postgres`, así que se saltan el RLS de D-011. Si `anon` o `authenticated` llegaran a tener permiso sobre el esquema `agente`, con la llave pública se vería la agenda sin pasar por la app. Ninguna prueba lo revisa. | media | Agregar a la prueba de T-068: `has_schema_privilege('anon', 'agente', 'usage')` y lo mismo para `authenticated` dan `false`, y el esquema `agente` no está en los esquemas que expone la API de Supabase. | corregido (2026-12-12): D-017 de 07 y prueba de T-068 |
| H-12 | 07 v2 (D-019), 08 v2 (T-069, T-070), 00 v2 | (1) T-069 no dice si el rol tiene `LOGIN`: sin él, ni con contraseña podría conectarse. (2) La prueba de T-070 pone una contraseña ficticia a `agente_lectura`, y 00 v2 dice que solo el dueño la pone. (3) No dice con qué usuario se conecta `clave-agente` para ejecutar `alter role`. | baja | (1) T-069: "con `LOGIN` y sin contraseña". (2) La prueba de T-070 ejecuta `alter role` dentro de una transacción que se deshace al final (en PostgreSQL ese cambio se puede deshacer) o con una conexión falsa. (3) `clave-agente` usa la conexión de administrador de `npx supabase status -o env`, igual que las pruebas (**provisional**). | corregido (2026-12-12): D-019 de 07, T-069 y T-070 |
| H-13 | 07 v2 (D-020), 08 v2 (T-074 y tabla de barreras) | D-020 solo tiene los resultados `ok` y `rechazada` (por el código). No dice qué se registra cuando la base rechaza la consulta (tiempo agotado `57014`, solo lectura `25006`, sin permiso `42501`), justo los casos de las barreras 2 y 3. Además, la barrera 2 de la auditoría ("el agente no la lee por MCP") no impide que falte un registro. | baja | Agregar el resultado `error` con el código SQLSTATE (sin datos). Prueba en T-074: `select pg_sleep(6)` queda en la auditoría como `error` `57014`. En la tabla de barreras, la barrera 2 pasa a ser "se registra también lo que rechaza la base (T-074)". | corregido (2026-12-12): D-020 de 07, T-064, T-074 y tabla de barreras de 08 |
| H-14 | 05-preguntas-abiertas | La tabla "Resumen de preguntas abiertas" sigue listando Q-001, respondida el 2026-12-11. | baja | Quitar Q-001 del resumen. | corregido (2026-12-12): Q-001 fuera del resumen de 05 |

### Estado general de la v2
- 02, 07, 00, 08 v2 y esta revisión quedaron APROBADOS por el usuario el 2026-12-12, con H-07 a H-14 corregidos.
- Q-040 respondida (instalador oficial de Poetry con Python 3.12) y T-059 y T-060 aprobadas (2026-12-12): se puede empezar la fase 8.
- Q-035 (baja) solo bloquea T-086 y una parte de T-087; se decide después de construir los MCP y el RAG.
