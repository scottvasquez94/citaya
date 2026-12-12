# 01 · Project brief
Estado: APROBADO (2026-12-11, por el usuario)

## Nombre del proyecto
CitaYa

## Problema que resuelve
Un consultorio pequeño con dos médicos agenda las citas por teléfono y en un cuaderno. Por eso se cruzan horarios, se olvidan citas y los pacientes llaman solo para preguntar si hay lugar.

## Para quién
| Usuario / rol | Qué necesita | Cómo lo resuelve hoy |
|---|---|---|
| Paciente | Ver horarios libres de un médico, reservar y cancelar su cita sin llamar | Llama por teléfono al consultorio |
| Recepcionista | Ver la agenda del día para atender a los pacientes que llegan | Revisa el cuaderno de citas |
| Médico (2) | Tener definidos los horarios en que atiende, sin cruces | Lo anota la recepcionista en el cuaderno |

## Objetivo de esta versión
1. El paciente ve los horarios libres por médico y reserva una cita de 30 minutos en la web.
2. El paciente cancela su cita con anticipación en la web.
3. La recepcionista ve la agenda del día.

Módulos: Médicos y horarios, Citas (reservar, cancelar, consultar) y Pacientes (solo datos de identificación y contacto: nombre, documento —DNI o CE—, teléfono y correo).

## Queda fuera de esta versión
- Pagos en línea.
- Historias clínicas y diagnósticos.
- Recordatorios por SMS o WhatsApp.
- App móvil (solo web).

## Resultado de éxito medible
- Pendiente: ver Q-001 en `05-preguntas-abiertas`.

## Contexto del negocio
- Consultorio pequeño con 2 médicos.
- Horario general del consultorio: de lunes a sábado, de 8:00 a 18:00, con citas de 30 minutos. Se detalla en `03-reglas-de-negocio`.
- Volumen aproximado de citas: no se conoce y no hace falta. Lo deciden los horarios de cada médico (Q-003, 2026-12-12).
- Legal: los datos de salud son sensibles. En v1 solo se guardan datos de identificación y contacto (nombre, documento —DNI o CE—, teléfono y correo), nunca diagnósticos. Se debe revisar con alguien de legal qué exige la Ley de Protección de Datos Personales (Ley 29733) para este caso (Q-002). Respondida para el alcance del proyecto (2026-12-12): solo datos ficticios; con pacientes reales, antes se revisa con legal.
- Datos de prueba: nunca contraseñas, llaves ni datos reales de pacientes; solo nombres ficticios.
- Contexto del proyecto: es el proyecto final de un diplomado. Se prefiere un stack simple; se decide en `07-architecture`.
