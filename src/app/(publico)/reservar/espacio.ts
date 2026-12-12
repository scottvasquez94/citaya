// El espacio que llega por la dirección a P-03 y P-10, y su resumen
// ("Dr. A · lunes 14/12/2026 · 9:00"). null si los datos no sirven.
import { clienteServidor } from "../../../bd/servidor";
import { esFechaValida } from "../../../compartido/hora-lima";
import { formatearFecha, formatearHora } from "../../../correos/formato";

const texto = (valor: string | string[] | undefined) => (typeof valor === "string" ? valor : "");
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type Espacio = { medico: string; fecha: string; hora: string };

export async function espacioDeLaDireccion(
  p: Record<string, string | string[] | undefined>,
): Promise<{ espacio: Espacio; resumen: string } | null> {
  const espacio = { medico: texto(p.medico), fecha: texto(p.fecha), hora: texto(p.hora) };
  if (!esFechaValida(espacio.fecha) || !/^\d{2}:\d{2}$/.test(espacio.hora) || !UUID.test(espacio.medico)) return null;

  const { data: medico, error } = await clienteServidor()
    .from("medicos")
    .select("nombre")
    .eq("id", espacio.medico)
    .maybeSingle();
  if (error) throw error;
  if (!medico) return null;
  return { espacio, resumen: `${medico.nombre} · ${formatearFecha(espacio.fecha)} · ${formatearHora(espacio.hora)}` };
}
