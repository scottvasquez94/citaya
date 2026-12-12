// P-13 · Horarios de un médico (09, T-050).
import { notFound } from "next/navigation";
import { clienteServidor } from "../../../../bd/servidor";
import { ahoraLima } from "../../../../compartido/hora-lima";
import { fichaDeMedico } from "../../../../medicos/servicios";
import { leerAviso } from "../../aviso-servidor";
import { PantallaFicha } from "./formulario";

export const dynamic = "force-dynamic";

export default async function Ficha({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const hoy = ahoraLima().fecha;
  const ficha = await fichaDeMedico(clienteServidor(), id, hoy);
  if (!ficha) notFound();
  return <PantallaFicha ficha={ficha} hoy={hoy} aviso={await leerAviso()} />;
}
