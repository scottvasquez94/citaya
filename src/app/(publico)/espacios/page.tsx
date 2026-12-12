// P-02 · Espacios libres (09, T-039). Llega desde P-01 con ?medico=&fecha=.
import { notFound, redirect } from "next/navigation";
import { clienteServidor } from "../../../bd/servidor";
import { consultarEspacios } from "../../../citas/servicios";
import { esFechaValida } from "../../../compartido/hora-lima";
import { EspaciosLibres } from "./espacios-libres";

export const dynamic = "force-dynamic";

const texto = (valor: string | string[] | undefined) => (typeof valor === "string" ? valor : "");

export default async function Espacios({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const p = await searchParams;
  const medico = texto(p.medico);
  const fecha = texto(p.fecha);
  // Sin fecha válida, se vuelve a elegir en P-01.
  if (!esFechaValida(fecha)) redirect("/");

  const datos = await consultarEspacios(clienteServidor(), medico, fecha, new Date());
  if (!datos) notFound();
  return <EspaciosLibres datos={datos} error={texto(p.error) || undefined} />;
}
