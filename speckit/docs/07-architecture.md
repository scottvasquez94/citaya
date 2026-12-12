# 07 · Arquitectura
Estado: APROBADO (2026-12-11, por el usuario)

Origen de las decisiones: el usuario aceptó las recomendaciones del agente para las 5 preguntas de este documento (2026-12-11). El 2026-12-11, al trabajar 08-backlog, el usuario cambió el stack: Next.js + Supabase, publicado en Vercel solo con datos ficticios, con correos a Mailtrap (Q-025, Q-029). Este documento reemplaza la versión anterior (Django + SQLite, solo en local). Las reglas de 03 no cambian.

## Stack
| Capa | Tecnología | Versión fijada | Por qué |
|---|---|---|---|
| Lenguaje | TypeScript sobre Node.js | Node 22 LTS; TypeScript la que trae Next.js | Un solo lenguaje para pantallas y servidor (principio 4). |
| Interfaz y servidor | Next.js (App Router) con React Server Components y Server Actions. CSS propio sencillo, sin librería de componentes | Next.js 15 (el parche exacto se fija en `package-lock.json` al instalar) | Un solo proyecto para pantallas y lógica, sin una API aparte (D-001). Los formularios con Server Actions funcionan sin JavaScript en el navegador (09). |
| Base de datos | Supabase: PostgreSQL | La que entregue el plan gratis de Supabase | Permite la restricción única parcial que impide citas cruzadas (D-004) y funciones SQL atómicas para RN-011 (D-005). La carga es pequeña: como máximo 40 citas diarias (RN-001, RN-002). |
| Inicio de sesión | Supabase Auth (usuario por correo y contraseña), con `@supabase/ssr` para la sesión en cookies | La de Supabase | Contraseñas cifradas y sesión sin escribir ese código (F-06). El registro público se desactiva (D-012). |
| Correo | SMTP hacia Mailtrap con `nodemailer` (bandeja de prueba, no entrega a correos reales) | Se fija en `package-lock.json` | Nunca se envía un correo a una persona real durante la demo (principio 5). |
| Hosting | Vercel (plan gratis) | — | Publica la demo con un solo comando o con cada push. Solo con datos ficticios (D-002). |
| Pruebas | Vitest. Las pruebas de base de datos corren contra Supabase local (Supabase CLI) | Se fija en `package-lock.json` | Rápido y sin configuración extra para TypeScript. Las pruebas de correo usan un enviador falso en memoria. |

Dependencias del proyecto: `next`, `react`, `react-dom`, `@supabase/supabase-js`, `@supabase/ssr`, `nodemailer`. Para desarrollo: `typescript`, `vitest`, `supabase` (CLI). Instalar o agregar dependencias pide aprobación (Q-005).

## Dónde corre
- **Demo:** en Vercel, con un proyecto de Supabase en la nube. Solo datos ficticios y correos a Mailtrap (D-002). No se usa con pacientes reales hasta resolver Q-002 (alta).
- **Desarrollo:** `npm run dev` en la computadora del dueño del proyecto, con Supabase local (`npx supabase start`, necesita Docker).
- **Zona horaria:** todas las reglas de plazos (RN-009, RN-010, RN-014, RN-016, RN-021) se calculan en hora de Lima (UTC−5; Perú no cambia la hora en verano). Vercel corre en UTC, así que la conversión es explícita (D-010).
- **Idioma de la interfaz:** español (`es-PE`).

## Partes del sistema (contextos)
Cada parte es una carpeta en `src/`. La lógica de las reglas vive en `src/<parte>/reglas.ts` (funciones puras) y `src/<parte>/servicios.ts` (usan la base de datos), nunca en los componentes de pantalla.

| Parte | Responsabilidad | Puede usar | No puede usar |
|---|---|---|---|
| `medicos` | Médicos, horarios de atención semanales y fechas quitadas (F-09, F-11). Calcula los espacios de un médico en una fecha (RN-001 a RN-005). | Sus propias tablas. | Las pantallas de `citas`. No cancela citas por sí sola: la función SQL `quitar_fecha` lo hace en la misma transacción (RN-006, D-005). |
| `citas` | Reservas, cancelaciones, código de cancelación, espacios libres y agenda del día (F-01 a F-04, F-07, F-08, F-10). Guarda los datos del paciente en cada cita. Aplica RN-006 a RN-018, RN-021 y RN-022. | Los servicios de `medicos` (para saber qué espacios existen) y de `correos`. | Escribir en las tablas de `medicos`: solo las lee. No envía correos directamente por SMTP. |
| `correos` | Arma y envía los correos de confirmación y de cancelación. Informa si el envío falló (RN-022). | `nodemailer` y sus plantillas de correo. | La base de datos. No decide si una cita se guarda o se cancela. |
| `cuentas` | Inicio y cierre de sesión de la recepcionista (F-06), protección de las rutas del personal y el script para crear su cuenta (Q-018). | Supabase Auth. | Pantallas para crear usuarios (no están en 02-alcance). |
| Pantallas (`src/app`) | Muestran pantallas y formularios. Las rutas del personal (`/recepcion/*`) exigen sesión (RN-020). | Los servicios de cada parte, mediante Server Actions. | Aplicar reglas por su cuenta ni consultar la base de datos sin pasar por un servicio. |

## Modelo de datos (resumen)
| Tabla | Campos principales | Notas |
|---|---|---|
| `medicos` | id, nombre, especialidad (opcional) | Q-024. |
| `horarios_atencion` | id, medico_id, dia_semana (1 = lunes … 6 = sábado), hora_inicio, hora_fin | Se repite cada semana (04-glosario). Restricciones `check` para RN-002 y RN-003. Sin cruces del mismo médico (RN-004). |
| `fechas_quitadas` | id, medico_id, fecha | Única por (medico_id, fecha) (RN-005). |
| `citas` | id, medico_id, fecha, hora_inicio, estado (`reservada` / `cancelada`), cancelada_por (`paciente` / `recepcionista` / `sistema`), codigo_cancelacion (único), nombre, tipo_documento (`DNI` / `CE`), numero_documento, telefono, correo, correo_no_enviado, creada_en | No hay tabla de pacientes (D-006). RN-011 cuenta por (tipo_documento, numero_documento). No hay campos de salud (RN-019). La cita cancelada no se borra (RN-018). `check`: si está cancelada, cancelada_por es obligatorio (RN-017). |
| `auth.users` (de Supabase) | correo, contraseña cifrada | Solo para la recepcionista. |

## Decisiones (ADR resumido)
| ID | Decisión | Porqué | Qué cambiaría esta decisión |
|---|---|---|---|
| D-001 | Una sola aplicación Next.js (App Router) con pantallas generadas en el servidor y Server Actions. Sin API REST aparte. | Pedido del usuario (Q-029) y stack simple (principio 4): un solo proyecto y un solo lenguaje. | Que se agregue una app móvil (necesitaría una API). |
| D-002 | La demo se publica en Vercel, solo con datos ficticios y correos a Mailtrap. Con pacientes reales no se usa hasta resolver Q-002. | Pedido del usuario (Q-029). Publicar datos reales de pacientes exige primero lo que diga la Ley 29733. | Resolver Q-002: se agrega lo que pida (aviso, consentimiento, registro del banco de datos). |
| D-003 | Base de datos PostgreSQL en Supabase. Los cambios se hacen con migraciones SQL en `supabase/migrations/`. | Viene con Auth, plan gratis y se conecta fácil desde Vercel. | Ninguna previsible. |
| D-004 | Citas cruzadas (RN-008): índice único sobre (medico_id, fecha, hora_inicio) **solo para citas reservadas** (`create unique index … where estado = 'reservada'`). Si dos reservas llegan a la vez, la segunda falla con el error `23505` y el usuario ve `ESPACIO_TOMADO`. | Principio 2: la base de datos es la última barrera, aunque falle la validación del código. La condición permite volver a reservar un espacio cuya cita se canceló (RN-018). | Ninguna previsible. |
| D-005 | Reservar, cancelar y quitar una fecha se hacen con funciones SQL (`reservar_cita`, `cancelar_cita`, `quitar_fecha`) llamadas con `rpc`. Cada una corre en una sola transacción. `reservar_cita` toma un bloqueo por documento y fecha (`pg_advisory_xact_lock`) antes de contar las citas activas. | RN-011 no se puede expresar como restricción única. Con el bloqueo, dos reservas del mismo documento a la vez se atienden una después de la otra. `quitar_fecha` cancela las citas en la misma transacción (RN-006). | Ninguna previsible. |
| D-006 | Los datos del paciente se guardan en cada cita. No hay tabla de pacientes. RN-011 cuenta por tipo y número de documento (Q-026). | El paciente no tiene cuenta (F-02). | Que se agregue una cuenta de paciente o un historial (fuera de la v1). |
| D-007 | El correo se envía después de que la función SQL termina bien, dentro de la misma Server Action, sin cola de tareas. Si el envío falla, se captura el error y se marca `correo_no_enviado` (RN-022). | Stack simple: sin colas ni tareas programadas. La reserva nunca se deshace por un correo. | Que el envío haga lenta la respuesta o se agreguen recordatorios (fuera de la v1). |
| D-008 | Los secretos viven en `.env.local` (desarrollo) y en las variables de entorno de Vercel (demo). El repositorio solo trae `.env.example` con los nombres, sin valores. La llave `service_role` de Supabase y la contraseña SMTP solo existen en el servidor: nunca llevan el prefijo `NEXT_PUBLIC_`. | Nunca se suben contraseñas ni llaves (principio 5, regla de speckit). Una llave con `NEXT_PUBLIC_` llega al navegador. | Ninguna previsible. |
| D-009 | El código de cancelación se genera con `crypto.randomInt` de Node: 8 caracteres de letras mayúsculas y números, sin los que se confunden (`0`, `O`, `1`, `I`, `L`). La columna tiene restricción única. | RN-013 (único) y RN-015 (que no se adivine). Es corto para dictarlo por teléfono. | Que haya intentos de adivinar códigos: agregar un límite de intentos. |
| D-010 | Las reglas viven en funciones que reciben la hora actual (`ahora`) como parámetro. Las fechas y horas de las citas se guardan como hora de Lima y se convierten con UTC−5 fijo. Cada regla RN-NNN tiene al menos una prueba con su ID en el nombre. | Las reglas de plazos se prueban sin congelar el reloj. Une cada regla con su prueba (08-backlog). | Que Perú vuelva a cambiar la hora en verano. |
| D-011 | Row Level Security activado en todas las tablas, sin políticas para el rol anónimo: con la llave pública no se lee ni se escribe nada. Toda consulta pasa por el servidor. El panel de Supabase lo usa solo el dueño del proyecto y no se editan citas a mano. | RN-020 y principio 1: la llave pública de Supabase llega al navegador. Editar a mano saltaría las reglas. | Ninguna previsible. |
| D-012 | La cuenta de la recepcionista se crea con un script (`npm run crear-recepcionista`) que usa la API de administración de Supabase y pide la contraseña por la terminal. El registro público de Supabase Auth está desactivado. | Q-018. La contraseña no queda escrita en ningún archivo. | Que se pida una pantalla de usuarios (habría que agregarla a 02-alcance). |
| D-013 | El teléfono del consultorio que ven los pacientes es un ajuste (`TELEFONO_CONSULTORIO`), con un número ficticio en la demo. El teléfono del paciente acepta de 7 a 15 números, con espacios y "+" al inicio. | Q-027. | Que el consultorio dé su número real. |

## Seguridad
- **Datos sensibles:** nombre, documento (DNI o CE), teléfono y correo del paciente (principio 1). No se guardan datos de salud (RN-019). Q-002 (alta) sigue abierta y bloquea el uso con pacientes reales (D-002).
- **Dónde están:** en el proyecto de Supabase del dueño del proyecto. En la demo solo hay datos ficticios (principio 5).
- **Acceso:** las rutas `/recepcion/*` exigen sesión (RN-020). Las páginas públicas solo muestran espacios libres, sin datos de quién reservó. Con un código de cancelación solo se ve su propia cita (RN-015). RLS impide leer tablas con la llave pública (D-011).
- **Contraseñas:** las guarda cifradas Supabase Auth. Ninguna contraseña aparece en el código, en las pruebas ni en los documentos.
- **Formularios:** las Server Actions de Next.js rechazan envíos desde otro origen (protección contra CSRF).
- **Registros (logs):** no se escriben el número de documento, el teléfono ni el correo en los registros ni en los mensajes de error.
- **Secretos:** `.env.local` y variables de Vercel (D-008): URL y llaves de Supabase, usuario y contraseña SMTP de Mailtrap. Los administra solo el dueño del proyecto.
- **Permisos del agente (Q-005):** sin pedir aprobación puede escribir código y pruebas, crear datos ficticios y crear migraciones nuevas. Instalar o agregar dependencias pide aprobación. Nunca lee, muestra ni escribe `.env*`, llaves ni contraseñas.

## Dependencias de preguntas abiertas
| Afecta a | Pregunta | Prioridad | Efecto |
|---|---|---|---|
| Seguridad, modelo de datos, D-002 | Q-002 | alta | Puede agregar un campo de consentimiento o un aviso de privacidad en la reserva. Bloquea el uso con pacientes reales. |
