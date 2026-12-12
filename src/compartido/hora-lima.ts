// Hora de Lima (D-010).
// Perú usa UTC−5 todo el año (no cambia la hora en verano), así que la
// conversión es un desplazamiento fijo. Vercel corre en UTC: nunca se usa la
// zona horaria de la máquina.

const DESPLAZAMIENTO_LIMA_MS = -5 * 60 * 60 * 1000;

const FORMATO_FECHA = /^(\d{4})-(\d{2})-(\d{2})$/;
const FORMATO_HORA = /^(\d{2}):(\d{2})$/;

/** Fecha (AAAA-MM-DD) y hora (HH:MM) tal como se leen en Lima. */
export type FechaHoraLima = { fecha: string; hora: string };

/**
 * Instante UTC en que empieza un espacio dado en hora de Lima.
 * Ejemplo: inicioDeEspacio('2026-12-14', '09:00') → 2026-12-14T14:00:00Z.
 */
export function inicioDeEspacio(fecha: string, hora: string): Date {
  const f = FORMATO_FECHA.exec(fecha);
  const h = FORMATO_HORA.exec(hora);
  if (!f) throw new Error(`Fecha inválida (se espera AAAA-MM-DD): ${fecha}`);
  if (!h) throw new Error(`Hora inválida (se espera HH:MM): ${hora}`);

  const [anio, mes, dia] = [Number(f[1]), Number(f[2]), Number(f[3])];
  const [horas, minutos] = [Number(h[1]), Number(h[2])];
  if (horas > 23 || minutos > 59) throw new Error(`Hora inválida: ${hora}`);

  // Se arma la hora "de pared" como si fuera UTC y se comprueba que la fecha
  // exista (por ejemplo, 2026-02-30 no existe).
  const pared = Date.UTC(anio, mes - 1, dia, horas, minutos);
  const comprobacion = new Date(pared);
  if (
    comprobacion.getUTCFullYear() !== anio ||
    comprobacion.getUTCMonth() !== mes - 1 ||
    comprobacion.getUTCDate() !== dia
  ) {
    throw new Error(`Fecha inexistente: ${fecha}`);
  }

  return new Date(pared - DESPLAZAMIENTO_LIMA_MS);
}

/**
 * Fecha y hora de Lima de un instante. Sin argumento, usa el instante actual.
 * Las reglas reciben `ahora` como parámetro (D-010); esta función solo se
 * llama sin argumento en el borde (Server Actions y servicios).
 */
export function ahoraLima(instante: Date = new Date()): FechaHoraLima {
  const pared = new Date(instante.getTime() + DESPLAZAMIENTO_LIMA_MS);
  const iso = pared.toISOString(); // AAAA-MM-DDTHH:MM:SS.sssZ
  return { fecha: iso.slice(0, 10), hora: iso.slice(11, 16) };
}

/** La fecha tiene formato AAAA-MM-DD y existe (2026-02-30 no existe). */
export function esFechaValida(fecha: string): boolean {
  try {
    inicioDeEspacio(fecha, "00:00");
    return true;
  } catch {
    return false;
  }
}

/** "2026-12-14" + 1 → "2026-12-15" (fechas de calendario, sin zona horaria). */
export function sumarDias(fecha: string, dias: number): string {
  const base = inicioDeEspacio(fecha, "12:00").getTime() + DESPLAZAMIENTO_LIMA_MS;
  return new Date(base + dias * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
}
