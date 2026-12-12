// T-042 · El código de cancelación solo se muestra en el navegador que
// reservó (09, P-04). La Server Action guarda el id y el código en una
// cookie de sesión; P-04 muestra la cita solo si los dos coinciden.
import type { SupabaseClient } from "@supabase/supabase-js";

export const COOKIE_RESERVA = "citaya_reserva";

export const valorCookieReserva = (id: string, codigo: string) => `${id}.${codigo}`;

export type CitaDeLaSesion = {
  medico: string;
  fecha: string;
  hora_inicio: string; // HH:MM
  codigo: string;
  correo: string;
  correo_no_enviado: boolean;
};

const VALOR = /^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\.([A-Z0-9]{8})$/i;

/** La cita reservada de esta sesión, o null si la cookie falta o no coincide. Solo lee. */
export async function citaDeLaSesion(bd: SupabaseClient, valor: string | undefined): Promise<CitaDeLaSesion | null> {
  const partes = valor ? VALOR.exec(valor) : null;
  if (!partes) return null;
  const [, id, codigo] = partes;

  const { data, error } = await bd
    .from("citas")
    .select("fecha, hora_inicio, codigo_cancelacion, correo, correo_no_enviado, medicos(nombre)")
    .eq("id", id)
    .eq("codigo_cancelacion", codigo)
    .eq("estado", "reservada")
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;

  return {
    medico: (data.medicos as unknown as { nombre: string }).nombre,
    fecha: data.fecha,
    hora_inicio: (data.hora_inicio as string).slice(0, 5),
    codigo: data.codigo_cancelacion,
    correo: data.correo,
    correo_no_enviado: data.correo_no_enviado,
  };
}
