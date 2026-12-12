// Formato de fechas y horas para los textos que lee el paciente (es-PE).

const DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];

/** "2026-12-21" → "lunes 21/12/2026". */
export function formatearFecha(fecha: string): string {
  const [anio, mes, dia] = fecha.split("-");
  const d = new Date(Date.UTC(Number(anio), Number(mes) - 1, Number(dia)));
  return `${DIAS[d.getUTCDay()]} ${dia}/${mes}/${anio}`;
}

/** "09:00:00" o "09:00" → "9:00". */
export function formatearHora(hora: string): string {
  const [h, m] = hora.split(":");
  return `${Number(h)}:${m}`;
}

/** "2026-12-21" → "lunes 21/12" (sin el año, 09 · P-02). */
export function formatearFechaCorta(fecha: string): string {
  return formatearFecha(fecha).slice(0, -5);
}

/**
 * El nombre del médico con artículo, según el título escrito en su nombre:
 * "Dr. A" → "el Dr. A", "Dra. B" → "la Dra. B". Sin título, sin artículo
 * ("Ana Torres"). Con `mayuscula`, para el inicio de una oración.
 */
export function medicoConArticulo(nombre: string, mayuscula = false): string {
  const articulo = /^Dra\.?\s/i.test(nombre) ? "la" : /^Dr\.?\s/i.test(nombre) ? "el" : "";
  if (!articulo) return nombre;
  return `${mayuscula ? articulo[0].toUpperCase() + articulo.slice(1) : articulo} ${nombre}`;
}
