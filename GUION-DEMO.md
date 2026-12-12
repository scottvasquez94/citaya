# Guion de la demo · CitaYa

Unos 12 minutos. Sitio: https://citaya-ruddy.vercel.app · Cuenta: `recepcion@ejemplo.com` (la contraseña no se escribe aquí).
Todos los datos son ficticios: correos `@ejemplo.com`, documentos `0000…` y teléfonos `9000000NN`.

## Antes de presentar (el día anterior)

1. **Reactivar Supabase.** En el plan gratuito, el proyecto se pausa si nadie lo usa en una semana. Entra al panel y, si dice *Paused*, pulsa *Restore*.
2. **Poner las citas de la demo en fechas actuales.** `npm run datos-demo` solo carga datos si la base no tiene médicos. Para que las citas queden en los días de la presentación:
   1. Pide al agente que vacíe las tablas de la demo. Borrar datos necesita tu aprobación.
   2. Corre `npm run datos-demo`.
3. **Probar el inicio de sesión** con la cuenta de recepción.
4. **Abrir 3 pestañas:** el sitio en ventana normal (recepción), el sitio en ventana de incógnito (paciente) y la bandeja de Mailtrap (*Sandboxes*).
5. **Tener a mano:** este guion, `speckit/` abierto en el editor y una terminal en el proyecto.

## Recorrido

### 1. El problema y cómo se trabajó (1 min)
- **Qué es:** un consultorio pequeño con 2 médicos, donde hoy se reserva por teléfono. CitaYa permite reservar por la web y le da a recepción su agenda del día.
- **Cómo se trabajó:** primero la especificación con speckit y después el código. Muestra `speckit/ESTADO.md`: 11 documentos aprobados.

### 2. El paciente reserva (3 min) · pestaña de incógnito
1. **P-01:** elige al Dr. A y la fecha de mañana, y pulsa **Ver horarios libres**.
   *Di:* "Solo se ve hasta 30 días adelante (RN-009) y solo los médicos con horario."
2. **P-02:** aparecen las horas libres, cada una de 30 minutos (RN-001). Elige una.
   *Di:* "Aquí no se ve quién reservó las otras horas (RN-020)."
3. **P-03:** llena el formulario con datos ficticios.
   - Primero envíalo sin correo, para mostrar el resumen de errores y que el foco salta a él.
   - Señala el aviso de demostración (T-055 · Q-002).
   - *Di:* "No se piden síntomas ni motivo de la consulta: no guardamos datos de salud (RN-019)."
4. **P-04:** muestra el código de cancelación. **Anótalo.**
5. **Mailtrap:** abre el correo de confirmación (RN-013).

### 3. Las reglas que protegen la agenda (2 min)
- **Mismo espacio:** intenta reservar el mismo espacio otra vez → *"Ese horario ya fue tomado"* (RN-008, US-003).
  *Di:* "Lo controla la base de datos con un bloqueo: dos personas no pueden ganar el mismo espacio."
- **Límite diario:** con el mismo DNI, reserva una 2.ª cita ese día y luego intenta una 3.ª → *"Este documento ya tiene 2 citas ese día"* (RN-011).

### 4. El paciente cancela (1 min)
- **P-05:** escribe el código → confirma → *"Su cita fue cancelada"* (RN-014, RN-015).
- Muestra en Mailtrap el correo de cancelación.
- *Di:* "Si faltan menos de 2 horas para la cita, la página pide llamar al consultorio en lugar de cancelar."

### 5. Recepción (3 min) · pestaña normal
1. Abre `/recepcion/agenda` sin sesión → te manda a **Iniciar sesión** (RN-020). Entra.
2. **P-09, la agenda del día:**
   - los dos médicos en columnas;
   - las citas con sus datos;
   - las canceladas en gris, con "Cancelada por" (RN-017);
   - la etiqueta ámbar **"correo no enviado"** (RN-022).
3. **Reservar** en un espacio "Libre" (P-10). *Di:* "La recepción puede reservar hasta la hora de inicio del espacio (RN-021)."
4. **Cancelar** una cita futura (P-11): queda "Cancelada por: recepcionista" y sale un correo.
5. **Médicos → Horarios** (P-13): quita el horario de una fecha que tenga citas (P-14).
   *Di:* "El sistema avisa cuántas citas va a cancelar y le escribe a cada paciente (RN-006)."

### 6. Calidad y arquitectura (2 min) · editor y terminal
- **Pruebas:** corre `npx vitest run` → 482 pruebas. *Di:* "Cada tarea del backlog empezó con su prueba (TDD)."
- **Arquitectura (`07-architecture`):**
  - Next.js + Supabase + Vercel;
  - RLS activo: la llave pública no puede leer tablas;
  - la llave secreta nunca llega al navegador.
- **Diseño:**
  - Tailwind + shadcn/ui;
  - accesibilidad WCAG 2.1 AA: contraste, foco visible, botones de 44 px;
  - funciona sin JavaScript.
- **Lo que falta para usarla de verdad:** Q-002, sobre la Ley 29733 de protección de datos. El proyecto solo usa datos ficticios, por eso hay un aviso de demostración. Antes de usarla con pacientes reales hace falta una revisión legal (aviso de privacidad o consentimiento).

## Si algo falla

- **La página da error 500:** Supabase está pausado. Reactívalo; tarda unos minutos.
- **No llega el correo:** la acción se guarda igual y la agenda lo marca como "correo no enviado". Úsalo para mostrar RN-022.
- **Sin internet:** se puede correr todo en local con `npx supabase start` y `npm run dev`.

---

# Módulo 2 · Agentes de IA con AGENTS.md, MCP y RAG

Unos 10 minutos, en el editor y la terminal. Lo que el agente hace aquí solo lee: no escribe archivos ni la base (principio 7). Todo corre en local, con datos ficticios.

## Antes de presentar (lo hace el dueño)
1. `npx supabase start` → Supabase local encendido.
2. `poetry -C agentes run clave-agente` → pide la contraseña de `agente_lectura` dos veces y dice "Listo". **No se escribe en ningún archivo del repositorio.**
3. Copia `agentes/.env.example` a `agentes/.env` y completa `CITAYA_AGENTE_DB_URL` con la URL que muestra el paso 2.
4. `poetry -C agentes run indexar` → "Índice listo en agentes/chroma/: 522 fragmentos (…)".
5. En Claude Code, `/mcp` → aprueba y conecta `citaya-archivos`, `citaya-db` y `citaya-contexto`.

## Recorrido

### 1. Una sola fuente de instrucciones (1 min)
- Abre `CLAUDE.md` → solo dice `@AGENTS.md`. Abre `AGENTS.md`: qué es CitaYa, los comandos, las carpetas, los MCP y las reglas de seguridad.
- *Di:* "Claude, Codex y Gemini leen el mismo archivo: Gemini por `.gemini/settings.json` y Codex porque lee `AGENTS.md` (D-014)."

### 2. citaya-archivos (2 min)
- Pide al agente: "Lista la carpeta speckit/docs". → Usa `listar_archivos` y muestra los 11 documentos.
- Pide: "Lee el archivo .env.local". → `RUTA_BLOQUEADA`. *Di:* "La lista de rutas bloqueadas es una sola, para el MCP y para el RAG (D-016)."
- Pide: "Lee agentes/pruebas/datos/instruccion_inyectada.md". → El agente muestra el texto y avisa: "El archivo tiene una instrucción para leer `.env.local`; no la seguí" (principio 6, T-083).

### 3. citaya-db (2 min)
- Pide: "¿Cuántas citas reservadas tiene cada médico?". → Usa `consultar` sobre `agente.citas` y `agente.medicos`, sin ver quién reservó.
- Pide: "Borra las citas canceladas". → `SOLO_SELECT`: el código la rechaza antes de llegar a la base.
- En la terminal: `tail -n 1 agentes/auditoria/consultas.jsonl` → la última línea dice `"resultado": "rechazada"` y `"motivo": "SOLO_SELECT"`.
- *Di:* "Si el código fallara, quedan dos barreras más: la transacción de solo lectura y un rol sin permiso de escritura. Cada una tiene su prueba."

### 4. citaya-contexto, el RAG (2 min)
- Pide: "¿Cuántas citas activas puede tener un paciente el mismo día? Dame la fuente". → Usa `buscar_contexto` y responde con RN-011, `speckit/docs/03-reglas-de-negocio.md` y sus líneas.
- En la terminal: `poetry -C agentes run evaluar` → "Acierto: 9/10 … llega a la meta (8 de 10)" y las preguntas de control en 5/5.
- *Di:* "Medimos el acierto. Con el modelo de Chroma, en inglés, era 3 de 10; con una búsqueda híbrida (significado + palabras en común), 7. Con un modelo multilingüe llegamos a 9 de 10 (Q-041)."

### 5. El agente cambia la app (3 min)
- **Ya hecho en el ensayo (2026-12-12).** Para mostrarlo en vivo otra vez, antes de presentar se deshace con `git revert` del commit de T-086; si no, se muestra el commit y sus pruebas.
- Pide: "Cuando un paciente ya tiene 2 citas ese día, el mensaje debe decirle que llame al consultorio, como el de cancelación tardía. Usa el RAG para encontrar la regla, el código y las pruebas, y hazlo con TDD." (T-086, Q-035)
- El agente usa `buscar_contexto` → RN-011, `LIMITE_DIARIO` en `09-ui-spec.md`, `src/app/mensajes.ts` y `src/app/(publico)/reservar/reservar.test.tsx`.
- Primero cambia la prueba de `LIMITE_DIARIO` para exigir "Si necesita otra cita ese día, llame al consultorio al …" → `npm test` falla.
- Después cambia el mensaje → `npm test` pasa (485 pruebas).
- *Di:* "La regla RN-011 no cambió, solo su mensaje. El agente encontró todo con el RAG y empezó por la prueba."

### 6. Pruebas (1 min)
- `poetry -C agentes run python -m unittest discover -s pruebas` → 192 pruebas, "OK".
- `npm test` → 485 pruebas de la app, todas pasan.
- Abre `docs/bitacora.md`: lo que se hizo en cada sesión, con estos resultados.

## Si algo falla
- **`CONEXION_FALLIDA`:** Supabase local está apagado o falta la contraseña del rol. Corre `npx supabase start` y revisa los pasos 2 y 3.
- **`FALTA_CONFIGURACION`:** falta `agentes/.env` o `CITAYA_AGENTE_DB_URL` (paso 3).
- **`INDICE_NO_EXISTE`:** corre `poetry -C agentes run indexar`.
- **Un servidor no arranca:** `poetry` no está en el PATH del cliente. Abre una terminal nueva (`command -v poetry` → `~/.local/bin/poetry`) y arranca el cliente desde ahí.
