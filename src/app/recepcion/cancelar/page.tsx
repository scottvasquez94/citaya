// P-11 · Confirmar cancelación (09, T-048). Llega desde P-09 con ?cita=<id>.
import { redirect } from "next/navigation";
import { clienteServidor } from "../../../bd/servidor";
import { citaParaRecepcion } from "../../../citas/servicios";
import { accionCancelarRecepcion } from "./acciones";
import { VistaConfirmarCancelacion } from "./vista";

export const dynamic = "force-dynamic";

export default async function CancelarRecepcion({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const p = await searchParams;
  const cita = typeof p.cita === "string" ? await citaParaRecepcion(clienteServidor(), p.cita) : null;
  if (!cita) redirect("/recepcion/agenda");
  return <VistaConfirmarCancelacion cita={cita} accion={accionCancelarRecepcion} />;
}
