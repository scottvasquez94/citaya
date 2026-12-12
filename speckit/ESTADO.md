# Estado del speckit

Proyecto: CitaYa — reservas de citas web para un consultorio pequeño (2 médicos). Proyecto final de diplomado; stack simple.
Modo: A (nuevo)
Fase actual: TODO LISTO (v2: módulo 2, MCP + RAG; APROBADA por el usuario el 2026-12-12; fase 8 del backlog en curso)
Siguiente documento: ninguno. v2 de 02, 07, 00, 08 y 10 APROBADA por el usuario (2026-12-12). Q-040 respondida: instalador oficial de Poetry con Python 3.12; T-059 y T-060 aprobadas. T-059 y T-060 hechas (2026-12-12). Siguiente trabajo: T-061 (fase 8 de 08 v2). Abierta de la v2: Q-035 (baja). Q-034, Q-036 a Q-040 respondidas.
v1:  Todos APROBADOS (2026-12-11). App publicada en Vercel (T-054). Queda H-01 = Q-002 (alta): RN-012 y RN-019 en BORRADOR; T-055 hecha solo en versión demo (aviso de demostración). Q-001 respondida; abiertas Q-002, Q-003 y Q-004 (entrega aproximada: fines de febrero o marzo de 2027, sin confirmar).

| # | Documento | Estado | Fecha | Preguntas abiertas |
|---|---|---|---|---|
| 01 | project-brief | APROBADO | 2026-12-11 | 2 (Q-002, Q-003); Q-001 respondida |
| 00 | constitucion | APROBADO (v1 y v2, principios 6 a 9) | 2026-12-12 | 1 (Q-004); Q-005, Q-038 y Q-039 respondidas |
| 02 | alcance | APROBADO (v1 y v2) | 2026-12-12 | 1 (Q-035); Q-034 respondida |
| 04 | glosario | APROBADO | 2026-12-11 | 0 (Q-015 respondida; DNI/CE agregado por Q-026) |
| 05 | preguntas-abiertas | APROBADO | 2026-12-12 | 4 (Q-002 a Q-004, Q-035); Q-001, Q-032, Q-033 y Q-034, Q-036 a Q-040 respondidas; 1 alta (Q-002). Q-001 quitada del resumen (H-14) |
| 03 | reglas-de-negocio | APROBADO (excepto RN-012 y RN-019, en BORRADOR por Q-002); ajustes Q-023 y Q-026 confirmados | 2026-12-11 | 1 (Q-002 alta) |
| 06 | user-stories | APROBADO | 2026-12-11 | 1 (Q-002 alta) |
| 07 | architecture | APROBADO (v1: Next.js + Supabase + Vercel, Q-029); v2 APROBADA (D-014 a D-022; ajustada por H-07, H-09 a H-13) | 2026-12-12 | 1 (Q-002 alta); Q-034, Q-036 y Q-037 respondidas |
| 09 | ui-spec | APROBADO | 2026-12-11 | 1 (Q-002 alta) |
| 08 | backlog | APROBADO (v1); v2 APROBADA (T-059 a T-087, 32,5 h; ajustada por H-07 a H-13) | 2026-12-12 | 3 (Q-002 alta: T-055 solo versión demo; Q-004; Q-035 de la v2); Q-040 respondida |
| 10 | validation-log | APROBADO (v1 y v2) | 2026-12-12 | 4 (Q-002 alta, Q-003, Q-004, Q-035). H-01 abierto; H-02 a H-06 corregidos; H-07 a H-14 corregidos (2026-12-12) |

Notas para documentos siguientes (dadas por el usuario en la intake):
- Reglas de ejemplo para 03: citas de 30 min, de 8:00 a 18:00, de lunes a sábado; un médico no tiene dos citas en el mismo horario; el paciente cancela hasta 2 h antes (después, llama); máximo 2 citas activas por paciente el mismo día.
- Historias de ejemplo para 06: el paciente ve horarios libres; el paciente cancela con anticipación; la recepcionista ve la agenda del día.
- Para 07: stack simple (proyecto de diplomado). Cambiado al trabajar 08 (Q-029): Next.js + Supabase + Vercel con datos ficticios.
- Para 02 (dado en la constitución): tamaño moderado; ni producto grande ni MVP mínimo. Debe alcanzar para aplicar lo aprendido en el diplomado.
- Para 03 (dado en 02-alcance, Q-012): si la recepcionista quita un horario del médico que ya tiene citas, el sistema cancela esas citas y envía un correo a cada paciente.
