// T-053 · RN-020 · Registros sin datos personales (07).
// Los errores de Postgres traen en `details` la fila que falló, con el
// documento, el teléfono y el correo del paciente. Aquí solo se escribe el
// código y el mensaje, sin `details` ni `hint`, y con los correos y los
// números largos tapados.

/** Error que sale de un servicio: sin detalles de la base ni datos del paciente. */
export class ErrorInterno extends Error {
  readonly codigo?: string;
  constructor(donde: string, codigo?: string) {
    super(`Error interno en ${donde}${codigo ? ` (código ${codigo})` : ""}.`);
    this.name = "ErrorInterno";
    this.codigo = codigo;
  }
}

const CORREO = /[^\s"'(),<>]+@[^\s"'(),<>]+/g;
const NUMERO_LARGO = /\+?\d[\d ]{5,}\d/g;

/** El mensaje de un error sin correos ni números largos (documentos, teléfonos). */
function mensajeSinDatos(error: unknown): string {
  const mensaje =
    error instanceof Error ? error.message : String((error as { message?: unknown } | null)?.message ?? "sin mensaje");
  return mensaje.replace(CORREO, "[correo]").replace(NUMERO_LARGO, "[número]");
}

function codigoDe(error: unknown): string | undefined {
  const codigo = (error as { code?: unknown } | null)?.code;
  return typeof codigo === "string" ? codigo : undefined;
}

/** Escribe un error en la consola del servidor, sin datos personales. */
export function registrarError(donde: string, error: unknown): void {
  const codigo = codigoDe(error);
  console.error(`[CitaYa] ${donde}:${codigo ? ` ${codigo}` : ""} ${mensajeSinDatos(error)}`);
}

/**
 * Corre un servicio que maneja datos del paciente. Si falla de forma
 * inesperada, registra el error sin datos personales y lanza un ErrorInterno.
 * Los errores esperados (los códigos del catálogo de 09) no pasan por aquí:
 * los servicios los devuelven como resultado.
 */
export async function sinDatosPersonales<T>(donde: string, servicio: () => Promise<T>): Promise<T> {
  try {
    return await servicio();
  } catch (error) {
    if (error instanceof ErrorInterno) throw error;
    registrarError(donde, error);
    throw new ErrorInterno(donde, codigoDe(error));
  }
}
