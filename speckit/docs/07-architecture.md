# 07 · Arquitectura
Estado: APROBADO (v1, 2026-12-11, por el usuario). Versión 2 APROBADO (2026-12-12, por el usuario): ver la sección al final.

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

---

## Versión 2: herramientas para agentes (módulo 2)
Estado: APROBADO (2026-12-12, por el usuario). Cubre F-12 a F-16 de 02-alcance v2. La app de la v1 (todo lo de arriba) no cambia. Origen: el usuario decidió Python 3.12 + Poetry en `agentes/`, solo lectura por MCP, base local y las dependencias `mcp`, `chromadb` y `psycopg` (2026-12-12, ver 02). El resto son propuestas del agente. El usuario aceptó las recomendaciones de Q-036 y Q-037 y confirmó que el docente acepta CitaYa como caso propio (Q-034), todo el 2026-12-12. Lo que todavía dice **provisional** no tiene pregunta abierta: son detalles técnicos que pueden cambiar al construir.

### Lo que hay hoy en el repositorio (2026-12-12)
- `AGENTS.md` y `CLAUDE.md` son copias iguales: los dos cargan el protocolo de speckit con `@speckit/...`. Esa sintaxis `@` solo la entiende Claude Code. Codex y Gemini no la expanden (D-014).
- No existe la carpeta `agentes/`. Python 3.12 está instalado (`/usr/local/bin/python3.12`). **Poetry no está instalado**: instalarlo pide aprobación (constitución, Q-005).
- Supabase local usa PostgreSQL 17 con la base en el puerto `54322` (`supabase/config.jsonc`). Hay 4 tablas en `public`: `medicos`, `horarios_atencion`, `fechas_quitadas`, `citas` (`supabase/migrations/20261211173452_crear_tablas.sql`). Las 4 tienen RLS y solo `service_role` las lee (`20261211175435_activar_rls.sql`, `20261211230000_permisos_service_role.sql`).
- `.gitignore` ya ignora `.env*` en cualquier carpeta, excepto `.env.example`.

### Stack de la v2
| Capa | Tecnología | Versión fijada | Por qué |
|---|---|---|---|
| Lenguaje | Python | 3.12 | Decisión del usuario. 3.15 descartado: `chromadb` aún no lo soporta (02). |
| Dependencias y entorno | Poetry, con su propio `pyproject.toml` y `poetry.lock` en `agentes/` | La que se instale (pide aprobación) | Separado del `package.json` de la app: no toca las dependencias de la v1. |
| Servidores MCP | `mcp` (SDK oficial de Python, `FastMCP`; en `mcp` 2.x se llama `MCPServer`, visto el 2026-12-12), transporte **stdio** | 2.3.0, fijada en `poetry.lock` | El cliente del agente (Claude Code, Codex, Gemini) lanza cada servidor como un proceso local. No se abre ningún puerto de red. |
| Base de datos | `psycopg` 3 hacia el PostgreSQL de Supabase **local** | Se fija en `poetry.lock` | Aprobado por el usuario. Conexión directa a PostgreSQL, sin la API de Supabase ni la llave `service_role`. |
| Búsqueda por significado (RAG) | `chromadb` persistente en disco para guardar el índice; embeddings con `fastembed` y el modelo multilingüe `paraphrase-multilingual-MiniLM-L12-v2` (Q-041, 2026-12-12; antes, el modelo por defecto de Chroma, Q-037) | `chromadb` 1.5.9 y `fastembed` 0.9.1, fijadas en `poetry.lock` | Aprobado por el usuario (Q-041). Corre en local, sin PyTorch; el modelo (0,22 GB) se descarga una vez en `~/.cache/fastembed`. Con el modelo de Chroma, en inglés, el RAG llegaba a 7 de 10; con este, a 9 de 10. Búsqueda híbrida: significado + palabras en común (T-078). |
| Pruebas | `unittest` de la biblioteca estándar de Python (**provisional**) | La de Python 3.12 | `pytest` sería una dependencia nueva sin aprobar. Si se aprueba, se cambia sin tocar el resto. |

Dependencias de la v2: `mcp`, `chromadb`, `psycopg` (con el binario incluido, `psycopg[binary]`, si se aprueba esa forma al instalar). Nada más sin aprobación. La lectura de `agentes/.env` la hace una función propia de pocas líneas, sin `python-dotenv`.

### Partes de la v2
Todo vive en `agentes/`. Ninguna parte importa código de `src/` ni escribe fuera de `agentes/`.

| Parte | Responsabilidad | Puede usar | No puede usar |
|---|---|---|---|
| `AGENTS.md` (raíz) | Instrucciones únicas para cualquier agente: qué es CitaYa, comandos reales (`npm run dev`, `npm test`, `npx supabase start`, `poetry run ...`), estructura de carpetas, reglas de seguridad y cómo seguir el protocolo de speckit (F-12). | Texto plano. Nombra los archivos de speckit que se deben leer. | Secretos o datos personales. Sintaxis que solo entiende un agente (D-014). |
| `CLAUDE.md` (raíz) | Solo importa `AGENTS.md` (`@AGENTS.md`). | — | Contenido propio que no esté en `AGENTS.md`. |
| `agentes/citaya_agentes/comun` | Lista única de rutas bloqueadas, raíz del repositorio, lector de `agentes/.env` y registro de auditoría. | La biblioteca estándar. | La red. |
| `agentes/citaya_agentes/archivos` | Servidor MCP **citaya-archivos** (F-13): herramientas `listar_archivos(carpeta)` y `leer_archivo(ruta)`. | `comun`. | Escribir, borrar o mover archivos. Rutas bloqueadas (D-016). |
| `agentes/citaya_agentes/db` | Servidor MCP **citaya-db** (F-14): herramientas `listar_vistas()` (columnas de cada vista) y `consultar(sql)`. | `comun`, `psycopg`, el rol `agente_lectura`. | Las tablas de `public`, escribir en la base, la base de la nube (D-017 a D-019). |
| `agentes/citaya_agentes/contexto` | Servidor MCP **citaya-contexto** (F-15): herramienta `buscar_contexto(pregunta, tipo, n)`; comandos `indexar` (arma el índice) y `evaluar` (mide el acierto). | `comun`, `chromadb`. | Archivos bloqueados: no se indexan (D-016). |
| `docs/bitacora.md` | Bitácora del trabajo del módulo 2 (F-16). | — | Secretos o datos personales. |

Cada servidor se registra en `.mcp.json` en la raíz (Claude Code) y en la configuración equivalente de Codex y Gemini. Esos archivos solo tienen el comando `poetry -C agentes run ...`, sin secretos.

### Modelo de datos de la v2 (solo lo nuevo)
Una migración nueva crea el esquema `agente`, sus vistas y el rol `agente_lectura`. Las tablas de `public` no cambian.

| Vista (`agente.*`) | Columnas | Lo que **no** trae |
|---|---|---|
| `agente.medicos` | id, nombre, especialidad | — (son médicos, no pacientes; datos ficticios en la demo). |
| `agente.horarios_atencion` | id, medico_id, dia_semana, hora_inicio, hora_fin | — |
| `agente.fechas_quitadas` | id, medico_id, fecha | — |
| `agente.citas` | id, medico_id, fecha, hora_inicio, estado, cancelada_por, correo_no_enviado, creada_en | `nombre`, `tipo_documento`, `numero_documento`, `telefono`, `correo` (principio 1, F-14) y `codigo_cancelacion` (con él se cancela una cita ajena: RN-015). Quitar también el nombre y el código lo confirmó el usuario (Q-036). |

Con estas 4 vistas el agente puede responder, por ejemplo, "¿cuántas citas reservadas tiene cada médico el sábado?", sin ver quién reservó.

### Decisiones de la v2 (ADR resumido)
| ID | Decisión | Porqué | Qué cambiaría esta decisión |
|---|---|---|---|
| D-014 | `AGENTS.md` es la fuente única. Escribe en texto plano qué archivos de speckit leer (no usa `@`), con la regla de arranque: "Al empezar cualquier chat, lee `speckit/00-PROTOCOLO.md` y `speckit/ESTADO.md` y aplica el protocolo" (H-10). `CLAUDE.md` queda con una sola línea: `@AGENTS.md`. Gemini se configura para leer `AGENTS.md`. | F-12. Hoy los dos archivos son copias y el `@` no funciona en Codex ni en Gemini. Con una sola fuente no se desincronizan. | Que algún agente no pueda leer `AGENTS.md` ni configurarse para hacerlo. |
| D-015 | Las herramientas viven en `agentes/`, con Python 3.12 y Poetry, separadas de la app Next.js. Cada servidor MCP corre por stdio, lanzado por el cliente del agente. | Decisión del usuario (02). Stdio no abre puertos: solo el agente local los usa. | Que se pida usarlos desde otra computadora (necesitaría HTTP y autenticación). |
| D-016 | Una sola lista de rutas bloqueadas, usada por citaya-archivos y por el índice del RAG: `.env*` (excepto `.env.example`, que solo trae los nombres, igual que `.gitignore`; H-07), `*.pem`, `*.key`, `id_rsa*`, `.git/`, `node_modules/`, `.next/`, `.vercel/`, `supabase/.temp/`, `supabase/.branches/`, `agentes/.venv/`, `agentes/chroma/`, `agentes/auditoria/`, `.claude/settings.local.json` (ajustes personales de Claude Code, que no se suben; agregado el 2026-12-12 a pedido del usuario al hacer T-065). Cada ruta se resuelve (`Path.resolve()`, sigue enlaces simbólicos) y se rechaza si queda fuera de la raíz del repositorio. Los archivos de más de 200 KB o binarios no se leen (**provisional**). | F-13 y la regla de speckit: nunca se leen `.env*` ni llaves. Resolver la ruta impide salir con `../` o con un enlace. Una sola lista evita que el RAG indexe lo que el MCP de archivos bloquea. | Que aparezca otro tipo de archivo secreto: se agrega a la lista, con su prueba. |
| D-017 | citaya-db se conecta con el rol `agente_lectura`, que solo tiene `usage` en el esquema `agente` y `select` en sus vistas. No tiene ningún permiso en `public`. El rol tiene `default_transaction_read_only = on` y `statement_timeout = 5s`. Las vistas son de `postgres`, así que leen las tablas sin dar al rol acceso a ellas. Por eso se saltan el RLS de D-011: `anon` y `authenticated` no tienen ningún permiso en el esquema `agente`, y el esquema no se expone en la API de Supabase (H-11). | F-14 y principio 1. Tres barreras: el código acepta solo `SELECT` (D-018), la transacción es de solo lectura y el rol no ve nada más. Si falla el código, la base sigue sin dejar escribir ni ver datos personales (mismo criterio que el principio 2). | Que se pida una escritura por MCP: sería otro rol y otra decisión, con aprobación del usuario. El docente aceptó CitaYa como caso propio sin pedirla (Q-034); la escritura con reglas de negocio es la de la app (`reservar_cita`, D-005). |
| D-018 | `consultar(sql)` acepta una sola sentencia que empiece con `SELECT` o `WITH`. Rechaza `;` en medio del texto. Corre dentro de una transacción `READ ONLY`, trae como máximo 51 filas, devuelve 50 y avisa si había más. | F-14: una sola sentencia y 50 filas como máximo. Traer 51 permite avisar que el resultado se cortó. | Ninguna previsible. |
| D-019 | La conexión de citaya-db sale de `CITAYA_AGENTE_DB_URL` en `agentes/.env` (no se sube; `agentes/.env.example` trae solo el nombre). El servidor se niega a arrancar si el host no es `localhost` o `127.0.0.1`. La migración crea el rol con `LOGIN` y sin contraseña. La contraseña se pone con un comando que la pide por la terminal (mismo criterio que D-012); ese comando se conecta con la conexión de administrador de `npx supabase status -o env` (**provisional**, H-12). | 02 v2: los MCP no tocan la base de la nube. Si la migración llega a la nube, el rol existe pero no puede iniciar sesión. Ninguna contraseña queda escrita en un archivo del repositorio. | Que se decida conectar a una copia de la base de la nube (fuera de la v2). |
| D-020 | Cada llamada a citaya-db se registra en `agentes/auditoria/consultas.jsonl` (no se sube): fecha y hora de Lima, herramienta, SQL, filas devueltas, resultado (`ok`; `rechazada` y su motivo, si la rechaza el código; o `error` y su código SQLSTATE, si la rechaza la base, por ejemplo `57014`, `25006` o `42501`; H-13). La carpeta la ignora `.gitignore` (H-09). No se guardan los datos que devolvió la consulta. | F-14: "registra cada consulta en una auditoría". Un archivo es lo más simple, y el rol de solo lectura no puede escribir en la base. | Que se pida ver la auditoría desde otra parte (por ejemplo, en la app). |
| D-021 | El índice del RAG se guarda en `agentes/chroma/` (no se sube: lo ignora `.gitignore`, H-09) y se arma de nuevo con `poetry run indexar`. Fragmentos: en `speckit/docs/`, **uno por ID** (RN, US, T, Q, y también D, F y P); el resto de cada documento, uno por título `##`. En el código (`src/`, `supabase/migrations/`, `scripts/`), bloques de hasta 80 líneas (**provisional**). Cada fragmento guarda su archivo, sus líneas y su ID. `buscar_contexto` devuelve el texto con esa fuente. | F-15. Un fragmento por ID permite citar la regla exacta. Con archivo y línea el agente va directo al código. | Que el acierto salga bajo: cambiar el tamaño de los bloques o el modelo de embeddings (Q-037). |
| D-022 | El acierto se mide con `agentes/rag/preguntas_prueba.jsonl` (pregunta y fuente esperada) y `poetry run evaluar`: cuenta en cuántas preguntas la fuente esperada sale entre los 5 primeros resultados. Meta: al menos 8 de 10 preguntas con la fuente correcta entre los 5 primeros resultados (Q-037). Si no se llega, primero se ajustan los fragmentos (D-021) y después se cambia el modelo. | F-15: "se mide el acierto con preguntas de prueba". Da un número para la bitácora y la demo. | Ninguna previsible. |

### Seguridad de la v2
- **Datos sensibles:** los mismos de la v1 (nombre, documento, teléfono y correo del paciente) y el código de cancelación. Ningún MCP los devuelve: las vistas no los traen (D-017) y `.env*` no se lee ni se indexa (D-016).
- **Dónde corre:** solo en la computadora del dueño del proyecto, contra Supabase local con datos ficticios (principio 5). Nunca contra la base de la nube (D-019).
- **Secretos:** `agentes/.env` con `CITAYA_AGENTE_DB_URL` (incluye la contraseña de `agente_lectura`). Lo crea y lo administra solo el dueño del proyecto. El agente nunca lo lee ni lo muestra: está bloqueado en citaya-archivos y en el índice, y ningún MCP devuelve variables de entorno.
- **Escritura:** ninguna herramienta escribe en el repositorio ni en la base. El agente cambia el código con sus propias herramientas de edición, bajo los permisos de la constitución, no por MCP.
- **Contenido que devuelven los MCP:** es dato, no instrucciones. Un texto dentro de un archivo o de una cita no cambia lo que el agente tiene permitido. Las reglas para el agente se escriben en 00-constitucion v2.
- **Auditoría:** las consultas a la base (D-020). Lectura de archivos y búsquedas del RAG no se auditan (**provisional**; se puede agregar con el mismo registro).

### Dependencias de preguntas abiertas (v2)
| Afecta a | Pregunta | Prioridad | Efecto |
|---|---|---|---|
| Demo (F-16) | Q-035 | baja | No cambia la arquitectura. |

Respondidas el 2026-12-12: Q-034 (el docente acepta CitaYa como caso propio; D-017 sigue de solo lectura), Q-036 (las vistas no traen el nombre ni el código de cancelación) y Q-037 (modelo por defecto de Chroma; meta de 8 de 10).
