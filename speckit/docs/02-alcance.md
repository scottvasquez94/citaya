# 02 · Alcance
Estado: APROBADO

## Entra en la versión 1
| ID | Funcionalidad | Motivo |
|---|---|---|
| F-01 | El paciente consulta los horarios libres de cada médico. | Objetivo 1 del brief: que el paciente no llame solo para preguntar si hay lugar. |
| F-02 | El paciente reserva una cita de 30 minutos **sin crear cuenta**, con nombre, DNI, teléfono y correo. | Objetivo 1 del brief. Se eligió reservar sin cuenta para que sea más simple para el paciente. |
| F-03 | Al reservar, el sistema entrega un **código de cancelación**. | Permite que el paciente cancele sin tener cuenta (F-04). |
| F-04 | El paciente cancela su cita con el código, con anticipación (el plazo se define en `03-reglas-de-negocio`). | Objetivo 2 del brief. |
| F-05 | El sistema envía un correo de confirmación al reservar y otro al cancelar. | Decisión del usuario: el correo entra en la v1 (SMS y WhatsApp siguen fuera). |
| F-06 | Inicio de sesión del personal del consultorio. | Lo necesitan F-07, F-08 y F-09: la agenda y los datos de los pacientes no pueden ser públicos (principio 1). |
| F-07 | La recepcionista ve la agenda del día. | Objetivo 3 del brief. |
| F-08 | La recepcionista reserva y cancela citas en nombre del paciente. | Decisión del usuario: hay pacientes que seguirán llamando por teléfono. |
| F-09 | Desde una pantalla se registran los médicos y sus horarios de atención. | Decisión del usuario: se hace desde una pantalla, no con carga fija en la base de datos. Lo hace la recepcionista (Q-006). |
| F-10 | El sistema impide dos citas del mismo médico en el mismo horario, aunque se reserven a la vez. | Principio 2 de la constitución. |
| F-11 | La recepcionista quita el horario de atención de un médico en una fecha concreta (ej.: un feriado), sin cambiar las demás semanas. Si ya hay citas reservadas, el sistema las cancela y envía un correo a cada paciente. | Decisión del usuario (Q-016, Q-017): el horario de atención se repite cada semana y se quita por fecha concreta. Es la única forma de bloqueo en la v1. |

## Queda fuera (y por qué)
| Funcionalidad | Motivo | Cuándo se revisa |
|---|---|---|
| Pagos en línea | Excluido en el brief. | No definido. |
| Historia clínica y diagnósticos | Principio 1: en la v1 no se guardan datos de salud. | No definido. Antes habría que revisarlo con legal (Q-002). |
| Recordatorios por SMS o WhatsApp | Excluido en el brief. El correo sí entra (F-05). | No definido. |
| App móvil | Excluido en el brief. Solo web. | No definido. |
| Cuenta de paciente con contraseña | Se eligió reservar sin cuenta (F-02, F-03). | No definido. |
| Reprogramar una cita | Se posterga para mantener un tamaño moderado (principio 3). Mientras tanto, se cancela y se reserva de nuevo. | Después de la v1. |
| Reportes y estadísticas | Se posterga para mantener un tamaño moderado (principio 3). | Después de la v1. |
| Módulo de feriados y vacaciones (calendario de feriados, rangos de varios días, bloqueos de algunas horas) | Decisión del usuario (Q-007). En la v1 solo se quita el horario de una fecha concreta (F-11, Q-017). | Después de la v1. |
| El médico ve su propia agenda | Se posterga para mantener un tamaño moderado (principio 3). La recepcionista ve la agenda (F-07). | Después de la v1. |

## Supuestos
- La recepcionista es el único rol del personal en la v1 y entra con usuario y contraseña. El paciente no tiene cuenta.
- En la v1, los médicos no usan el sistema. Su agenda la ve la recepcionista.
- El código de cancelación se muestra en pantalla al reservar y también llega en el correo de confirmación.
- El paciente da un correo al reservar, porque sin él no puede recibir la confirmación (F-05). Confirmado (Q-009).
- El DNI identifica al paciente. Sirve para aplicar la regla de "máximo 2 citas activas por paciente el mismo día". Confirmado (Q-008): se guarda el DNI.
- Si el paciente pierde su código de cancelación, llama a recepción y la recepcionista cancela la cita por él (F-08). Confirmado (Q-010).
- El horario de atención se repite cada semana (Q-016). Para un feriado o una vacación, la recepcionista quita el horario del médico en esa fecha concreta, de preferencia antes de que alguien reserve (F-11). Si ya hay citas en ese horario, el sistema las cancela y envía un correo a cada paciente (Q-012).
