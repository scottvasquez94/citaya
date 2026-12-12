# 08 · Backlog de tareas
Estado: APROBADO (2026-12-11, por el usuario)

Regla: cada tarea dura menos de 2 horas, cubre una RN o US, y tiene una prueba que falla antes de escribir código.

Stack: Next.js + Supabase + Vercel (07, Q-029). Pruebas con Vitest. Las pruebas de base de datos corren contra Supabase local. Cada prueba lleva en su nombre el ID de la regla o la historia (07, D-010), por ejemplo `RN-008 · la segunda reserva del mismo espacio falla`.
Datos de las pruebas: ficticios (principio 5). Fechas: lunes 14/12/2026 y siguientes; "hoy" = viernes 11/12/2026, salvo que la prueba diga otra cosa.
Orden: las fases van en orden y cada tarea depende de las anteriores de su fase. Sin fecha de entrega (Q-004 abierta), no se asignan fechas.
Estimado: horas de trabajo de una persona, incluida la prueba.

## Fase 0 · Base del proyecto y base de datos
| ID | Tarea | Cubre | Prueba que falla primero | Estimado | Estado |
|---|---|---|---|---|---|
| T-001 | Crear el proyecto Next.js (TypeScript, App Router) con Vitest, `npm test`, `.env.example` sin valores y `.gitignore` con `.env*`. Requiere aprobar la instalación de dependencias (Q-005). Agregar la utilidad de hora de Lima: `inicioDeEspacio(fecha, hora)` y `ahoraLima()`. | RN-010 | `inicioDeEspacio('2026-12-14', '09:00')` devuelve `2026-12-14T14:00:00Z` (UTC−5, D-010). | 1,5 h | hecha (2026-12-11) |
| T-002 | Configurar Supabase local (`npx supabase init` y `start`) y la migración con las tablas `medicos`, `horarios_atencion`, `fechas_quitadas` y `citas` de 07, con sus `check` de estado, `cancelada_por` y `tipo_documento`. | RN-017 | Guardar una cita cancelada sin `cancelada_por`, o con `cancelada_por = 'admin'`, da error de la base de datos. | 1,5 h | hecha (2026-12-11) |
| T-003 | Índice único parcial sobre (medico_id, fecha, hora_inicio) donde `estado = 'reservada'` (D-004). | RN-008 | Guardar dos citas reservadas del Dr. A el lunes 14/12 a las 9:00 da el error `23505`; una cancelada y una reservada en ese espacio sí se guardan. | 0,5 h | hecha (2026-12-11) |
| T-004 | Restricción única sobre `codigo_cancelacion`. | RN-013 | Guardar dos citas con el código `K7MQ2XPA` da el error `23505`. | 0,5 h | hecha (2026-12-11) |
| T-005 | Activar RLS en las cuatro tablas, sin políticas para el rol anónimo (D-011). | RN-020 | Con la llave pública (anónima), `select` de `citas` no devuelve ninguna fila aunque haya citas, y un `insert` falla. | 1 h | hecha (2026-12-11) |
| T-006 | Prueba de las columnas de `citas`: solo las de 07, sin campos de salud. | RN-019 (BORRADOR) | La lista de columnas de `citas` es exactamente la de 07; una columna llamada `motivo` o `sintomas` hace fallar la prueba. Puede cambiar con Q-002. | 0,5 h | hecha (2026-12-11) |
| T-007 | Script de datos ficticios para la demo (`npm run datos-demo`): 2 médicos, horarios y citas de ejemplo. | US-006 | Todos los correos del script terminan en `@ejemplo.com` y todos los documentos empiezan con `0000`; la prueba falla si el script no existe. | 1 h | hecha (2026-12-11) |
| T-056 | `check` en `horarios_atencion`: día de lunes a sábado (1 a 6), de 8:00 a 18:00, inicio y fin en :00 o :30, fin después del inicio. Es la última barrera si falla `validarHorario` (07, modelo de datos). Agregada el 2026-12-11 (faltaba en el backlog). | RN-002, RN-003 | Guardar "Dra. B, domingo (7) de 9:00 a 13:00", "Dr. A, viernes de 17:00 a 19:00", "Dr. A, martes de 8:15 a 12:00" o "de 12:00 a 10:00" da el error `23514`; "Dra. B, sábado de 9:00 a 13:00" se guarda. | 0,5 h | hecha (2026-12-11) |
| T-057 | Restricción única sobre (medico_id, fecha) en `fechas_quitadas` (07, modelo de datos). Agregada el 2026-12-11 (faltaba en el backlog). | RN-005 | Quitar dos veces el 21/12 del Dr. A da el error `23505`; quitar el 21/12 de la Dra. B sí se guarda. | 0,5 h | hecha (2026-12-11) |

## Fase 1 · Médicos y horarios (`src/medicos`)
| ID | Tarea | Cubre | Prueba que falla primero | Estimado | Estado |
|---|---|---|---|---|---|
| T-008 | Regla `validarMedico`: nombre de 2 a 100 caracteres (obligatorio), especialidad hasta 60 (opcional). Servicio `registrarMedico`. | US-009 | Nombre vacío devuelve `MEDICO_NOMBRE_OBLIGATORIO`; "Dra. B" sin especialidad se guarda. | 1 h | hecha (2026-12-11) |
| T-009 | Regla `validarHorario`: lunes a sábado, de 8:00 a 18:00. | RN-002 | "Dra. B, domingo de 9:00 a 13:00" y "Dr. A, viernes de 17:00 a 19:00" devuelven `HORARIO_FUERA_DEL_CONSULTORIO`; "Dra. B, sábado de 9:00 a 13:00" pasa. | 1 h | hecha (2026-12-11) |
| T-010 | Regla `validarHorario`: inicio y fin en :00 o :30, y fin después del inicio. | RN-003 | "Dr. A, martes de 8:15 a 12:00" devuelve `HORARIO_NO_MEDIA_HORA`; de 12:00 a 10:00 devuelve `HORARIO_INICIO_MAYOR`. | 0,5 h | hecha (2026-12-11) |
| T-011 | Regla de cruces del mismo médico el mismo día de la semana. | RN-004 | Con "Dr. A, lunes de 8:00 a 12:00", registrar "Dr. A, lunes de 11:00 a 13:00" devuelve `HORARIO_CRUZADO`; "Dr. A, lunes de 14:00 a 18:00" y "Dra. B, lunes de 11:00 a 13:00" pasan. | 1 h | hecha (2026-12-11) |
| T-012 | Servicio `registrarHorario`: valida con T-009 a T-011 y guarda. | US-010 | Después de registrar "Dr. A, lunes de 14:00 a 18:00", sus espacios del lunes 14/12 incluyen 14:00 y 17:30. | 1 h | hecha (2026-12-11); la prueba de espacios está en T-013 |
| T-013 | Función `espaciosDeMedico(medico, fecha)`: espacios de 30 minutos de sus horarios de ese día de la semana; ninguno si la fecha está quitada. | RN-001 | "Dr. A, lunes de 8:00 a 10:00" da 8:00, 8:30, 9:00 y 9:30 el lunes 14/12; con el 21/12 quitado, ese día da una lista vacía. | 1 h | hecha (2026-12-11) |
| T-014 | Regla `validarQuitarFecha`: hoy o futura, una sola vez por médico y fecha, y solo en días en que el médico atiende. | RN-005 | Quitar el lunes 7/12 devuelve `FECHA_PASADA`; quitar dos veces el 21/12 devuelve `FECHA_YA_QUITADA`; el lunes 14/12 a las 7:00 se puede quitar ese mismo día. | 1 h | hecha (2026-12-11) |
| T-015 | Función SQL `quitar_fecha(medico, fecha, ahora)`: en una transacción guarda la fecha quitada y cancela, con `cancelada_por = 'sistema'`, las citas reservadas que todavía no empezaron. Devuelve las citas canceladas. | RN-006 | Con 3 citas del Dr. A el lunes 21/12, las 3 quedan canceladas por "sistema". A las 10:15 del lunes 14/12, la cita de las 10:00 sigue reservada y la de las 10:30 se cancela. | 1,5 h | hecha (2026-12-11) |
| T-016 | Servicio `quitarFecha`: llama a `quitar_fecha` y envía el correo de cancelación de cada cita (con el enviador de T-027); si uno falla, marca `correo_no_enviado` en esa cita. | RN-022 | Con un enviador falso que falla en el segundo correo: las 3 citas quedan canceladas, se registran 2 envíos y solo la segunda cita queda con `correo_no_enviado = true`. | 1 h | hecha (2026-12-11); hizo la parte de T-027 indicada allí |

## Fase 2 · Espacios libres y reservas (`src/citas`)
| ID | Tarea | Cubre | Prueba que falla primero | Estimado | Estado |
|---|---|---|---|---|---|
| T-017 | Función `espaciosLibres(medico, fecha, ahora, canal = 'web')`: quita los espacios reservados, las fechas fuera de los 30 días y, en la web, los que empiezan en menos de 1 hora. | RN-009 | Hoy 11/12, el 15/01 da una lista vacía y el 8/01 no. | 1 h | hecha (2026-12-11); el día 30 cuenta (Q-032) |
| T-018 | Agregar a T-017 la anticipación de 1 hora en la web. | RN-010 | A las 9:50 del lunes 14/12, el espacio de las 10:00 no aparece; a las 8:50 sí aparece. | 0,5 h | hecha (2026-12-11) |
| T-019 | Agregar a T-017 el canal `recepcion`: muestra los espacios libres que todavía no empezaron. | RN-021 | A las 10:40, con canal `recepcion`, aparece el espacio de las 11:00; a las 11:10, no. | 0,5 h | hecha (2026-12-11) |
| T-020 | Agregar a T-017 que no aparezcan los espacios reservados ni los de fechas quitadas. | RN-007 | Con la cita de las 9:00 reservada, el lunes 14/12 da 8:00, 8:30, 9:30… sin 9:00 (US-001). Con el 21/12 quitado, da una lista vacía. | 0,5 h | hecha (2026-12-11) |
| T-021 | Regla `validarDatosPaciente`: nombre (2 a 100), tipo DNI o CE, DNI de 8 números, CE de 9 a 12 letras o números (sin espacios, en mayúsculas), teléfono de 7 a 15 números con espacios y "+" al inicio (D-013), correo válido. | RN-012 (BORRADOR) | Sin correo devuelve `DATO_OBLIGATORIO`; DNI "0000001" o "0000000A" devuelve `DNI_INVALIDO`; CE "00000001" devuelve `CE_INVALIDO`; teléfono "12345" devuelve `TELEFONO_INVALIDO`. | 1,5 h | hecha (2026-12-11); NOMBRE_LONGITUD provisional (Q-033) |
| T-022 | Función `generarCodigo()` con `crypto.randomInt` (D-009). | RN-013 | 1000 códigos cumplen `^[A-HJKMNP-Z2-9]{8}$` (sin 0, O, 1, I, L). | 0,5 h | hecha (2026-12-11) |
| T-023 | Función SQL `reservar_cita(...)`: comprueba que el espacio pertenece a un horario vigente del médico y lo guarda. Si el índice de T-003 falla, devuelve `ESPACIO_TOMADO`. | RN-007 | Reservar al Dr. A a las 13:00 si su horario termina a las 12:00 devuelve `ESPACIO_NO_DISPONIBLE`; reservar el espacio ya reservado devuelve `ESPACIO_TOMADO`. | 1,5 h | hecha (2026-12-11) |
| T-024 | Agregar a `reservar_cita` el bloqueo por documento y fecha (`pg_advisory_xact_lock`) y el límite de 2 citas activas por día. | RN-011 | El DNI 00000001 con 2 citas activas el lunes 14/12: la tercera devuelve `LIMITE_DIARIO`. Con una de ellas cancelada, sí se acepta. El CE 000000001 no suma con el DNI 00000001. | 1,5 h | hecha (2026-12-11) |
| T-025 | Prueba de concurrencia: dos llamadas a la vez a `reservar_cita`. | US-003 | Dos reservas simultáneas del Dr. A, lunes 14/12, 9:00: una devuelve la cita y la otra `ESPACIO_TOMADO`; queda una sola cita reservada. Dos reservas simultáneas del mismo DNI, que ya tiene 1 cita ese día, en espacios distintos: solo una se acepta. | 1,5 h | hecha (2026-12-11) |
| T-026 | Servicio `reservarCita(datos, canal, ahora)`: valida datos (T-021), plazo de 30 días (RN-009), anticipación según el canal (RN-010 o RN-021), genera el código y llama a `reservar_cita`. | US-007 | Con canal `recepcion` a las 10:40, el espacio de las 11:00 se reserva; con canal `web`, devuelve `ANTICIPACION_INSUFICIENTE`; a las 11:10 con canal `recepcion`, `ESPACIO_INICIADO`. | 1,5 h | hecha (2026-12-11) |
| T-027 | Parte `src/correos`: interfaz `Enviador` con un enviador SMTP (`nodemailer` hacia Mailtrap) y uno falso para pruebas. Correo de confirmación con médico, fecha, hora y código. (2026-12-11, con confirmación del usuario: la interfaz `Enviador`, el enviador falso y el correo de cancelación se hicieron en T-016, y el correo de confirmación con su prueba, en T-028; aquí queda solo el enviador SMTP.) | RN-013 | Con el enviador falso, reservar envía un correo al paciente cuyo texto incluye "lunes 14/12/2026", "9:00" y el código de la cita. | 1,5 h | hecha (2026-12-11); nodemailer 10. Sin SMTP_HOST la app usa un enviador que falla (marca correo_no_enviado). Probado contra el Mailpit de Supabase local (puerto SMTP 54325 expuesto en config.jsonc). |
| T-028 | Conectar el correo de confirmación a `reservarCita`, después de que la función SQL termina; si falla, marcar `correo_no_enviado` y devolver la cita igual. | RN-022 | Con un enviador que falla: la cita queda reservada, el servicio devuelve el código y `correo_no_enviado = true`. | 1 h | hecha (2026-12-11); con el correo de confirmación de T-027 |

## Fase 3 · Cancelaciones (`src/citas`)
| ID | Tarea | Cubre | Prueba que falla primero | Estimado | Estado |
|---|---|---|---|---|---|
| T-029 | Servicio `buscarPorCodigo(codigo)`: quita espacios y guiones, pasa a mayúsculas y devuelve solo médico, fecha, hora, nombre y estado de esa cita. | RN-015 | "k7mq-2xpa" encuentra la cita `K7MQ2XPA`; el resultado no tiene documento, teléfono ni correo; un código inexistente devuelve `CODIGO_NO_VALIDO`. | 1 h | hecha (2026-12-11) |
| T-030 | Función SQL `cancelar_cita(id, cancelada_por)`: pasa a cancelada en una transacción, sin borrar la fila; si ya está cancelada, devuelve `CITA_YA_CANCELADA`. | RN-018 | Después de cancelar la cita de las 9:00, la fila sigue existiendo con estado cancelada y el mismo espacio se puede reservar otra vez. | 1 h | hecha (2026-12-11) |
| T-031 | Servicio `cancelarComoPaciente(codigo, ahora)`: solo si faltan al menos 2 horas; registra "paciente". | RN-014 | Cita a las 9:00: a las 7:00 se cancela con `cancelada_por = 'paciente'`; a las 7:30 devuelve `PLAZO_CANCELACION` y la cita sigue reservada. | 1 h | hecha (2026-12-11); Exactamente 2 horas antes sí se puede ("hasta 2 h antes"). Si la cita ya está cancelada, CITA_YA_CANCELADA va antes que el plazo. |
| T-032 | Servicio `cancelarComoRecepcionista(id, ahora)`: solo antes de la hora de inicio; registra "recepcionista". | RN-016 | Cita a las 9:00: a las 8:45 se cancela con `cancelada_por = 'recepcionista'`; a las 9:10 devuelve `CITA_INICIADA`. | 1 h | hecha (2026-12-11) |
| T-033 | Correo de cancelación en T-031 y T-032; si falla, marcar `correo_no_enviado`. | RN-017 | Las dos cancelaciones envían un correo al paciente con la fecha y la hora; con el enviador que falla, la cita queda cancelada y marcada. (Cubre también RN-018 y RN-022.) | 1 h | hecha (2026-12-11); El código se escribió junto con T-031/T-032; se comprobó que las pruebas fallan si no se envía el correo. |

## Fase 4 · Cuentas y acceso (`src/cuentas`)
| ID | Tarea | Cubre | Prueba que falla primero | Estimado | Estado |
|---|---|---|---|---|---|
| T-034 | Script `npm run crear-recepcionista`: pide correo y contraseña por la terminal y crea el usuario con la API de administración de Supabase (D-012). Desactivar el registro público en `supabase/config.toml`. | US-005 | Con la llave pública, `signUp` de un usuario nuevo falla; después de correr el script con datos ficticios, ese usuario puede iniciar sesión. | 1,5 h | hecha (2026-12-11); El registro público se desactivó en supabase/config.jsonc (esta versión de la CLI no usa config.toml). En Supabase en la nube se desactiva en el panel al publicar (T-054). |
| T-035 | `middleware.ts`: toda ruta `/recepcion/*` sin sesión redirige a `/ingresar?siguiente=<ruta>` con "Inicie sesión para continuar". | RN-020 | `GET /recepcion/agenda` sin sesión responde con una redirección a `/ingresar` y el cuerpo no contiene datos de pacientes. | 1 h | hecha (2026-12-11); src/middleware.ts con @supabase/ssr; además recepcion/layout.tsx vuelve a comprobar la sesión. ?siguiente solo acepta rutas /recepcion (evita redirigir a otro sitio). |
| T-036 | Pantalla P-08 (iniciar sesión) y "Cerrar sesión". | US-005 | Con una contraseña incorrecta se ve "Usuario o contraseña incorrectos." y el campo de contraseña queda vacío; con la correcta, lleva a `/recepcion/agenda`. | 1,5 h | hecha (2026-12-11); P-08 en /ingresar. El usuario es el correo de la cuenta. Las páginas públicas pasaron al grupo de rutas (publico) para separar los encabezados; las direcciones no cambiaron. Probado sin JavaScript contra la app. |

## Fase 5 · Pantallas públicas
| ID | Tarea | Cubre | Prueba que falla primero | Estimado | Estado |
|---|---|---|---|---|---|
| T-037 | Diseño base: encabezado público, CSS propio, "Saltar al contenido", `lang="es-PE"`, páginas 404 y 500 con `TELEFONO_CONSULTORIO` (D-013). | US-001 | La página 500 muestra el teléfono del ajuste y no muestra detalles técnicos. | 1,5 h | hecha (2026-12-11); Rutas públicas elegidas por el agente: / (P-01) y /cancelar (P-05). Si falta TELEFONO_CONSULTORIO, el texto dice 'llame al consultorio' sin número. |
| T-038 | P-01 · Elegir médico y fecha. | US-001 | Solo se listan los médicos con al menos un horario, con su especialidad; la fecha máxima del campo es hoy + 30 días. | 1,5 h | hecha (2026-12-11); El formulario se envía por GET a / y, si es válido, redirige a /espacios?medico=&fecha= (P-02). Probado en la app con los datos de la demo. |
| T-039 | P-02 · Espacios libres, con "Día anterior", "Día siguiente" y los estados vacíos. | US-001 | El HTML del lunes 14/12 del Dr. A no muestra 9:00 (reservada) ni ningún nombre de paciente; el 21/12 (quitado) muestra "El Dr. A no atiende el lunes 21/12". | 1,5 h | hecha (2026-12-11); Probado en la app con los datos de la demo. |
| T-040 | P-03 · Datos para reservar: formulario con Server Action, resumen de errores con foco y datos conservados. Sin campos de salud. | US-002 | Enviar sin correo muestra "Escriba su correo." y conserva el nombre escrito; el formulario no tiene campos de motivo ni síntomas. | 1,5 h | hecha (2026-12-11); Usa NOMBRE_LONGITUD provisional (Q-033). Para DATO_OBLIGATORIO del tipo de documento: 'Elija su tipo de documento.' (solo si se altera el formulario; DNI viene marcado). |
| T-041 | P-03 → P-02 cuando el espacio ya fue tomado, con el mensaje en `role="alert"`. | US-003 | Si el espacio se reserva entre que se abre P-03 y se envía, se vuelve a P-02 con "Ese horario ya fue tomado. Elija otro." y sin ese espacio. | 1 h | hecha (2026-12-11) |
| T-042 | P-04 · Cita reservada: POST → redirección → GET; el código solo se muestra en la sesión del navegador que reservó; variante con correo no enviado. | US-002 | Recargar P-04 no crea otra cita; abrir la misma dirección desde otra sesión no muestra el código. Con el correo fallido, se ve "No pudimos enviarle el correo de confirmación". | 1,5 h | hecha (2026-12-11); La cookie (de sesión, httpOnly) guarda id y código; P-04 muestra la cita solo si coinciden. Sin SMTP (T-027) la app marca todos los correos como no enviados y muestra esa variante. Probado sin JavaScript contra la app. |
| T-043 | P-05 y P-06 · Ingresar código y confirmar. P-06 no muestra el botón de cancelar si faltan menos de 2 horas, y vuelve a validar al confirmar. | US-004 | Con un código inexistente se ve "El código no es válido…" sin datos; a las 7:30 para una cita de las 9:00, P-06 muestra el mensaje con el teléfono y no tiene el botón "Sí, cancelar mi cita". | 1,5 h | hecha (2026-12-11); P-05, P-06 y P-07 son un solo flujo en /cancelar (Server Action); el código viaja en el formulario, no en la dirección. Probado sin JavaScript contra la app. |
| T-044 | P-07 · Cita cancelada, con la variante de correo no enviado. | US-004 | Después de confirmar a las 7:00, se ve "Su cita del lunes 14/12/2026 a las 9:00 con el Dr. A fue cancelada." y el espacio vuelve a aparecer en P-02. | 1 h | hecha (2026-12-11); Sin correo enviado, P-07 muestra la misma oración sin 'Le enviamos un correo de confirmación.' |

## Fase 6 · Pantallas de la recepcionista
| ID | Tarea | Cubre | Prueba que falla primero | Estimado | Estado |
|---|---|---|---|---|---|
| T-045 | Servicio `agendaDelDia(fecha)`: una fila por espacio y una columna por médico, con los estados Libre, Reservada, Cancelada (con quién canceló), Correo no enviado, Sin horario y Horario quitado. | US-006 | Lunes 14/12: el Dr. A tiene 3 reservadas y la Dra. B 2 reservadas y 1 cancelada por "paciente"; si el espacio de las 10:00 se canceló y se volvió a reservar, la celda tiene primero la reservada y después la cancelada. | 1,5 h | hecha (2026-12-11); Columnas: médicos con horario ese día de la semana o con citas ese día. Una cancelada sin nueva reserva deja el espacio libre y se muestra debajo. |
| T-046 | P-09 · Agenda del día: tabla con `<caption>` y `<th scope>`, navegación por fecha, resumen del día y marca "⚠ Correo no enviado: llamar al paciente". | US-006 | El HTML tiene una `<table>` con un `<th scope="col">` por médico; una cita con `correo_no_enviado` muestra el texto de la marca; el resumen dice "2 con correo no enviado" cuando hay dos. (Cubre también RN-022.) | 1,5 h | hecha (2026-12-11) |
| T-047 | P-10 · Reservar en nombre del paciente (canal `recepcion`). | US-007 | A las 10:40 se reserva el espacio de las 11:00 y se vuelve a P-09 con "Cita reservada. Código: … Díctelo al paciente."; el enlace "Reservar" no aparece en espacios que ya empezaron. | 1,5 h | hecha (2026-12-11) |
| T-048 | P-11 · Confirmar cancelación (recepcionista). | US-008 | A las 8:45 la cita de las 9:00 se cancela y P-09 la muestra en gris con "Cancelada por: recepcionista"; a las 9:10 el botón "Cancelar" no aparece. | 1 h | hecha (2026-12-11) |
| T-049 | P-12 · Médicos: lista y formulario de registro. | US-009 | Registrar "Dra. B" muestra "Médico registrado. Ahora registre sus horarios."; un médico sin horarios dice "Sin horarios: no aparece para los pacientes". | 1,5 h | hecha (2026-12-11) |
| T-050 | P-13 · Horarios de un médico: horarios semanales (listas de lunes a sábado y de 8:00 a 18:00 cada 30 minutos) y fechas sin atención. | US-010 | Registrar "lunes de 11:00 a 13:00" con un horario de 8:00 a 12:00 muestra "Se cruza con otro horario de Dr. A el lunes: 8:00 a 12:00."; la lista de días no tiene domingo. | 1,5 h | hecha (2026-12-11) |
| T-051 | P-14 · Confirmar quitar el horario de una fecha: lista de citas que se cancelarán y las que ya empezaron. | US-011 | Con 3 citas el lunes 21/12, el botón dice "Quitar horario y cancelar 3 citas"; al confirmar, vuelve a P-13 con "Horario quitado. Se cancelaron 3 citas." | 1,5 h | hecha (2026-12-11); Probado de punta a punta (P-08 → P-09 → P-10 → P-11, P-12 → P-13 → P-14) sin JavaScript contra la app. Los avisos que vuelven a P-09/P-13 viajan en una cookie de un solo uso, no en la dirección. |

## Fase 7 · Calidad y publicación
| ID | Tarea | Cubre | Prueba que falla primero | Estimado | Estado |
|---|---|---|---|---|---|
| T-052 | Prueba de accesibilidad básica de las 14 pantallas (WCAG 2.1 AA de 09). | US-002 | Cada pantalla tiene `lang="es-PE"`, un solo `<h1>`, el enlace "Saltar al contenido" y un `<label>` para cada campo; la prueba falla si falta uno. | 1,5 h | hecha (2026-12-11); Sin herramientas nuevas: src/app/accesibilidad.test.tsx dibuja las 14 pantallas (y 404/500) dentro de su layout y revisa lang, un solo h1, 'Saltar al contenido' y label por campo. El contraste se verificó calculándolo (T-037); teclado y lector de pantalla quedan para una revisión manual. |
| T-053 | Registros sin datos personales. | RN-020 | Al forzar un error en `reservarCita` con el DNI 00000001, el teléfono 900000000 y el correo ana@ejemplo.com, ninguno aparece en lo que se escribe en la consola. | 1 h | hecha (2026-12-11); reservarCita, cancelarComoPaciente, cancelarComoRecepcionista y quitarFecha registran solo el código y el mensaje (sin details/hint, con correos y números largos tapados) y lanzan ErrorInterno. |
| T-054 | Publicar en Vercel: variables de entorno en Vercel (las carga el dueño del proyecto, D-008), migraciones en el proyecto de Supabase de la demo y datos de T-007. | RN-020 | Después de `npm run build`, los archivos de `.next/static` no contienen `SUPABASE_SERVICE_ROLE_KEY` ni `SMTP_PASSWORD`. En la URL de la demo, `/recepcion/agenda` sin sesión redirige a `/ingresar`. | 1,5 h | hecha (2026-12-11); Publicada en https://citaya-ruddy.vercel.app. 11 migraciones aplicadas con `supabase db push --remote`; se agregó 20261211230000_permisos_service_role.sql porque los proyectos nuevos de Supabase no dan permisos de tablas a service_role. Llaves de tipo nuevo (sb_publishable / sb_secret). Registro público desactivado en el panel. Verificado: inicio lista Dr. A y Dra. B, P-02 muestra espacios, /recepcion/agenda sin sesión → /ingresar; el JS público no contiene sb_secret, sb_publishable ni datos SMTP. |
| T-058 | Diseño visual con Tailwind CSS v4 y shadcn/ui en las 14 pantallas (agregada el 2026-12-11 a pedido del usuario). Mantiene los criterios de 09: 44 px, contraste AA, foco visible, sin JavaScript. | US-002 | Las 481 pruebas de pantallas y de accesibilidad (T-052) siguen pasando con el diseño nuevo; `next build` sin errores. | 3 h | hecha (2026-12-11); tema verde azulado con contrastes anotados en estilos.css; componentes Button, Card, Badge, Table, Alert, Input, Label de shadcn (botones a 44 px); sin modo oscuro; revisado con capturas en escritorio y celular. |
| T-055 | Aviso de privacidad o casilla de consentimiento en P-03 y P-10, y el dato que se deba guardar. Versión demo (2026-12-11, a pedido del usuario): mientras Q-002 siga abierta, un aviso de que es una demostración. | RN-012 (BORRADOR) | P-03 y P-10 muestran "Esta es una demostración. No ingrese datos reales." después del campo Correo y antes del botón "Reservar cita". | 0,5 h | hecha, versión demo (2026-12-11); el aviso legal o el consentimiento de la Ley 29733 siguen pendientes de Q-002 antes de usar la app con pacientes reales. |

## Cobertura
| Regla o historia | Tareas |
|---|---|
| RN-001 | T-013 |
| RN-002 | T-009, T-056 |
| RN-003 | T-010, T-056 |
| RN-004 | T-011 |
| RN-005 | T-014, T-057 |
| RN-006 | T-015, T-016 |
| RN-007 | T-020, T-023 |
| RN-008 | T-003, T-025 |
| RN-009 | T-017 |
| RN-010 | T-001, T-018 |
| RN-011 | T-024, T-025 |
| RN-012 (BORRADOR) | T-021, T-055 |
| RN-013 | T-004, T-022, T-027 |
| RN-014 | T-031 |
| RN-015 | T-029 |
| RN-016 | T-032 |
| RN-017 | T-002, T-033 |
| RN-018 | T-030, T-033 |
| RN-019 (BORRADOR) | T-006, T-040 |
| RN-020 | T-005, T-035, T-053, T-054 |
| RN-021 | T-019, T-026 |
| RN-022 | T-016, T-028, T-033, T-046 |
| US-001 | T-037, T-038, T-039 |
| US-002 | T-040, T-042, T-052 |
| US-003 | T-025, T-041 |
| US-004 | T-043, T-044 |
| US-005 | T-034, T-036 |
| US-006 | T-007, T-045, T-046 |
| US-007 | T-026, T-047 |
| US-008 | T-048 |
| US-009 | T-008, T-049 |
| US-010 | T-012, T-050 |
| US-011 | T-051 |
| US-012 | T-028, T-042, T-046 |

Total: 58 tareas, todas hechas (T-055 en su versión demo; su versión final depende de Q-002). Suma de estimados: 67 horas. T-056 y T-057 se agregaron el 2026-12-11 con confirmación del usuario; van en la fase 0, aunque su número es mayor. T-058 (diseño) se agregó el 2026-12-11 a pedido del usuario.

## Dependencias de preguntas abiertas
| Tareas | Pregunta | Prioridad | Efecto |
|---|---|---|---|
| T-055 (y T-006, T-021 si cambian) | Q-002 | alta | Define el aviso de privacidad o el consentimiento. La demo usa solo datos ficticios hasta resolverla (07, D-002). |
| Planificación | Q-004 | media | Sin fecha de entrega no se reparte el trabajo por semanas. |
