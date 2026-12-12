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
- **Lo que queda abierto:** Q-002, sobre la Ley 29733 de protección de datos. Antes de usarla con pacientes reales hace falta el aviso legal; por eso hoy solo hay un aviso de demostración.

## Si algo falla

- **La página da error 500:** Supabase está pausado. Reactívalo; tarda unos minutos.
- **No llega el correo:** la acción se guarda igual y la agenda lo marca como "correo no enviado". Úsalo para mostrar RN-022.
- **Sin internet:** se puede correr todo en local con `npx supabase start` y `npm run dev`.
