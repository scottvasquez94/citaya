// P-09 · Agenda del día (09, T-046). ?fecha=AAAA-MM-DD; por defecto, hoy.
import { clienteServidor } from "../../../bd/servidor";
import { agendaDelDia } from "../../../citas/servicios";
import { ahoraLima, esFechaValida } from "../../../compartido/hora-lima";
import { leerAviso } from "../aviso-servidor";
import { VistaAgenda } from "./vista";

export const dynamic = "force-dynamic";

export default async function Agenda({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const p = await searchParams;
  const ahora = new Date();
  const hoy = ahoraLima(ahora).fecha;
  const fecha = typeof p.fecha === "string" && esFechaValida(p.fecha) ? p.fecha : hoy;
  const agenda = await agendaDelDia(clienteServidor(), fecha);
  return <VistaAgenda agenda={agenda} hoy={hoy} ahora={ahora} aviso={await leerAviso()} />;
}
