// P-12 · Médicos (09, T-049).
import { clienteServidor } from "../../../bd/servidor";
import { medicosConSusHorarios } from "../../../medicos/servicios";
import { PantallaMedicos } from "./formulario";

export const dynamic = "force-dynamic";

export default async function Medicos() {
  return <PantallaMedicos medicos={await medicosConSusHorarios(clienteServidor())} />;
}
