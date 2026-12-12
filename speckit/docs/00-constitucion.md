# 00 · Constitución del proyecto
Estado: APROBADO (2026-12-11, por el usuario)

## Principios (no se negocian)
Ordenados por prioridad. Si dos principios chocan, gana el de número menor.

1. **Privacidad de los datos de los pacientes.** Los datos de salud son sensibles. En v1 solo se guardan datos de identificación y contacto (nombre, documento —DNI o CE—, teléfono y correo), nunca diagnósticos ni datos clínicos. Un paciente solo ve y cancela sus propias citas. Se cumple lo que exija la Ley 29733 (pendiente: Q-002).
2. **Nunca dos citas cruzadas.** Un médico no puede tener dos citas en el mismo horario, aunque dos personas reserven a la vez. Los cruces de horario son el problema principal que hoy causa el cuaderno (ver `01-project-brief`).
3. **Tamaño moderado.** No es un producto grande ni un MVP mínimo. Debe tener el alcance justo para aplicar lo aprendido en el diplomado (reglas de negocio, roles, pruebas y arquitectura ordenada) sin crecer más allá de los módulos del brief: Médicos y horarios, Citas y Pacientes.
4. **Stack simple.** Se usan tecnologías conocidas y con pocas dependencias, porque es el proyecto final de un diplomado. La elección se hace en `07-architecture`.
5. **Datos de prueba ficticios.** Nunca se usan datos reales de pacientes, contraseñas ni llaves, ni en pruebas ni en ejemplos.

## Lo que el agente puede hacer sin aprobación
- Escribir código y pruebas.
- Crear datos ficticios.
- Crear migraciones nuevas.
- (Respuesta a Q-005, 2026-12-11.)

## Lo que el agente nunca hace sin aprobación
- Instalar dependencias o cambiar el archivo de dependencias (Q-005).
- Cambiar reglas de negocio existentes.
- Borrar datos o migraciones ya aplicadas.
- Tocar contraseñas, llaves o configuración de producción.
- Guardar diagnósticos, historias clínicas u otros datos de salud (principio 1).
- Agregar módulos o funciones fuera del alcance acordado (principio 3).

## Restricciones de tiempo
- Fecha límite de entrega: pendiente (Q-004).
