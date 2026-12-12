# 04 · Glosario
Estado: APROBADO (2026-12-11, por el usuario)

Los ejemplos usan nombres y datos ficticios (principio 5 de la constitución).

## Personas y roles
| Término | Significado exacto en este proyecto | Qué NO significa | Ejemplo |
|---|---|---|---|
| Paciente | Persona que reserva una cita sin crear cuenta, dando nombre, documento (DNI o CE), teléfono y correo (F-02). Se identifica por su tipo y número de documento (Q-026). Es quien recibe la atención, aunque otra persona haga la reserva; un menor usa su propio DNI (Q-013). | No es un usuario con cuenta ni contraseña. No tiene historia clínica en el sistema. | Ana Pérez (ficticia) reserva con el Dr. A con DNI 00000001. |
| Recepcionista | Persona del consultorio que entra con usuario y contraseña. Ve la agenda del día, reserva y cancela citas en nombre del paciente, y registra a los médicos y sus horarios de atención (F-06 a F-09). | No es el médico. No es un administrador técnico del sistema. | La recepcionista cancela la cita de un paciente que perdió su código. |
| Personal del consultorio | Quienes entran al sistema con usuario y contraseña. En la v1 es solo la recepcionista. | No incluye a los médicos ni a los pacientes en la v1. | "Inicio de sesión del personal" (F-06) = inicio de sesión de la recepcionista. |
| Médico | Uno de los 2 profesionales del consultorio que atienden citas. Tiene horarios de atención. En la v1 no usa el sistema. | No es un usuario del sistema en la v1. No ve su propia agenda (queda fuera). | El paciente elige al Dr. A o a la Dra. B antes de ver los espacios libres. |

## Tiempo y disponibilidad
| Término | Significado exacto en este proyecto | Qué NO significa | Ejemplo |
|---|---|---|---|
| Horario de atención | Bloque de tiempo en que atiende un médico, registrado por la recepcionista (F-09). Se repite cada semana en el mismo día y en el mismo rango de horas (Q-016). Se divide en espacios de 30 minutos. | No es un espacio de 30 min. No es el horario general del consultorio (lunes a sábado, de 8:00 a 18:00). No se registra para una sola fecha. | "Dr. A, todos los lunes de 8:00 a 13:00". |
| Espacio | Tramo de 30 minutos dentro de un horario de atención, en el que cabe una sola cita. | No es el horario de atención completo. No es una cita. | Dentro de "lunes de 8:00 a 13:00" está el espacio "lunes de 8:30 a 9:00". |
| Espacio libre | Espacio sin una cita en estado reservada. Es lo que el paciente ve para reservar (F-01). | No es un espacio con una cita reservada. Un espacio cuya única cita está cancelada sí está libre. | Si se cancela la cita de las 9:00, el espacio de las 9:00 vuelve a estar libre. |
| Quitar un horario | La recepcionista elimina el horario de atención de un médico en una **fecha concreta** (por ejemplo, un feriado). Si ya hay citas reservadas en ese horario, el sistema las cancela y envía un correo a cada paciente (Q-011, Q-012). Es la única forma de bloqueo en la v1 (F-11, Q-017). | No quita el día de la semana completo (todos los lunes). No es un módulo de feriados o vacaciones ni bloquea solo algunas horas (eso queda fuera de la v1). | La recepcionista quita el horario del Dr. A del lunes 14/12. Los otros lunes no cambian. |

## Citas
| Término | Significado exacto en este proyecto | Qué NO significa | Ejemplo |
|---|---|---|---|
| Cita | Reserva de un espacio de 30 minutos de un médico para un paciente. Tiene uno de estos dos estados: reservada o cancelada. | No es un espacio ni un horario de atención. No guarda diagnóstico ni motivo clínico. | Cita de Ana Pérez con el Dr. A, lunes 14/12 de 9:00 a 9:30. |
| Reservada (estado) | La cita está tomada y ocupa su espacio. | No significa "atendida". La v1 no registra si el paciente asistió. | Al reservar, la cita queda reservada. |
| Cancelada (estado) | La cita ya no ocupa su espacio. El espacio vuelve a estar libre. Se registra quién la canceló: paciente, recepcionista o sistema (Q-014, RN-017). | No significa que la cita se borró. No es un tercer estado como "no asistió" o "atendida" (no existen en la v1). | El paciente cancela con su código y la cita pasa a cancelada. |
| Cita activa | Cita en estado reservada cuya hora de inicio todavía no pasó. Sirve para la regla de "máximo 2 citas activas por paciente el mismo día" (se detalla en 03). | No incluye las citas canceladas ni las reservadas cuya hora ya pasó. | A las 10:00, una cita reservada para las 11:00 está activa. Una reservada para las 9:00 ya no lo está. |
| Reservar | Crear una cita en un espacio libre. Lo hace el paciente en la web (F-02) o la recepcionista en su nombre (F-08). | No es pedir una cita para que alguien la confirme después: la cita queda reservada al instante. | El paciente elige el espacio de las 9:00 y recibe su código de cancelación. |
| Cancelar | Pasar una cita de reservada a cancelada. Lo hace el paciente con su código y con anticipación (el plazo se define en 03), la recepcionista en su nombre (F-08) o el sistema al quitar un horario (Q-012). | No es reprogramar ni borrar la cita. | La recepcionista cancela la cita de un paciente que llamó por teléfono. |
| Reprogramar | Cambiar una cita a otro espacio. **Queda fuera de la v1** (02-alcance). Mientras tanto, se cancela y se reserva de nuevo. | No es una función de la v1. | Para mover su cita, el paciente la cancela y reserva otra. |
| Cita cruzada | Dos citas reservadas del mismo médico en el mismo espacio. El sistema nunca lo permite, aunque se reserve a la vez (principio 2, F-10). | No son dos citas de médicos distintos a la misma hora (eso sí se permite). | Dos pacientes eligen al Dr. A a las 9:00 al mismo tiempo: solo uno logra reservar. |
| Código de cancelación | Código que el sistema entrega al reservar. Se muestra en pantalla y llega en el correo de confirmación. Permite cancelar sin cuenta (F-03, F-04). | No es una contraseña ni da acceso a otros datos u otras citas. | El paciente ingresa su código para cancelar su cita. |
| Agenda del día | Lista de citas de una fecha que ve la recepcionista (F-07). Muestra a los dos médicos juntos, uno por columna. Incluye las citas canceladas en gris, con la etiqueta de quién canceló (Q-015). | No es la vista del paciente con los espacios libres. No es una agenda que vea el médico (queda fuera). | La recepcionista abre la agenda del lunes 14/12 al llegar. |

## Datos y comunicación
| Término | Significado exacto en este proyecto | Qué NO significa | Ejemplo |
|---|---|---|---|
| Datos de identificación y contacto | Los únicos datos del paciente que se guardan: nombre, documento (DNI o CE), teléfono y correo (principio 1, Q-026). | No incluye diagnósticos, historia clínica ni otros datos de salud. | Ana Pérez, DNI 00000001, 900000000, ana@ejemplo.com (ficticios). |
| DNI | Documento que identifica al paciente. Sirve para aplicar el límite de citas activas por día (Q-008). También se acepta el carné de extranjería (CE); el paciente se identifica por tipo y número de documento (Q-019, Q-026). | No es un usuario ni una contraseña para entrar al sistema. | Dos reservas con el mismo DNI son del mismo paciente. Un DNI y un CE con el mismo número son documentos distintos. |
| Correo de confirmación | Correo que recibe el paciente al reservar, con los datos de la cita y su código de cancelación (F-05). | No es un recordatorio antes de la cita (queda fuera de la v1). | Ana recibe el correo con su cita del lunes 14/12 a las 9:00. |
| Correo de cancelación | Correo que recibe el paciente cuando su cita pasa a cancelada, sin importar quién la canceló (F-05, Q-012). | No es un SMS ni un WhatsApp (quedan fuera). | Al quitar el horario del 14/12, Ana recibe un correo avisando que su cita fue cancelada. |
