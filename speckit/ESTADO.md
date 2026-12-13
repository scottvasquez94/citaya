# Estado del speckit

Proyecto: CitaYa — reservas de citas web para un consultorio pequeño (2 médicos). Proyecto final de diplomado; stack simple.
Modo: A (nuevo)
Fase actual: TODO LISTO (v2: módulo 2, MCP + RAG; APROBADA por el usuario el 2026-12-12; construida y ensayada)
Siguiente documento: ninguno. v2 APROBADA por el usuario (2026-12-12). Construcción de la v2 (2026-12-12): T-059 a T-085 hechas (RAG en 9 de 10 con el modelo multilingüe, Q-041); T-086 y T-087 hechas en el ensayo completo de la demo (bitácora): las 29 tareas de la v2 están hechas. Pruebas: 192 de `agentes/` OK y 485 de la app OK. El dueño ya puso `clave-agente` y `agentes/.env`, y activó los 3 MCP en Claude Code; falta activarlos en Codex y Gemini si se muestran. Q-035 a Q-041 respondidas; la v2 no tiene preguntas abiertas.
v1:  Todos APROBADOS (2026-12-11). App publicada en Vercel (T-054). Q-002 respondida (2026-12-12) para el alcance del proyecto: solo datos ficticios; RN-012 y RN-019 aprobadas; T-055 en versión demo es la final; H-01 cerrado. Con pacientes reales, antes una revisión legal. Q-003 respondida (no aplica: lo deciden los horarios, 2026-12-12). Abiertas: Q-004 (entrega aproximada: fines de febrero o marzo de 2027, sin confirmar) y Q-042 (baja: bloquear solo parte de un día; provisional: cancelar cita por cita).

| # | Documento | Estado | Fecha | Preguntas abiertas |
|---|---|---|---|---|
| 01 | project-brief | APROBADO | 2026-12-11 | 0; Q-001, Q-002 y Q-003 respondidas |
| 00 | constitucion | APROBADO (v1 y v2, principios 6 a 9) | 2026-12-12 | 1 (Q-004); Q-005, Q-038 y Q-039 respondidas |
| 02 | alcance | APROBADO (v1 y v2) | 2026-12-12 | 0; Q-034 y Q-035 respondidas |
| 04 | glosario | APROBADO | 2026-12-11 | 0 (Q-015 respondida; DNI/CE agregado por Q-026) |
| 05 | preguntas-abiertas | APROBADO | 2026-12-12 | 2 (Q-004, Q-042 baja); Q-001, Q-002, Q-003, Q-032, Q-033 y Q-034 a Q-041 respondidas; ninguna alta. Q-001 quitada del resumen (H-14) |
| 03 | reglas-de-negocio | APROBADO (RN-012 y RN-019 el 2026-12-12, por Q-002); ajustes Q-023 y Q-026 confirmados | 2026-12-12 | 0 |
| 06 | user-stories | APROBADO | 2026-12-11 | 0 (Q-002 respondida) |
| 07 | architecture | APROBADO (v1: Next.js + Supabase + Vercel, Q-029); v2 APROBADA (D-014 a D-022; ajustada por H-07, H-09 a H-13) | 2026-12-12 | 0; Q-002, Q-034, Q-036 y Q-037 respondidas |
| 09 | ui-spec | APROBADO | 2026-12-12 | 0 (Q-002 respondida) |
| 08 | backlog | APROBADO (v1); v2 APROBADA (T-059 a T-087, 33 h; ajustada por H-07 a H-13) | 2026-12-12 | 1 (Q-004); Q-002 respondida (T-055 en versión demo es la final); Q-035, Q-040 y Q-041 respondidas |
| 10 | validation-log | APROBADO (v1 y v2) | 2026-12-12 | 1 (Q-004). H-01 cerrado (2026-12-12); H-02 a H-06 corregidos; H-07 a H-14 corregidos (2026-12-12) |

Notas para documentos siguientes (dadas por el usuario en la intake):
- Reglas de ejemplo para 03: citas de 30 min, de 8:00 a 18:00, de lunes a sábado; un médico no tiene dos citas en el mismo horario; el paciente cancela hasta 2 h antes (después, llama); máximo 2 citas activas por paciente el mismo día.
- Historias de ejemplo para 06: el paciente ve horarios libres; el paciente cancela con anticipación; la recepcionista ve la agenda del día.
- Para 07: stack simple (proyecto de diplomado). Cambiado al trabajar 08 (Q-029): Next.js + Supabase + Vercel con datos ficticios.
- Para 02 (dado en la constitución): tamaño moderado; ni producto grande ni MVP mínimo. Debe alcanzar para aplicar lo aprendido en el diplomado.
- Para 03 (dado en 02-alcance, Q-012): si la recepcionista quita un horario del médico que ya tiene citas, el sistema cancela esas citas y envía un correo a cada paciente.
