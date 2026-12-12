# 03 · Reglas de negocio (formato EARS)
Estado: APROBADO (2026-12-11, por el usuario), excepto RN-012 y RN-019, que siguen en BORRADOR hasta resolver Q-002 (prioridad alta).
Ajuste 2026-12-11 confirmado por el usuario (Q-023): cambian RN-005 y RN-006; se agregan RN-021 y RN-022.
Ajuste 2026-12-11 confirmado por el usuario (Q-026): RN-011 cuenta por tipo y número de documento (DNI o CE); RN-012 pide el tipo de documento.

Cada regla tiene ID, enunciado EARS, ejemplo que cumple, contraejemplo que no cumple, y fuente (quién la definió).
Los ejemplos usan nombres y datos ficticios (principio 5). Fechas de ejemplo: diciembre de 2026 (lunes 14/12, martes 15/12).
Fuentes: "Intake" = datos del usuario al iniciar el speckit; "Usuario, 2026-12-11" = recomendaciones del agente aceptadas por el usuario al trabajar este documento.

---

## Horarios

## RN-001 · Duración de la cita
- **Enunciado:** EL SISTEMA DEBERÁ dividir cada horario de atención en espacios de 30 minutos, y cada cita DEBERÁ ocupar exactamente un espacio.
- **Ejemplo que cumple:** El horario "Dr. A, lunes de 8:00 a 10:00" genera 4 espacios: 8:00, 8:30, 9:00 y 9:30.
- **Contraejemplo que no cumple:** Una cita de 8:00 a 9:00 (60 min) o de 8:15 a 8:45 se rechaza.
- **Fuente:** Intake; 02-alcance (F-02).

## RN-002 · Horario general del consultorio
- **Enunciado:** CUANDO la recepcionista registre un horario de atención, EL SISTEMA DEBERÁ aceptarlo solo si cae de lunes a sábado, entre las 8:00 y las 18:00.
- **Ejemplo que cumple:** "Dra. B, sábado de 9:00 a 13:00" se guarda.
- **Contraejemplo que no cumple:** "Dra. B, domingo de 9:00 a 13:00" o "Dr. A, viernes de 17:00 a 19:00" se rechazan con un mensaje.
- **Fuente:** Intake; Usuario, 2026-12-11.

## RN-003 · Horarios en hora o media hora
- **Enunciado:** CUANDO la recepcionista registre un horario de atención, EL SISTEMA DEBERÁ aceptarlo solo si empieza y termina en hora exacta o media hora (:00 o :30).
- **Ejemplo que cumple:** "Dr. A, martes de 8:30 a 12:00" se guarda.
- **Contraejemplo que no cumple:** "Dr. A, martes de 8:15 a 12:00" se rechaza.
- **Fuente:** Usuario, 2026-12-11.

## RN-004 · Varios horarios sin cruces del mismo médico
- **Enunciado:** CUANDO la recepcionista registre un horario de atención, SI se cruza con otro horario del mismo médico en el mismo día de la semana, EL SISTEMA DEBERÁ rechazarlo. Un médico puede tener varios horarios el mismo día si no se cruzan.
- **Ejemplo que cumple:** "Dr. A, lunes de 8:00 a 12:00" y "Dr. A, lunes de 14:00 a 18:00" se guardan los dos.
- **Contraejemplo que no cumple:** Ya existe "Dr. A, lunes de 8:00 a 12:00"; registrar "Dr. A, lunes de 11:00 a 13:00" se rechaza. (Un horario de la Dra. B a la misma hora sí se acepta.)
- **Fuente:** Usuario, 2026-12-11.

## RN-005 · Quitar el horario de una fecha concreta
- **Enunciado:** CUANDO la recepcionista quite el horario de atención de un médico en una fecha concreta, EL SISTEMA DEBERÁ quitarlo solo en esa fecha, sin cambiar las demás semanas, y solo si la fecha es hoy o una fecha futura.
- **Ejemplo que cumple:** La recepcionista quita el horario del Dr. A del lunes 21/12; los lunes 14/12 y 28/12 siguen igual. También: el lunes 14/12 a las 7:00 quita el horario del Dr. A de ese mismo día.
- **Contraejemplo que no cumple:** Quitar el horario del Dr. A del lunes 7/12 (ya pasó) se rechaza. Quitar el 21/12 no borra "todos los lunes".
- **Fuente:** 02-alcance (F-11, Q-017); Usuario, 2026-12-11 (Q-020, Q-023).

## RN-006 · Citas afectadas al quitar un horario
- **Enunciado:** CUANDO la recepcionista quite el horario de una fecha concreta que tenga citas reservadas, EL SISTEMA DEBERÁ cancelar las citas que todavía no empezaron, registrar "sistema" como quien canceló (RN-017) y enviar un correo de cancelación a cada paciente. Las citas que ya empezaron no cambian.
- **Ejemplo que cumple:** El lunes 21/12 el Dr. A tiene 3 citas reservadas. Al quitar ese horario, las 3 pasan a canceladas y los 3 pacientes reciben un correo. Si a las 10:15 del lunes 14/12 se quita el horario de ese día, solo se cancelan las citas de las 10:30 en adelante.
- **Contraejemplo que no cumple:** Se quita el horario y las citas siguen reservadas, o se cancelan sin enviar el correo, o se cancela la cita de las 10:00 cuando ya son las 10:15.
- **Fuente:** 02-alcance (F-11, Q-012); Usuario, 2026-12-11 (Q-020, Q-023).

---

## Reservas

## RN-007 · Solo se reserva un espacio libre
- **Enunciado:** CUANDO alguien reserve una cita, EL SISTEMA DEBERÁ aceptarla solo si el espacio pertenece a un horario de atención vigente del médico (no quitado en esa fecha) y está libre.
- **Ejemplo que cumple:** El espacio del Dr. A, lunes 14/12 a las 9:00, está libre: la reserva se acepta.
- **Contraejemplo que no cumple:** Reservar al Dr. A el lunes 21/12 (horario quitado), o a las 13:00 si su horario termina a las 12:00, se rechaza.
- **Fuente:** 04-glosario (espacio libre); 02-alcance (F-01, F-11).

## RN-008 · Nunca citas cruzadas
- **Enunciado:** EL SISTEMA NUNCA DEBERÁ guardar dos citas reservadas del mismo médico en el mismo espacio, aunque las dos reservas lleguen al mismo tiempo.
- **Ejemplo que cumple:** Ana y Luis eligen al Dr. A, lunes 14/12 a las 9:00, en el mismo segundo. Solo una reserva se guarda; la otra persona ve "Ese horario ya fue tomado".
- **Contraejemplo que no cumple:** Quedan dos citas reservadas del Dr. A el lunes 14/12 a las 9:00. (Una cita del Dr. A y otra de la Dra. B a las 9:00 sí se permite.)
- **Fuente:** Intake; 00-constitucion (principio 2); 02-alcance (F-10).

## RN-009 · Plazo máximo para reservar
- **Enunciado:** CUANDO alguien reserve una cita, EL SISTEMA DEBERÁ aceptarla solo si la fecha de la cita está dentro de los próximos 30 días.
- **Ejemplo que cumple:** Hoy es 11/12; una cita para el 8/01 (28 días) se acepta.
- **Contraejemplo que no cumple:** Hoy es 11/12; una cita para el 15/01 (35 días) se rechaza y no aparece como espacio libre.
- **Fuente:** Usuario, 2026-12-11.

## RN-010 · Anticipación mínima para reservar
- **Enunciado:** CUANDO el paciente reserve una cita en la web, EL SISTEMA DEBERÁ aceptarla solo si faltan al menos 1 hora para su inicio.
- **Ejemplo que cumple:** A las 8:50, el paciente reserva la cita de las 10:00.
- **Contraejemplo que no cumple:** A las 9:50, el paciente intenta reservar la cita de las 10:00: se rechaza y ese espacio ya no aparece como libre.
- **Fuente:** Usuario, 2026-12-11. No vale cuando reserva la recepcionista: ver RN-021 (Q-021).

## RN-011 · Máximo 2 citas activas por paciente el mismo día
- **Enunciado:** CUANDO alguien reserve una cita, SI el documento del paciente (mismo tipo y mismo número: DNI o CE) ya tiene 2 citas activas ese mismo día (sumando los dos médicos), EL SISTEMA DEBERÁ rechazar la reserva. La regla vale para el paciente en la web y para la recepcionista.
- **Ejemplo que cumple:** El DNI 00000001 tiene una cita activa con el Dr. A el lunes 14/12 a las 9:00; reserva otra con la Dra. B ese día a las 11:00: se acepta (son 2).
- **Contraejemplo que no cumple:** El DNI 00000001 ya tiene 2 citas activas el lunes 14/12 (una con cada médico); una tercera ese día se rechaza, aunque la intente la recepcionista. (Una cita cancelada no cuenta.) Un DNI 00000001 y un CE 000000001 son documentos distintos y no se suman.
- **Fuente:** Intake; 04-glosario (cita activa); Usuario, 2026-12-11 (Q-013, Q-026).

## RN-012 · Datos del paciente al reservar
- **Estado:** BORRADOR. No se puede aprobar hasta resolver Q-002 (regla de 05-preguntas-abiertas).
- **Enunciado:** CUANDO alguien reserve una cita, EL SISTEMA DEBERÁ exigir nombre, tipo de documento (DNI o CE), número de documento, teléfono y correo de la persona que recibe la atención. El DNI DEBERÁ tener exactamente 8 dígitos; el CE, de 9 a 12 caracteres, solo letras y números. Si es un menor, se usan sus datos y su documento.
- **Ejemplo que cumple:** Una madre reserva para su hijo Mateo Ruiz (ficticio) con el DNI de Mateo, el teléfono y el correo de contacto.
- **Contraejemplo que no cumple:** La reserva sin correo o sin documento se rechaza. Un DNI de 7 dígitos ("0000001") o con letras se rechaza. La madre no debe poner su propio DNI para la cita de su hijo.
- **Fuente:** 02-alcance (F-02, Q-008, Q-009); Usuario, 2026-12-11 (Q-013, Q-019, Q-026). Pendiente: lo que exija la Ley 29733 (Q-002).

## RN-013 · Código de cancelación y correo de confirmación
- **Enunciado:** CUANDO se reserve una cita, EL SISTEMA DEBERÁ generar un código de cancelación único, mostrarlo en pantalla y enviarlo en el correo de confirmación al paciente.
- **Ejemplo que cumple:** Ana reserva con el Dr. A el lunes 14/12 a las 9:00; ve su código en pantalla y recibe el correo con la cita y el código.
- **Contraejemplo que no cumple:** La reserva se guarda pero el paciente no recibe código, o dos citas tienen el mismo código.
- **Fuente:** 02-alcance (F-03, F-05).

## RN-021 · La recepcionista reserva hasta el inicio del espacio
- **Enunciado:** CUANDO la recepcionista reserve una cita, EL SISTEMA DEBERÁ aceptarla si el espacio está libre (RN-007) y su hora de inicio todavía no llegó, sin exigir la anticipación de 1 hora de RN-010. SI la hora de inicio ya llegó o pasó, EL SISTEMA DEBERÁ rechazarla.
- **Ejemplo que cumple:** A las 10:40 un paciente está en la sala; la recepcionista le reserva el espacio libre de las 11:00.
- **Contraejemplo que no cumple:** A las 11:10 la recepcionista intenta reservar el espacio de las 11:00: se rechaza.
- **Fuente:** Usuario, 2026-12-11 (Q-021, Q-023).

---

## Cancelaciones

## RN-014 · El paciente cancela hasta 2 horas antes
- **Enunciado:** CUANDO el paciente cancele con su código, EL SISTEMA DEBERÁ aceptarlo solo si faltan al menos 2 horas para el inicio de la cita. SI faltan menos de 2 horas, EL SISTEMA DEBERÁ rechazarlo e indicarle que llame al consultorio.
- **Ejemplo que cumple:** A las 7:00 el paciente cancela su cita de las 9:00 (faltan 2 h): se cancela.
- **Contraejemplo que no cumple:** A las 7:30 el paciente intenta cancelar su cita de las 9:00: se rechaza con "Llame al consultorio".
- **Fuente:** Intake; 02-alcance (F-04).

## RN-015 · El código solo cancela su propia cita
- **Enunciado:** EL SISTEMA NUNCA DEBERÁ permitir que un código de cancelación muestre o cancele una cita distinta de la que lo generó.
- **Ejemplo que cumple:** Con el código de Ana, solo se ve y se cancela la cita de Ana.
- **Contraejemplo que no cumple:** Con el código de Ana se ven los datos o se cancela la cita de Luis.
- **Fuente:** 00-constitucion (principio 1); 04-glosario (código de cancelación).

## RN-016 · La recepcionista cancela sin plazo, antes de la hora de la cita
- **Enunciado:** CUANDO la recepcionista cancele una cita, EL SISTEMA DEBERÁ aceptarlo en cualquier momento antes de la hora de inicio de la cita. SI la hora de inicio ya pasó, EL SISTEMA DEBERÁ rechazarlo.
- **Ejemplo que cumple:** A las 8:45 la recepcionista cancela la cita de las 9:00 a pedido del paciente.
- **Contraejemplo que no cumple:** A las 9:10 la recepcionista intenta cancelar la cita de las 9:00: se rechaza y la cita queda como está.
- **Fuente:** 02-alcance (F-08); Usuario, 2026-12-11.

## RN-017 · Registro de quién canceló
- **Enunciado:** CUANDO una cita pase a cancelada, EL SISTEMA DEBERÁ registrar quién la canceló, con uno de tres valores: paciente, recepcionista o sistema.
- **Ejemplo que cumple:** Ana cancela con su código → "paciente". Al quitar el horario del 21/12 → "sistema".
- **Contraejemplo que no cumple:** Una cita cancelada sin ese dato, o con un valor distinto de los tres.
- **Fuente:** Usuario, 2026-12-11 (Q-014).

## RN-018 · La cita cancelada libera el espacio y avisa al paciente
- **Enunciado:** CUANDO una cita pase a cancelada, EL SISTEMA DEBERÁ dejar libre su espacio y enviar un correo de cancelación al paciente, sin importar quién la canceló. La cita no se borra.
- **Ejemplo que cumple:** Se cancela la cita del lunes 14/12 a las 9:00; ese espacio vuelve a aparecer como libre y el paciente recibe el correo.
- **Contraejemplo que no cumple:** El espacio sigue ocupado, la cita desaparece de la base de datos, o el paciente no recibe el correo.
- **Fuente:** 02-alcance (F-05); 04-glosario (cancelada, correo de cancelación).

---

## Correos

## RN-022 · Si falla el correo, la acción se guarda igual
- **Enunciado:** SI el correo de confirmación o de cancelación no se puede enviar, ENTONCES EL SISTEMA DEBERÁ guardar igual la reserva o la cancelación, mostrar el código de cancelación en pantalla (si fue una reserva) y marcar la cita con "correo no enviado" en la agenda del día.
- **Ejemplo que cumple:** Ana reserva y el servicio de correo falla: la cita queda reservada, Ana ve su código y la recepcionista ve "correo no enviado" en la agenda y la llama.
- **Contraejemplo que no cumple:** Por la falla del correo la reserva se deshace, Ana no ve su código, o la agenda no muestra ninguna marca.
- **Fuente:** Usuario, 2026-12-11 (Q-022, Q-023).

---

## Privacidad y acceso

## RN-019 · Solo datos de identificación y contacto
- **Estado:** BORRADOR. No se puede aprobar hasta resolver Q-002 (regla de 05-preguntas-abiertas).
- **Enunciado:** EL SISTEMA NUNCA DEBERÁ guardar diagnósticos, motivos clínicos, historia clínica ni otros datos de salud del paciente.
- **Ejemplo que cumple:** La cita guarda médico, fecha, hora, estado y los datos de nombre, DNI, teléfono y correo.
- **Contraejemplo que no cumple:** El formulario de reserva tiene un campo "motivo de consulta" o "síntomas".
- **Fuente:** 00-constitucion (principio 1). Pendiente: requisitos de la Ley 29733 (Q-002).

## RN-020 · Agenda y datos de pacientes solo con sesión
- **Enunciado:** MIENTRAS no haya una sesión iniciada del personal, EL SISTEMA DEBERÁ ocultar la agenda y los datos de los pacientes. El público solo ve los espacios libres, sin datos de quién reservó.
- **Ejemplo que cumple:** Un visitante ve "Dr. A, lunes 14/12: 9:00 libre, 10:00 libre", sin nombres.
- **Contraejemplo que no cumple:** Sin iniciar sesión, alguien abre la agenda del día y ve el nombre o el DNI de un paciente.
- **Fuente:** 00-constitucion (principio 1); 02-alcance (F-06).

---

## Dependencias de preguntas abiertas
| Regla | Pregunta | Prioridad | Efecto |
|---|---|---|---|
| RN-012, RN-019 | Q-002 | alta | No se pueden marcar APROBADAS hasta resolverla (regla de 05). Puede agregar un aviso de privacidad o consentimiento. |
