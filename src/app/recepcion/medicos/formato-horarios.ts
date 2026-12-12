// Formato de los horarios semanales para las pantallas (P-12, P-13).
import { formatearHora } from "../../../correos/formato";

export const DIAS_CORTOS = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
export const DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];

type H = { dia_semana: number; hora_inicio: string; hora_fin: string };

export const rango = (h: H) => `${formatearHora(h.hora_inicio)}–${formatearHora(h.hora_fin)}`;

/** Los horarios agrupados por día de la semana, en orden. */
export function porDia(horarios: readonly H[]): [number, H[]][] {
  const ordenados = [...horarios].sort((a, b) => a.dia_semana - b.dia_semana || a.hora_inicio.localeCompare(b.hora_inicio));
  const grupos = new Map<number, H[]>();
  for (const h of ordenados) grupos.set(h.dia_semana, [...(grupos.get(h.dia_semana) ?? []), h]);
  return [...grupos];
}

/** "Lun 8:00–12:00, 14:00–18:00 · Mié 9:00–11:30" (09, P-12). */
export function resumenHorarios(horarios: readonly H[]): string {
  return porDia(horarios)
    .map(([dia, hs]) => `${DIAS_CORTOS[dia]} ${hs.map(rango).join(", ")}`)
    .join(" · ");
}
