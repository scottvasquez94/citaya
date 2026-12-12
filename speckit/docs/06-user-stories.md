# 06 · Historias de usuario
Estado: APROBADO (2026-12-11, por el usuario)

Formato: DADO / CUANDO / ENTONCES, con las reglas que aplica y al menos un contraejemplo.
Los ejemplos usan nombres y datos ficticios (principio 5). Fechas de ejemplo: diciembre de 2026 (viernes 11/12 = hoy, lunes 14/12, martes 15/12).
Roles: **paciente** (sin cuenta), **recepcionista** (con sesión) y **sistema** (acciones automáticas).

---

## Paciente

## US-001 · Ver los espacios libres de un médico (rol: paciente)
- **DADO** que el Dr. A atiende los lunes de 8:00 a 12:00 y el lunes 14/12 tiene reservada la cita de las 9:00
- **CUANDO** el paciente, sin iniciar sesión, elige al Dr. A y la fecha lunes 14/12
- **ENTONCES** ve los espacios libres de 30 minutos (8:00, 8:30, 9:30, 10:00, 10:30, 11:00, 11:30), sin el de las 9:00 y sin datos de quién reservó
- **Reglas que aplica:** RN-001, RN-007, RN-009, RN-010, RN-020
- **Contraejemplos:**
  - DADO que la recepcionista quitó el horario del Dr. A del lunes 21/12 CUANDO el paciente elige esa fecha ENTONCES no ve espacios libres y se le indica que no hay horarios ese día.
  - DADO que hoy es 11/12 CUANDO el paciente busca el 15/01 (más de 30 días) ENTONCES no se muestran espacios.
  - DADO que son las 9:50 CUANDO el paciente mira la agenda de hoy ENTONCES el espacio de las 10:00 no aparece (falta menos de 1 hora).

## US-002 · Reservar una cita en la web (rol: paciente)
- **DADO** que el espacio del Dr. A del lunes 14/12 a las 9:00 está libre y el DNI 00000001 no tiene citas ese día
- **CUANDO** el paciente elige ese espacio y envía nombre, tipo y número de documento (DNI 00000001), teléfono y correo de quien recibe la atención
- **ENTONCES** la cita queda reservada, el paciente ve en pantalla su código de cancelación y recibe el correo de confirmación con la cita y el código
- **Reglas que aplica:** RN-007, RN-008, RN-009, RN-010, RN-011, RN-012 (BORRADOR), RN-013, RN-019 (BORRADOR)
- **Contraejemplos:**
  - DADO el mismo espacio CUANDO el paciente envía el formulario sin correo o sin documento ENTONCES la reserva se rechaza e indica el dato que falta.
  - DADO que el DNI 00000001 ya tiene 2 citas activas el lunes 14/12 CUANDO intenta una tercera ese día ENTONCES se rechaza con un mensaje de límite diario.
  - DADO que son las 9:50 CUANDO el paciente intenta reservar la cita de las 10:00 ENTONCES se rechaza (falta menos de 1 hora).
- **Q-002 respondida** (2026-12-12): el formulario muestra el aviso de demostración (solo datos ficticios). Q-019 respondida: DNI (8 dígitos) o CE (9 a 12 caracteres).

## US-003 · Dos pacientes eligen el mismo espacio a la vez (rol: paciente)
- **DADO** que el espacio del Dr. A del lunes 14/12 a las 9:00 está libre
- **CUANDO** Ana y Luis (ficticios) envían su reserva para ese espacio en el mismo segundo
- **ENTONCES** solo una reserva se guarda; la otra persona ve "Ese horario ya fue tomado" y vuelve a la lista de espacios libres
- **Reglas que aplica:** RN-008
- **Contraejemplo:** DADO la misma situación CUANDO las dos reservas se procesan ENTONCES quedan dos citas reservadas del Dr. A el lunes 14/12 a las 9:00 → esto nunca debe pasar. (Una cita del Dr. A y otra de la Dra. B a las 9:00 sí se permite.)

## US-004 · Cancelar mi cita con el código (rol: paciente)
- **DADO** que Ana tiene una cita reservada el lunes 14/12 a las 9:00 y su código de cancelación
- **CUANDO** a las 7:00 de ese día ingresa su código, ve los datos de su cita y confirma la cancelación
- **ENTONCES** la cita pasa a cancelada con "paciente" como quien canceló, el espacio de las 9:00 vuelve a estar libre y Ana recibe el correo de cancelación
- **Reglas que aplica:** RN-014, RN-015, RN-017, RN-018
- **Contraejemplos:**
  - DADO la misma cita CUANDO Ana intenta cancelar a las 7:30 (faltan menos de 2 horas) ENTONCES se rechaza con "Llame al consultorio" y la cita sigue reservada.
  - DADO un código inexistente o el código de otra cita CUANDO alguien lo ingresa ENTONCES no ve datos de ninguna otra cita y recibe un mensaje de código no válido.
  - DADO que Ana perdió su código CUANDO llama a recepción ENTONCES la recepcionista cancela por ella (US-008).

---

## Recepcionista

## US-005 · Iniciar sesión (rol: recepcionista)
- **DADO** que la cuenta de la recepcionista se creó con un comando o un dato inicial al instalar el sistema (Q-018)
- **CUANDO** la recepcionista ingresa su usuario y contraseña correctos
- **ENTONCES** entra al sistema y puede ver la agenda, reservar, cancelar y administrar médicos y horarios
- **Reglas que aplica:** RN-020
- **Contraejemplos:**
  - DADO la misma cuenta CUANDO ingresa una contraseña incorrecta ENTONCES no entra y ve un mensaje que no dice si el error está en el usuario o en la contraseña.
  - DADO que nadie inició sesión CUANDO alguien abre directamente la dirección de la agenda ENTONCES no ve datos de pacientes y se le pide iniciar sesión.

## US-006 · Ver la agenda del día (rol: recepcionista)
- **DADO** que la recepcionista inició sesión y el lunes 14/12 el Dr. A tiene 3 citas reservadas y la Dra. B tiene 2 reservadas y 1 cancelada por el paciente
- **CUANDO** abre la agenda del lunes 14/12
- **ENTONCES** ve a los dos médicos juntos, uno por columna, con cada cita en su espacio (hora, nombre, documento, teléfono y correo del paciente); la cita cancelada se ve en gris con la etiqueta de quién canceló ("paciente")
- **Reglas que aplica:** RN-017, RN-020
- **Contraejemplos:**
  - DADO que no hay sesión iniciada CUANDO alguien intenta abrir la agenda ENTONCES no la ve (US-005).
  - DADO que la cita de las 10:00 está cancelada y el espacio se volvió a reservar CUANDO se abre la agenda ENTONCES se ve la cita reservada; la cancelada no oculta a la reservada ni se confunde con ella.
- **Fuente:** Q-015 (respondida 2026-12-11).

## US-007 · Reservar en nombre del paciente (rol: recepcionista)
- **DADO** que la recepcionista inició sesión y un paciente llama para pedir cita con la Dra. B el martes 15/12 a las 11:00, que está libre
- **CUANDO** la recepcionista elige ese espacio e ingresa nombre, tipo y número de documento (DNI o CE), teléfono y correo del paciente
- **ENTONCES** la cita queda reservada, la recepcionista ve el código de cancelación para dictarlo y el paciente recibe el correo de confirmación
- **Reglas que aplica:** RN-007, RN-008, RN-009, RN-011, RN-012 (BORRADOR), RN-013, RN-019 (BORRADOR), RN-021
- **Caso de recepción:** DADO que son las 10:40 y un paciente está en la sala CUANDO la recepcionista reserva el espacio libre de las 11:00 ENTONCES la reserva se acepta: la anticipación de 1 hora (RN-010) es solo para la web (RN-021).
- **Contraejemplos:**
  - DADO que el DNI ya tiene 2 citas activas ese día CUANDO la recepcionista intenta una tercera ENTONCES se rechaza igual que en la web (RN-011).
  - DADO que son las 11:10 CUANDO la recepcionista intenta reservar el espacio de las 11:00 ENTONCES se rechaza porque ya empezó (RN-021).

## US-008 · Cancelar en nombre del paciente (rol: recepcionista)
- **DADO** que la recepcionista inició sesión y Ana tiene una cita el lunes 14/12 a las 9:00
- **CUANDO** a las 8:45 Ana llama para cancelar y la recepcionista cancela la cita desde la agenda
- **ENTONCES** la cita pasa a cancelada con "recepcionista" como quien canceló, el espacio vuelve a estar libre y Ana recibe el correo de cancelación
- **Reglas que aplica:** RN-016, RN-017, RN-018
- **Contraejemplo:** DADO la misma cita CUANDO la recepcionista intenta cancelarla a las 9:10 ENTONCES se rechaza y la cita queda como está.

## US-009 · Registrar un médico (rol: recepcionista)
- **DADO** que la recepcionista inició sesión
- **CUANDO** registra un médico nuevo desde la pantalla de médicos
- **ENTONCES** el médico queda disponible para registrarle horarios de atención y, cuando los tenga, aparece para que el paciente lo elija
- **Reglas que aplica:** RN-020 (solo con sesión)
- **Contraejemplo:** DADO que no hay sesión iniciada CUANDO alguien intenta registrar un médico ENTONCES no puede.
- **Datos del médico (Q-024, respondida):** nombre completo (obligatorio) y especialidad (opcional). El paciente ve los dos al elegir médico.

## US-010 · Registrar el horario de atención de un médico (rol: recepcionista)
- **DADO** que la recepcionista inició sesión y el Dr. A ya tiene "lunes de 8:00 a 12:00"
- **CUANDO** registra "Dr. A, lunes de 14:00 a 18:00"
- **ENTONCES** el horario se guarda, se repite cada semana y sus espacios de 30 minutos aparecen como libres para los próximos 30 días
- **Reglas que aplica:** RN-001, RN-002, RN-003, RN-004, RN-009
- **Contraejemplos:**
  - CUANDO registra "Dr. A, lunes de 11:00 a 13:00" ENTONCES se rechaza porque se cruza con su horario de 8:00 a 12:00.
  - CUANDO registra "Dra. B, domingo de 9:00 a 13:00" o "Dr. A, viernes de 17:00 a 19:00" ENTONCES se rechaza (fuera del horario general del consultorio).
  - CUANDO registra "Dr. A, martes de 8:15 a 12:00" ENTONCES se rechaza (no empieza en :00 o :30).

## US-011 · Quitar el horario de un médico en una fecha concreta (rol: recepcionista)
- **DADO** que la recepcionista inició sesión y el Dr. A tiene 3 citas reservadas el lunes 21/12
- **CUANDO** quita el horario del Dr. A del lunes 21/12 (por ejemplo, un feriado)
- **ENTONCES** solo esa fecha queda sin horario (los lunes 14/12 y 28/12 siguen igual), las 3 citas pasan a canceladas con "sistema" como quien canceló, y cada paciente recibe el correo de cancelación
- **Reglas que aplica:** RN-005, RN-006, RN-007, RN-017, RN-018
- **Caso del mismo día:** DADO que hoy es lunes 14/12, son las 7:00 y el Dr. A avisa que no vendrá CUANDO la recepcionista quita el horario de hoy ENTONCES se quita y se cancelan las citas que todavía no empezaron, cada una con su correo (RN-005, RN-006).
- **Contraejemplos:**
  - CUANDO intenta quitar el horario del lunes 7/12 (ya pasó) ENTONCES se rechaza.
  - DADO que son las 10:15 del lunes 14/12 CUANDO quita el horario de hoy ENTONCES las citas de 8:00 a 10:00 (ya empezaron) no se cancelan (RN-006).

---

## Sistema

## US-012 · El correo no se pudo enviar (rol: sistema)
- **DADO** que Ana acaba de reservar (o se acaba de cancelar su cita) y el servicio de correo falla
- **CUANDO** el sistema intenta enviar el correo de confirmación o de cancelación
- **ENTONCES** la reserva o la cancelación se guarda igual, Ana ve su código en pantalla (si reservó) y la agenda del día marca esa cita con "correo no enviado" para que la recepcionista la llame
- **Reglas que aplica:** RN-013, RN-018, RN-022
- **Contraejemplos:**
  - DADO que el correo falla CUANDO se reserva ENTONCES la reserva se deshace o el paciente ve un error sin su código → no debe pasar.
  - DADO que el correo falla CUANDO se cancela ENTONCES la agenda no muestra ninguna marca y la recepcionista no se entera → no debe pasar.

---

## Cobertura de funcionalidades (02-alcance)
| Funcionalidad | Historias |
|---|---|
| F-01 | US-001 |
| F-02 | US-002 |
| F-03 | US-002, US-007 |
| F-04 | US-004 |
| F-05 | US-002, US-004, US-007, US-008, US-011, US-012 |
| F-06 | US-005 |
| F-07 | US-006 |
| F-08 | US-007, US-008 |
| F-09 | US-009, US-010 |
| F-10 | US-003 |
| F-11 | US-011 |
