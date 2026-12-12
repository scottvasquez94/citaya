# 10 · Registro de validación
Estado: APROBADO (2026-12-11, por el usuario). Revisión del 2026-12-11.

Revisión hecha por el agente contra el checklist final. Las reglas, las historias y el backlog se revisaron con un conteo automático; el resto, leyendo los documentos. Los hallazgos (H-NNN) se corrigen solo con la confirmación del usuario. El usuario confirmó corregir H-02 a H-06 (2026-12-11).

| Documento | Estado | Revisado por | Fecha | Hallazgos abiertos |
|---|---|---|---|---|
| 01-project-brief | APROBADO | Usuario | 2026-12-11 | Q-002, Q-003 (Q-001 respondida el 2026-12-11). H-03 corregido. |
| 00-constitucion | APROBADO | Usuario | 2026-12-11 | Q-004. H-02 y H-03 corregidos. |
| 02-alcance | APROBADO | Usuario | 2026-12-10 | Ninguno. Se agregó F-11 con confirmación del usuario (Q-017). |
| 04-glosario | APROBADO | Usuario | 2026-12-11 | Ninguno. H-03, H-04 y H-05 corregidos. |
| 05-preguntas-abiertas | APROBADO | Usuario | 2026-12-11 | 3 abiertas: Q-002 (alta), Q-003 (baja), Q-004 (media; aproximada: fines de febrero o marzo de 2027, sin confirmar); Q-001 respondida el 2026-12-11. H-06 corregido. |
| 03-reglas-de-negocio | APROBADO (excepto RN-012 y RN-019) | Usuario | 2026-12-11 | RN-001 a RN-022, todas con EARS, ejemplo, contraejemplo y fuente. Q-002 (alta) impide aprobar RN-012 y RN-019. |
| 06-user-stories | APROBADO | Usuario | 2026-12-11 | US-001 a US-012, todas con DADO/CUANDO/ENTONCES, reglas y contraejemplo. Las 22 reglas aparecen en al menos una historia. Abierta: Q-002 (alta). |
| 07-architecture | APROBADO | Usuario | 2026-12-11 | Next.js + Supabase + Vercel (solo datos ficticios) + Mailtrap; D-001 a D-013. Sin restos del stack anterior fuera de la nota de cambio. Abierta: Q-002 (alta). |
| 09-ui-spec | APROBADO | Usuario | 2026-12-11 | P-01 a P-14; cubre US-001 a US-012. Abierta: Q-002 (alta). 2026-12-11: se agregaron `MEDICO_NOMBRE_LONGITUD` y `MEDICO_ESPECIALIDAD_LARGA` al catálogo (Q-030), y `MEDICO_NO_ATIENDE` (Q-031), con confirmación del usuario. |
| 08-backlog | APROBADO | Usuario | 2026-12-11 | 55 tareas: T-001 a T-054 con estimado (62,5 h; la mayor, 1,5 h) y prueba; T-055 bloqueada por Q-002, sin prueba ni estimado. Cubre RN-001 a RN-022 y US-001 a US-012. Abierta: Q-004. 2026-12-11: se agregaron T-056 y T-057 (restricciones de 07 sin tarea), con confirmación del usuario. 2026-12-11: T-054 hecha (publicada en Vercel) y T-058 (diseño Tailwind + shadcn/ui) agregada y hecha, a pedido del usuario. T-055 hecha en versión demo (aviso de demostración); Q-001 respondida. |
| 10-validation-log | APROBADO | Usuario | 2026-12-11 | H-01 abierto (Q-002). H-02 a H-06 corregidos el 2026-12-11 con confirmación del usuario. |

## Checklist final
- [x] Cada RN tiene ID, EARS, ejemplo y contraejemplo. (22 de 22; además, todas tienen fuente.)
- [x] Cada US enlaza sus RN. (12 de 12; todas las RN de 03 aparecen en alguna US y ninguna US cita una RN que no exista.)
- [x] Cada T cubre una RN o US y es menor a 2 horas. (54 de 54 con estimado; T-055 está bloqueada por Q-002 y se completa al resolverla.)
- [ ] No hay preguntas de prioridad alta abiertas. **No se cumple:** Q-002 (Ley 29733) sigue abierta (H-01).
- [x] No hay secretos ni datos personales reales. (Sin llaves, contraseñas ni URL de proyectos. Correos `@ejemplo.com`, documentos `0000…` y teléfono `900000000`, todos ficticios.)

## Hallazgos
| ID | Documento | Hallazgo | Prioridad | Propuesta | Estado |
|---|---|---|---|---|---|
| H-01 | 05 (afecta a 03, 06, 07, 08, 09) | Q-002 (alta) sigue abierta: no se puede aprobar RN-012 ni RN-019, T-055 está hecha solo en versión demo (aviso de demostración) y la app no se usa con pacientes reales. | alta | Consultar a legal. Hasta entonces, la demo solo usa datos ficticios (07, D-002). | abierto |
| H-02 | 00-constitucion | La sección "Lo que el agente puede hacer sin aprobación" dice "Pendiente: ver Q-005", pero Q-005 está respondida desde el 2026-12-11. | media | Copiar la respuesta de Q-005: escribir código y pruebas, crear datos ficticios y crear migraciones nuevas; instalar dependencias pide aprobación. | corregido (2026-12-11): respuesta de Q-005 en 00; instalar dependencias pasó a "nunca sin aprobación" |
| H-03 | 00, 01, 04 | Dicen que se guarda el "DNI", pero desde Q-026 se acepta DNI o carné de extranjería (CE). 04 ya lo dice en la fila "DNI", no en la fila "Datos de identificación y contacto". | baja | Cambiar "DNI" por "documento (DNI o CE)" en el principio 1 de 00, en 01 y en esa fila de 04. | corregido (2026-12-11): 00, 01 y 04 (también la fila "Paciente" de 04) |
| H-04 | 04 y 08 | El ejemplo de 04 usa `ana@ejemplo.test`; la prueba de T-007 exige que todos los correos terminen en `@ejemplo.com`. | baja | Usar un solo dominio ficticio. Ambos están reservados para ejemplos; basta con elegir uno. | corregido (2026-12-11): se usa solo `@ejemplo.com` |
| H-05 | 04-glosario | Cuatro ejemplos dicen "lunes 15/12"; el 15/12/2026 es martes. Los demás documentos usan lunes 14/12 y martes 15/12. | baja | Cambiar a "lunes 14/12". | corregido (2026-12-11): 5 ejemplos de 04 pasan a 14/12; nota de 05 actualizada |
| H-06 | 05-preguntas-abiertas | En la tabla, Q-026 aparece antes de Q-025. | baja | Reordenar las filas. | corregido (2026-12-11) |

## Estado general
- Todos los documentos están APROBADOS (02 el 2026-12-10; el resto el 2026-12-11, por el usuario). Solo RN-012 y RN-019 de 03 siguen en BORRADOR hasta resolver Q-002 (alta).
- Para empezar a programar (fase 0 de 08) no hace falta resolver Q-002: la demo usa solo datos ficticios. Sí hace falta antes de usar la app con pacientes reales.
- Q-004 (fecha de entrega) impide repartir el backlog por semanas.
