# 02 · Alcance
Estado: APROBADO (v1). Versión 2 APROBADO (2026-12-12, por el usuario).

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
| Módulo de feriados y vacaciones (calendario de feriados, rangos de varios días, bloqueos de algunas horas) | Decisión del usuario (Q-007). En la v1 solo se quita el horario de una fecha concreta (F-11, Q-017). Para unas horas, se cancela cita por cita (Q-042). | Después de la v1. |
| El médico ve su propia agenda | Se posterga para mantener un tamaño moderado (principio 3). La recepcionista ve la agenda (F-07). | Después de la v1. |
| Registrar la asistencia (estado "no asistió" o "atendida") | Se posterga para mantener un tamaño moderado (principio 3). En la v1 la cita solo está reservada o cancelada (04-glosario); si el paciente no llega, la cita queda reservada y no hay penalidad. Qué hacer con quien falta seguido sería una regla nueva. | Después de la v1 (idea agregada a pedido del usuario, 2026-12-13). |
| Correo de recordatorio el día anterior a la cita | Se posterga para mantener un tamaño moderado (principio 3). Es la mejora que más ayudaría a reducir las faltas; usaría el envío de correos que ya existe (F-05). | Después de la v1 (idea agregada a pedido del usuario, 2026-12-13). |

## Supuestos
- La recepcionista es el único rol del personal en la v1 y entra con usuario y contraseña. El paciente no tiene cuenta.
- En la v1, los médicos no usan el sistema. Su agenda la ve la recepcionista.
- El código de cancelación se muestra en pantalla al reservar y también llega en el correo de confirmación.
- El paciente da un correo al reservar, porque sin él no puede recibir la confirmación (F-05). Confirmado (Q-009).
- El DNI identifica al paciente. Sirve para aplicar la regla de "máximo 2 citas activas por paciente el mismo día". Confirmado (Q-008): se guarda el DNI.
- Si el paciente pierde su código de cancelación, llama a recepción y la recepcionista cancela la cita por él (F-08). Confirmado (Q-010).
- El horario de atención se repite cada semana (Q-016). Para un feriado o una vacación, la recepcionista quita el horario del médico en esa fecha concreta, de preferencia antes de que alguien reserve (F-11). Si ya hay citas en ese horario, el sistema las cancela y envía un correo a cada paciente (Q-012).

## Versión 2: herramientas para agentes (módulo 2 del diplomado)
Estado: APROBADO (2026-12-12, por el usuario). La app de la v1 no cambia. La v2 agrega herramientas para el **desarrollador**, que permiten a un agente de IA (Claude, Codex, Gemini) entender y consultar el proyecto con seguridad. Los pacientes y la recepcionista no las usan.

### Entra en la versión 2
| ID | Funcionalidad | Motivo |
|---|---|---|
| F-12 | `AGENTS.md` en la raíz es la fuente única de instrucciones para cualquier agente; `CLAUDE.md` lo importa. | Módulo 2, sesión 1. Un solo archivo que sirve para todos los agentes. |
| F-13 | Servidor MCP **citaya-archivos**: el agente lista y lee archivos del repositorio, solo en lectura y sin salir de la carpeta. Bloquea `.env*`, llaves, `.git` y las carpetas generadas. | Módulo 2, sesión 3. Cumple la regla de que nunca se leen `.env*` ni llaves. |
| F-14 | Servidor MCP **citaya-db**: el agente consulta la base de datos **local**, solo en lectura, sobre vistas **sin datos personales** (sin documento, teléfono ni correo). Acepta una sola sentencia `SELECT` por consulta, devuelve como máximo 50 filas y registra cada consulta en una auditoría. | Módulo 2, sesión 4. Decisión del usuario: sin escritura por MCP (2026-12-12). Sin datos personales por Q-002. |
| F-15 | Servidor MCP **citaya-contexto** (RAG): el agente busca por significado en las specs (un fragmento por ID: RN, US, T, Q) y en el código. Se mide el acierto con preguntas de prueba. | Módulo 2, sesión 5. |
| F-16 | Demo de punta a punta, con la bitácora del trabajo (`docs/bitacora.md`). | Rúbrica del módulo 2: "Bitácora y demo". |

### Queda fuera de la versión 2 (y por qué)
| Funcionalidad | Motivo | Cuándo se revisa |
|---|---|---|
| Que el agente reserve, cancele o modifique datos por MCP | Decisión del usuario (2026-12-12): solo lectura. Reservar y cancelar siguen pasando por la app, que aplica las reglas de 03. | No definido. |
| Conectar los agentes a la base de producción (Supabase en la nube) | 00-constitucion: el agente nunca toca la configuración de producción sin aprobación. Los MCP trabajan solo con la base local. | No definido. |
| Un asistente o chat de IA para pacientes dentro de la app | No lo pide el módulo 2. La v2 son herramientas para el desarrollador. | No definido. |

### Supuestos de la versión 2
- Las herramientas se hacen en **Python 3.12 con Poetry**, en la carpeta `agentes/`, separada de la app Next.js. Decisión del usuario (2026-12-12). Python 3.15 queda descartado porque `chromadb` todavía no lo soporta.
- Las dependencias nuevas `mcp`, `chromadb` y `psycopg` están aprobadas por el usuario (2026-12-12), solo dentro de `agentes/`.
- El trabajo del módulo 2 se entrega sobre CitaYa como "caso propio" (decisión del usuario, 2026-12-12). El docente lo aceptó (Q-034, respondida el 2026-12-12).
- El cambio pequeño que el agente hace en la app durante la demo se decide después de construir los MCP y el RAG (Q-035).
