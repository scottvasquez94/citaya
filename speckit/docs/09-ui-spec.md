# 09 · Especificación de pantallas
Estado: APROBADO (2026-12-11, por el usuario)

Origen: el usuario definió los dispositivos, la accesibilidad y los datos del médico (Q-024) y del documento (Q-019, Q-026) el 2026-12-11. El agente propuso el orden de las pantallas, la navegación y los textos. Estas propuestas no cambian ninguna regla y se pueden ajustar sin tocar 03.
Los ejemplos usan nombres y datos ficticios (principio 5). Fechas de ejemplo: diciembre de 2026 (viernes 11/12 = hoy, lunes 14/12).

## Criterios generales

### Dispositivos
- **Páginas públicas (paciente), P-01 a P-07:** pensadas primero para celular. Se usan desde 320 px de ancho, sin desplazamiento horizontal, y se ven bien en computadora.
- **Pantallas de la recepcionista, P-08 a P-14:** pensadas para computadora, desde 1024 px de ancho. En tablet o en pantallas angostas la agenda se desplaza en horizontal; no se rediseña para celular.
- Las pantallas se generan en el servidor con Next.js (React Server Components y Server Actions; 07, D-001). Los formularios funcionan sin JavaScript. Con JavaScript, el botón se desactiva al enviar. Si eso no corre, la base de datos igual impide la cita doble (D-004).

### Accesibilidad: WCAG 2.1, nivel AA
- **Contraste:** al menos 4.5:1 en el texto y 3:1 en los bordes de campos, los botones y el indicador de foco.
- **Teclado:** todo se usa con el teclado (Tab, Enter y Espacio) en un orden lógico. El foco siempre se ve. Hay un enlace "Saltar al contenido" al inicio de cada página.
- **Formularios:** cada campo tiene una etiqueta `<label>` visible. Los obligatorios dicen "(obligatorio)" en texto, no solo con un asterisco. Si hay errores, se muestra un resumen arriba que recibe el foco y enlaza a cada campo; cada campo con error tiene su mensaje junto a él (`aria-describedby`, `aria-invalid`).
- **No solo con color:** una cita cancelada se ve en gris y además dice "Cancelada por: paciente". La marca de correo no enviado tiene texto, no solo un ícono.
- **Lectores de pantalla:** idioma `lang="es-PE"`; un `<h1>` por página; la agenda es una tabla con encabezados (`<th scope>`); los mensajes de resultado (por ejemplo, "Cita reservada") van en una región `role="status"`.
- **Tamaño y zoom:** el contenido se lee con zoom al 200 % sin perder información. En celular, los botones y los espacios horarios miden al menos 44 × 44 px.
- **Formatos:** las horas en formato de 24 horas ("9:00", "14:30") y las fechas con el día de la semana ("lunes 14/12/2026"), en hora de Lima (07).

### Estados comunes
- **Cargando:** como las páginas se generan en el servidor, la carga la muestra el navegador. Al enviar un formulario, el botón se desactiva y su texto cambia (por ejemplo, "Reservando…") para que no se envíe dos veces.
- **Error inesperado (500):** página "Algo salió mal. Intente de nuevo en unos minutos. Si sigue pasando, llame al consultorio al <TELEFONO_CONSULTORIO>" (Q-027). No muestra detalles técnicos ni datos del paciente (07, seguridad).
- **Página no encontrada (404):** "No encontramos esta página." Incluye un enlace al inicio.
- **Formulario expirado (CSRF, 403):** "La página expiró. Vuelva a cargarla e intente de nuevo."
- **Sin sesión:** cualquier pantalla de la recepcionista lleva a P-08 con el mensaje "Inicie sesión para continuar" (RN-020). No se muestra ningún dato antes.

### Navegación
- **Pública:** encabezado con "CitaYa", "Reservar cita" (P-01) y "Cancelar mi cita" (P-05).
- **Recepcionista:** encabezado con "Agenda" (P-09), "Médicos" (P-12), el nombre de usuario y "Cerrar sesión". Después de iniciar sesión, se abre la agenda de hoy.

## Catálogo de mensajes de error
Las funciones de `reglas.ts` y `servicios.ts` (07, D-010) devuelven un código de error. La pantalla muestra el texto correspondiente. Los textos hablan de "usted" y nunca muestran el documento, el teléfono ni el correo de otra persona.

| Código | Regla | Texto para el usuario |
|---|---|---|
| `ESPACIO_TOMADO` | RN-008 | "Ese horario ya fue tomado. Elija otro." |
| `ESPACIO_NO_DISPONIBLE` | RN-007, RN-009 | "Ese horario ya no está disponible. Elija otro." |
| `ANTICIPACION_INSUFICIENTE` | RN-010 | "Por la web, las citas se reservan con al menos 1 hora de anticipación. Elija otro horario o llame al consultorio." |
| `ESPACIO_INICIADO` | RN-021 | "Ese horario ya empezó. No se puede reservar." |
| `LIMITE_DIARIO` | RN-011 | "Este documento ya tiene 2 citas ese día. No se puede reservar una tercera." Por la web (P-03) agrega: "Si necesita otra cita ese día, llame al consultorio al <TELEFONO_CONSULTORIO>." (Q-035, T-086); en recepción (P-10), no. |
| `DATO_OBLIGATORIO` | RN-012 | "Escriba su <campo>." (por ejemplo, "Escriba su correo.") |
| `DNI_INVALIDO` | RN-012 | "El DNI debe tener 8 números." |
| `CE_INVALIDO` | RN-012 | "El carné de extranjería debe tener de 9 a 12 letras o números." |
| `CORREO_INVALIDO` | RN-012 | "Escriba un correo válido, por ejemplo nombre@ejemplo.com." |
| `TELEFONO_INVALIDO` | RN-012 | "Escriba un teléfono de 7 a 15 números." (Q-027 respondida) |
| `NOMBRE_LONGITUD` | RN-012 | "El nombre debe tener de 2 a 100 caracteres." (Q-033) |
| `CODIGO_NO_VALIDO` | RN-015 | "El código no es válido. Revíselo o llame al consultorio." |
| `CITA_YA_CANCELADA` | RN-018 | "Esta cita ya fue cancelada." |
| `PLAZO_CANCELACION` | RN-014 | "Faltan menos de 2 horas para su cita. Para cancelarla, llame al consultorio al <TELEFONO_CONSULTORIO>." (Q-027) |
| `CITA_INICIADA` | RN-016 | "La cita ya empezó. No se puede cancelar." |
| `HORARIO_FUERA_DEL_CONSULTORIO` | RN-002 | "El horario debe estar de lunes a sábado, entre las 8:00 y las 18:00." |
| `HORARIO_NO_MEDIA_HORA` | RN-003 | "El horario debe empezar y terminar en hora exacta o media hora (:00 o :30)." |
| `HORARIO_INICIO_MAYOR` | RN-001 | "La hora de fin debe ser posterior a la de inicio." |
| `HORARIO_CRUZADO` | RN-004 | "Se cruza con otro horario de <médico> el <día>: <inicio> a <fin>." |
| `FECHA_PASADA` | RN-005 | "No se puede quitar el horario de una fecha que ya pasó." |
| `FECHA_YA_QUITADA` | RN-005 | "El horario de <médico> ya fue quitado ese día." |
| `MEDICO_NO_ATIENDE` | RN-005 | "<médico> no atiende ese día." (Q-031) |
| `MEDICO_NOMBRE_OBLIGATORIO` | US-009 | "Escriba el nombre del médico." |
| `MEDICO_NOMBRE_LONGITUD` | US-009 | "El nombre debe tener de 2 a 100 caracteres." (Q-030) |
| `MEDICO_ESPECIALIDAD_LARGA` | US-009 | "La especialidad puede tener hasta 60 caracteres." (Q-030) |
| `LOGIN_INVALIDO` | US-005 | "Usuario o contraseña incorrectos." (no dice cuál de los dos falló) |

---

## Paciente (páginas públicas, sin sesión)

## Pantalla: P-01 · Elegir médico y fecha
- **Para qué:** el paciente elige con qué médico y en qué fecha quiere ver los espacios libres. Es la página de inicio.
- **Historias:** US-001
- **Estados:**
  - **Vacío:** si ningún médico tiene horario de atención: "Todavía no hay horarios para reservar. Llame al consultorio al <TELEFONO_CONSULTORIO>." (Q-027). Solo aparecen los médicos con al menos un horario (US-009).
  - **Cargando:** el del navegador.
  - **Con datos:** lista de médicos, cada uno con su nombre y su especialidad si la tiene (Q-024), y el campo de fecha. Botón "Ver horarios libres", que lleva a P-02.
  - **Error:** si falta el médico o la fecha, se muestra un mensaje junto al campo.
- **Campos:**
  - Médico · opción única (botones de radio con nombre y especialidad) · obligatorio · debe ser un médico con horario.
  - Fecha · fecha (`<input type="date">`) · obligatorio · desde hoy hasta hoy + 30 días (RN-009). Valor inicial: hoy.
- **Mensajes de error:** `ESPACIO_NO_DISPONIBLE` si la fecha queda fuera del plazo. Si falta el médico o la fecha: "Elija un médico." o "Elija una fecha."
- **Accesibilidad:** los médicos se agrupan en un `<fieldset>` con la leyenda "Médico". El campo de fecha indica el rango en texto: "Puede reservar hasta el domingo 10/01/2027".

## Pantalla: P-02 · Espacios libres
- **Para qué:** mostrar los espacios libres de 30 minutos del médico en la fecha elegida, sin datos de quién reservó (RN-020).
- **Historias:** US-001, US-003
- **Estados:**
  - **Vacío, el médico no atiende ese día o se quitó su horario:** "El Dr. A no atiende el lunes 21/12. Pruebe con otra fecha." (contraejemplo de US-001).
  - **Vacío, todos los espacios están tomados o falta menos de 1 hora para ellos:** "No quedan horarios libres el lunes 14/12. Pruebe con otra fecha."
  - **Vacío, la fecha está fuera de los 30 días:** "Solo se puede reservar hasta el <fecha>." No se muestran espacios (RN-009).
  - **Cargando:** el del navegador.
  - **Con datos:** el encabezado dice "Dr. A · Medicina general · lunes 14/12/2026", seguido de una cuadrícula de botones de hora (8:00, 8:30, 9:30…). Solo aparecen los espacios libres que empiezan dentro de 1 hora o más (RN-010). Hay enlaces "Día anterior", "Día siguiente" y "Cambiar médico".
  - **Error:** si llega desde P-03 con `ESPACIO_TOMADO`, el mensaje aparece arriba en una región `role="alert"` y la lista ya no tiene ese espacio (US-003).
- **Campos:** ninguno. Cada hora es un enlace a P-03.
- **Mensajes de error:** `ESPACIO_TOMADO`, `ESPACIO_NO_DISPONIBLE`, `ANTICIPACION_INSUFICIENTE`.
- **Accesibilidad:** la cuadrícula es una lista (`<ul>`). Cada enlace tiene un texto completo para el lector de pantalla, por ejemplo "Reservar 9:30 con Dr. A, lunes 14/12". Los botones miden al menos 44 × 44 px.

## Pantalla: P-03 · Datos para reservar
- **Para qué:** el paciente escribe los datos de quien recibe la atención y confirma la reserva.
- **Historias:** US-002, US-003
- **Estados:**
  - **Vacío:** el formulario sin datos. Arriba hay un resumen de la cita: "Dr. A · lunes 14/12/2026 · 9:00".
  - **Cargando:** después de pulsar "Reservar cita", el botón se desactiva y dice "Reservando…".
  - **Con datos:** si hay errores de validación, se conservan los datos ya escritos.
  - **Error:** se muestra un resumen de errores arriba. Si el código es `ESPACIO_TOMADO`, `ESPACIO_NO_DISPONIBLE` o `ANTICIPACION_INSUFICIENTE`, se vuelve a P-02 con el mensaje (US-003). Si es `LIMITE_DIARIO`, el usuario se queda en P-03 con el mensaje.
- **Campos:**
  - Nombre completo · texto · obligatorio · de 2 a 100 caracteres.
  - Tipo de documento · opción única (DNI / Carné de extranjería) · obligatorio · valor inicial DNI (Q-019).
  - Número de documento · texto · obligatorio · DNI: exactamente 8 números; CE: de 9 a 12 letras o números. Se quitan los espacios y las letras se pasan a mayúsculas (RN-012).
  - Teléfono · texto (`type="tel"`) · obligatorio · de 7 a 15 números; se aceptan espacios y el signo "+" al inicio (Q-027 respondida, 07 D-013).
  - Correo · correo (`type="email"`) · obligatorio · formato de correo válido.
  - No hay campos de motivo de consulta, síntomas ni otros datos de salud (RN-019).
  - Aviso de privacidad o casilla de consentimiento: **pendiente de Q-002 (alta)**. Se reserva un espacio en el formulario, justo antes del botón. Mientras sea una demo, ahí se muestra: "Esta es una demostración. No ingrese datos reales." (T-055, versión demo; 2026-12-11).
- **Texto de ayuda:** "Escriba los datos de la persona que recibirá la atención. Si la cita es para un menor, use su documento." (RN-012)
- **Mensajes de error:** `DATO_OBLIGATORIO`, `NOMBRE_LONGITUD`, `DNI_INVALIDO`, `CE_INVALIDO`, `TELEFONO_INVALIDO`, `CORREO_INVALIDO`, `LIMITE_DIARIO`, `ESPACIO_TOMADO`, `ESPACIO_NO_DISPONIBLE`, `ANTICIPACION_INSUFICIENTE`.
- **Accesibilidad:** cada campo tiene su `<label>` y un `autocomplete` adecuado (`name`, `tel`, `email`). El tipo de documento es un `<fieldset>`. El número de documento usa `inputmode="numeric"` cuando el tipo es DNI. Si hay errores, el foco va al resumen de errores.

## Pantalla: P-04 · Cita reservada
- **Para qué:** confirmar la reserva y mostrar el código de cancelación (RN-013).
- **Historias:** US-002, US-012
- **Estados:**
  - **Con datos:** título "Su cita está reservada". Muestra el médico, la fecha, la hora y el código de cancelación en letra grande y con espacios para leerlo mejor (por ejemplo, "K7MQ 2XPA"). Debajo: "Guarde este código. Lo necesita para cancelar la cita por la web. También se lo enviamos a <correo de quien reservó>." Hay un enlace "Reservar otra cita".
  - **Error, el correo no se envió (RN-022):** se muestra la misma información, pero el texto del correo cambia a "No pudimos enviarle el correo de confirmación. Anote su código; el consultorio se comunicará con usted." La cita y el código se muestran igual.
  - **Vacío o cargando:** no aplica. A esta pantalla solo se llega después de reservar.
- **Campos:** ninguno.
- **Mensajes de error:** ninguno propio. Si alguien recarga la página, no se vuelve a reservar: la reserva se envía con POST y luego redirige a esta página (patrón POST → redirección → GET), y el código se muestra solo a quien reservó, en esa sesión del navegador.
- **Accesibilidad:** el título "Su cita está reservada" va en una región `role="status"`. El código se lee carácter por carácter con un texto alternativo (por ejemplo, "K, 7, M, Q, 2, X, P, A").

## Pantalla: P-05 · Cancelar mi cita: ingresar código
- **Para qué:** el paciente escribe su código para encontrar su cita.
- **Historias:** US-004
- **Estados:**
  - **Vacío:** el campo del código y el botón "Buscar mi cita". Debajo: "¿Perdió su código? Llame al consultorio al <TELEFONO_CONSULTORIO>." (Q-010, Q-027).
  - **Cargando:** el del navegador.
  - **Con datos:** si el código es válido, lleva a P-06.
  - **Error:** el mensaje se muestra junto al campo, sin decir si el código existe para otra cita (RN-015).
- **Campos:** Código de cancelación · texto · obligatorio · 8 caracteres. No distingue mayúsculas de minúsculas y se quitan los espacios y los guiones (07, D-009).
- **Mensajes de error:** `CODIGO_NO_VALIDO`, `CITA_YA_CANCELADA`, `DATO_OBLIGATORIO`.
- **Accesibilidad:** el campo usa `autocomplete="off"` y `autocapitalize="characters"`. El error se anuncia con `aria-describedby`.

## Pantalla: P-06 · Cancelar mi cita: confirmar
- **Para qué:** mostrar la cita del código y pedir la confirmación antes de cancelarla.
- **Historias:** US-004
- **Estados:**
  - **Con datos:** muestra el médico, la fecha, la hora y el nombre del paciente. No muestra el documento, el teléfono ni el correo. Botones: "Sí, cancelar mi cita" y "No, volver".
  - **Error, faltan menos de 2 horas (RN-014):** no hay botón para cancelar. Se muestra `PLAZO_CANCELACION` con el teléfono del consultorio. La misma comprobación se repite al confirmar, por si el plazo vence mientras la página está abierta.
  - **Cargando:** después de pulsar, el botón dice "Cancelando…".
  - **Vacío:** no aplica. Sin un código válido, el usuario vuelve a P-05.
- **Campos:** ninguno. El código viaja en el formulario y se vuelve a validar al confirmar.
- **Mensajes de error:** `PLAZO_CANCELACION`, `CITA_YA_CANCELADA`, `CODIGO_NO_VALIDO`.
- **Accesibilidad:** el botón para cancelar se distingue del botón para volver por su texto, no solo por su color.

## Pantalla: P-07 · Cita cancelada
- **Para qué:** confirmar la cancelación.
- **Historias:** US-004, US-012
- **Estados:**
  - **Con datos:** "Su cita del lunes 14/12/2026 a las 9:00 con el Dr. A fue cancelada. Le enviamos un correo de confirmación." Hay un enlace "Reservar otra cita".
  - **Error, el correo no se envió (RN-022):** se muestra "Su cita fue cancelada", sin la frase del correo.
- **Campos:** ninguno.
- **Mensajes de error:** ninguno propio.
- **Accesibilidad:** el mensaje va en una región `role="status"`.

---

## Recepcionista (con sesión)

## Pantalla: P-08 · Iniciar sesión
- **Para qué:** la recepcionista entra al sistema (F-06).
- **Historias:** US-005
- **Estados:**
  - **Vacío:** los campos de usuario y contraseña, y el botón "Iniciar sesión".
  - **Cargando:** el del navegador.
  - **Con datos:** si los datos son correctos, lleva a P-09 con la agenda de hoy o a la página que la recepcionista intentaba abrir.
  - **Error:** `LOGIN_INVALIDO` arriba. El campo de usuario conserva lo escrito y la contraseña se borra.
- **Campos:**
  - Usuario · texto · obligatorio.
  - Contraseña · contraseña · obligatorio.
- **Mensajes de error:** `LOGIN_INVALIDO`. Con "Sin sesión" (sección de estados comunes): "Inicie sesión para continuar".
- **Accesibilidad:** `autocomplete="username"` y `autocomplete="current-password"`. No hay enlace "Olvidé mi contraseña", porque la cuenta se maneja con un comando (D-012).

## Pantalla: P-09 · Agenda del día
- **Para qué:** ver las citas de un día de todos los médicos, y desde ahí reservar o cancelar.
- **Historias:** US-006, US-007, US-008, US-012
- **Estados:**
  - **Vacío, nadie atiende ese día (por ejemplo, un domingo):** "Ningún médico atiende el <fecha>."
  - **Vacío, hay horario pero no hay citas:** la tabla muestra todos los espacios como "Libre".
  - **Columna de un médico con el horario quitado ese día:** "Horario quitado este día". Sus citas canceladas por el sistema se siguen viendo en gris.
  - **Cargando:** el del navegador.
  - **Con datos:** una tabla con una fila por espacio de 30 minutos (de la primera hora de atención a la última de ese día) y una columna por médico (US-006). Cada celda tiene uno de estos estados:
    - **Libre:** dice "Libre" y tiene el enlace "Reservar", que lleva a P-10, solo si el espacio todavía no empezó (RN-021).
    - **Reservada:** nombre, tipo y número de documento, teléfono y correo, con el botón "Cancelar", que lleva a P-11, solo si la cita todavía no empezó (RN-016).
    - **Cancelada:** en gris, con el texto "Cancelada por: paciente / recepcionista / sistema" (RN-017). Si el espacio se volvió a reservar, la cita reservada se muestra primero y la cancelada debajo, más pequeña (contraejemplo de US-006).
    - **Correo no enviado:** marca "⚠ Correo no enviado: llamar al paciente" en la cita, tanto si está reservada como si está cancelada (RN-022).
    - Fuera del horario de ese médico: celda vacía con el texto "Sin horario".
  - **Arriba:** la fecha mostrada, "Día anterior", "Hoy", "Día siguiente" y un campo de fecha para ir a otro día. Debajo, el resumen del día: "Dr. A: 3 reservadas · Dra. B: 2 reservadas, 1 cancelada" y "2 con correo no enviado".
  - **Error:** después de una acción, el resultado (de éxito o de error) se muestra arriba en una región `role="status"` o `role="alert"`.
- **Campos:** Fecha · fecha · opcional · cualquier fecha; por defecto, hoy.
- **Mensajes de error:** los que vienen de P-10 y P-11. Éxito: "Cita reservada. Código: K7MQ 2XPA" o "Cita cancelada".
- **Accesibilidad:** es una tabla real (`<table>`) con `<caption>` ("Agenda del lunes 14/12/2026"), `<th scope="col">` para los médicos y `<th scope="row">` para las horas. El estado de cada cita se escribe en texto, no solo con colores. Con más de 2 médicos, la tabla se desplaza en horizontal y la columna de horas queda fija.

## Pantalla: P-10 · Reservar en nombre del paciente
- **Para qué:** la recepcionista reserva una cita para un paciente que llama o que está en la sala.
- **Historias:** US-007
- **Estados:** iguales a los de P-03, con estas diferencias:
  - Se llega desde un espacio "Libre" de P-09. Arriba se muestra el resumen de la cita: "Dra. B · martes 15/12/2026 · 11:00".
  - No aplica la anticipación de 1 hora (RN-021). Si el espacio ya empezó, se muestra `ESPACIO_INICIADO`.
  - **Con datos (éxito):** vuelve a P-09 con el mensaje "Cita reservada. Código: K7MQ 2XPA. Díctelo al paciente." Si el correo falló, se agrega "No se pudo enviar el correo" y la cita queda marcada (RN-022).
- **Campos:** los mismos de P-03 y con las mismas validaciones (RN-012). El aviso de privacidad o el consentimiento que pida Q-002 también puede aplicar aquí: pendiente. Mientras sea una demo, muestra el mismo aviso de demostración que P-03.
- **Mensajes de error:** `DATO_OBLIGATORIO`, `NOMBRE_LONGITUD`, `DNI_INVALIDO`, `CE_INVALIDO`, `TELEFONO_INVALIDO`, `CORREO_INVALIDO`, `LIMITE_DIARIO`, `ESPACIO_TOMADO`, `ESPACIO_INICIADO`, `ESPACIO_NO_DISPONIBLE`.
- **Accesibilidad:** igual que P-03. Hay un botón "Volver a la agenda" que no envía el formulario.

## Pantalla: P-11 · Confirmar cancelación (recepcionista)
- **Para qué:** confirmar antes de cancelar una cita desde la agenda.
- **Historias:** US-008
- **Estados:**
  - **Con datos:** "¿Cancelar la cita de Ana Pérez con el Dr. A el lunes 14/12/2026 a las 9:00? Se enviará un correo de cancelación al paciente." Botones: "Sí, cancelar cita" y "No, volver a la agenda".
  - **Éxito:** vuelve a P-09 con "Cita cancelada". La cita queda en gris con "Cancelada por: recepcionista".
  - **Error:** `CITA_INICIADA` o `CITA_YA_CANCELADA`: vuelve a P-09 con el mensaje y la cita no cambia.
- **Campos:** ninguno.
- **Mensajes de error:** `CITA_INICIADA`, `CITA_YA_CANCELADA`.
- **Accesibilidad:** el foco va primero al texto de la pregunta. Los botones se distinguen por su texto.

## Pantalla: P-12 · Médicos
- **Para qué:** ver los médicos registrados y registrar uno nuevo (F-09).
- **Historias:** US-009
- **Estados:**
  - **Vacío:** "Todavía no hay médicos registrados." y el formulario para registrar uno.
  - **Cargando:** el del navegador.
  - **Con datos:** una tabla con el nombre, la especialidad y los horarios semanales (por ejemplo, "Lun 8:00–12:00, 14:00–18:00"), y un enlace "Horarios" a P-13. Un médico sin horarios dice "Sin horarios: no aparece para los pacientes".
  - **Error:** un mensaje junto al campo con error.
- **Campos:**
  - Nombre completo · texto · obligatorio · de 2 a 100 caracteres (Q-024).
  - Especialidad · texto · opcional · hasta 60 caracteres (Q-024).
- **Mensajes de error:** `MEDICO_NOMBRE_OBLIGATORIO`, `MEDICO_NOMBRE_LONGITUD`, `MEDICO_ESPECIALIDAD_LARGA` (Q-030). Éxito: "Médico registrado. Ahora registre sus horarios." y el enlace a P-13.
- **Accesibilidad:** la tabla tiene encabezados. El formulario tiene un título "Registrar médico".
- **Fuera de esta pantalla:** editar o borrar un médico no está en 02-alcance ni en 06 (Q-028 respondida: se acepta así en la v1).

## Pantalla: P-13 · Horarios de un médico
- **Para qué:** registrar los horarios semanales de un médico y quitar su horario en una fecha concreta (F-09, F-11).
- **Historias:** US-010, US-011
- **Estados:**
  - **Vacío:** "El Dr. A todavía no tiene horarios."
  - **Cargando:** el del navegador.
  - **Con datos:** dos secciones.
    - "Horarios semanales": una lista por día de la semana, por ejemplo "Lunes: 8:00–12:00 · 14:00–18:00", y el formulario para agregar un horario.
    - "Fechas sin atención": la lista de fechas quitadas de hoy en adelante, por ejemplo "lunes 21/12/2026", y el formulario para quitar una fecha, que lleva a P-14.
  - **Error:** un mensaje del formulario que corresponda, arriba del formulario.
- **Campos (agregar horario):**
  - Día · lista (lunes a sábado) · obligatorio · no se ofrece el domingo (RN-002).
  - Hora de inicio · lista (8:00 a 17:30, cada 30 minutos) · obligatorio (RN-002, RN-003).
  - Hora de fin · lista (8:30 a 18:00, cada 30 minutos) · obligatorio · posterior al inicio.
  - Las listas evitan la mayoría de los errores, pero el servidor vuelve a validar todo (RN-002 a RN-004).
- **Campos (quitar fecha):** Fecha · fecha · obligatorio · hoy o una fecha futura (RN-005). Solo se aceptan días en los que el médico tiene horario.
- **Mensajes de error:** `HORARIO_FUERA_DEL_CONSULTORIO`, `HORARIO_NO_MEDIA_HORA`, `HORARIO_INICIO_MAYOR`, `HORARIO_CRUZADO`, `FECHA_PASADA`, `FECHA_YA_QUITADA`, `MEDICO_NO_ATIENDE` (si el médico no atiende ese día: "El Dr. A no atiende ese día.", Q-031). Éxito: "Horario agregado. Sus espacios ya aparecen para los próximos 30 días." (US-010).
- **Accesibilidad:** cada sección tiene su `<h2>` y cada formulario sus `<label>`.
- **Fuera de esta pantalla:** borrar o cambiar un horario semanal y deshacer una fecha quitada no están en 02-alcance (Q-028 respondida: se acepta así en la v1).

## Pantalla: P-14 · Confirmar: quitar el horario de una fecha
- **Para qué:** mostrar qué citas se cancelarán antes de quitar el horario (RN-006).
- **Historias:** US-011
- **Estados:**
  - **Sin citas afectadas:** "¿Quitar el horario del Dr. A el lunes 21/12/2026? No hay citas reservadas." Botones: "Sí, quitar horario" y "No, volver".
  - **Con citas afectadas:** "Se cancelarán 3 citas y se enviará un correo a cada paciente:", con la lista de la hora y el nombre de cada una. El botón dice "Quitar horario y cancelar 3 citas".
  - **Hoy, con citas que ya empezaron:** las citas que ya empezaron aparecen aparte, con el texto "Ya empezaron; no se cancelan" (RN-006).
  - **Cargando:** el botón dice "Quitando…".
  - **Éxito:** vuelve a P-13 con "Horario quitado. Se cancelaron 3 citas." Si algún correo falló: "No se pudo enviar el correo a 1 paciente; aparece marcado en la agenda." (RN-022).
  - **Error:** `FECHA_PASADA` o `FECHA_YA_QUITADA`: vuelve a P-13 con el mensaje.
- **Campos:** ninguno.
- **Mensajes de error:** `FECHA_PASADA`, `FECHA_YA_QUITADA`.
- **Accesibilidad:** la cantidad de citas que se cancelarán está en el texto del botón, no solo en la lista.

---

## Cobertura de historias
| Historia | Pantallas |
|---|---|
| US-001 | P-01, P-02 |
| US-002 | P-03, P-04 |
| US-003 | P-02, P-03 |
| US-004 | P-05, P-06, P-07 |
| US-005 | P-08 |
| US-006 | P-09 |
| US-007 | P-09, P-10 |
| US-008 | P-09, P-11 |
| US-009 | P-12 |
| US-010 | P-13 |
| US-011 | P-13, P-14 |
| US-012 | P-04, P-07, P-09, P-10, P-14 |

## Dependencias de preguntas abiertas
| Pantalla | Pregunta | Prioridad | Efecto |
|---|---|---|---|
| P-03, P-10 | Q-002 | alta | Puede agregar un aviso de privacidad o una casilla de consentimiento antes del botón de reservar. |
