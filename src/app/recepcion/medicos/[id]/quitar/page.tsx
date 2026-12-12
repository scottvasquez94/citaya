// P-14 · Confirmar: quitar el horario de una fecha (09, T-051). ?fecha=AAAA-MM-DD
import { notFound } from "next/navigation";
import { clienteServidor } from "../../../../../bd/servidor";
import { ahoraLima, esFechaValida } from "../../../../../compartido/hora-lima";
import { fichaDeMedico, previaQuitarFecha } from "../../../../../medicos/servicios";
import { accionConfirmarQuitar } from "../acciones";
import { mensajeQuitarFecha } from "../logica";
import { BotonQuitar } from "./boton";
import { VistaQuitar } from "./vista";

export const dynamic = "force-dynamic";

export default async function Quitar({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { id } = await params;
  const p = await searchParams;
  const bd = clienteServidor();
  const ficha = await fichaDeMedico(bd, id, ahoraLima().fecha);
  if (!ficha) notFound();
  const fecha = typeof p.fecha === "string" ? p.fecha : "";
  const volver = (
    <p>
      <a href={`/recepcion/medicos/${id}`}>Volver a los horarios</a>
    </p>
  );
  if (!esFechaValida(fecha)) return <><h1>Quitar horario</h1><p role="alert">Elija una fecha.</p>{volver}</>;

  const previa = await previaQuitarFecha(bd, id, fecha, new Date());
  if (!previa.ok) {
    return (
      <>
        <h1>Quitar horario</h1>
        <p role="alert" className="aviso error">
          {mensajeQuitarFecha(previa.error, ficha.medico.nombre)}
        </p>
        {volver}
      </>
    );
  }
  return (
    <VistaQuitar
      previa={previa.valor}
      medicoId={id}
      fecha={fecha}
      accion={accionConfirmarQuitar}
      boton={(texto) => <BotonQuitar texto={texto} />}
    />
  );
}
