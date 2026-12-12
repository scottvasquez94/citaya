// T-048 · Lo que hace P-11 al confirmar, sin Next.js: cancela (RN-016) y
// arma el aviso con que vuelve a P-09.
import type { SupabaseClient } from "@supabase/supabase-js";
import { cancelarComoRecepcionista, citaParaRecepcion } from "../../../citas/servicios";
import type { Enviador } from "../../../correos/enviador";
import { MENSAJES } from "../../mensajes";
import type { Aviso } from "../aviso";

export { citaParaRecepcion as citaParaCancelar } from "../../../citas/servicios";

export async function procesarCancelacionRecepcion(
  bd: SupabaseClient,
  enviador: Enviador,
  citaId: string,
  ahora: Date,
): Promise<{ fecha: string | null; aviso: Aviso }> {
  const cita = await citaParaRecepcion(bd, citaId);
  if (!cita) return { fecha: null, aviso: { tipo: "error", texto: "No se encontró la cita." } };
  const r = await cancelarComoRecepcionista(bd, enviador, cita.id, ahora);
  return { fecha: cita.fecha, aviso: r.ok ? { tipo: "cancelada" } : { tipo: "error", texto: MENSAJES[r.error] } };
}
