// P-01 · Elegir médico y fecha: la página de inicio (09, T-038).
import { redirect } from "next/navigation";
import { ultimoDiaDelPlazo } from "../../citas/reglas";
import { clienteServidor } from "../../bd/servidor";
import { ahoraLima } from "../../compartido/hora-lima";
import { medicosConHorario } from "../../medicos/servicios";
import { ElegirMedico, validarEleccion, type Eleccion } from "./elegir-medico";

// Depende de la hora y de la base: se genera en cada visita.
export const dynamic = "force-dynamic";

const texto = (valor: string | string[] | undefined) => (typeof valor === "string" ? valor : undefined);

export default async function Inicio({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const parametros = await searchParams;
  const ahora = new Date();
  const medicos = await medicosConHorario(clienteServidor());
  const eleccion: Eleccion = { medico: texto(parametros.medico), fecha: texto(parametros.fecha) };
  const enviado = eleccion.medico !== undefined || eleccion.fecha !== undefined;

  let errores = {};
  if (enviado) {
    const r = validarEleccion(eleccion, medicos, ahora);
    if (r.ok) redirect(`/espacios?${new URLSearchParams(r.valor)}`);
    errores = r.errores;
  }

  return (
    <ElegirMedico
      medicos={medicos}
      hoy={ahoraLima(ahora).fecha}
      ultimoDia={ultimoDiaDelPlazo(ahora)}
      valores={eleccion}
      errores={errores}
    />
  );
}
