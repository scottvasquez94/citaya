"use server";
// Server Action del flujo "Cancelar mi cita" (T-043, T-044).
import { clienteServidor } from "../../../bd/servidor";
import { enviadorDeLaApp } from "../../../correos/enviador-app";
import type { EstadoCancelar } from "./estado";
import { procesarCancelacion } from "./logica";

export async function accionCancelar(_anterior: EstadoCancelar, formulario: FormData): Promise<EstadoCancelar> {
  return procesarCancelacion(clienteServidor(), enviadorDeLaApp(), formulario, new Date());
}
