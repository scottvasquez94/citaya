"use server";
// Server Action de P-11 (T-048).
import { redirect } from "next/navigation";
import { clienteServidor } from "../../../bd/servidor";
import { enviadorDeLaApp } from "../../../correos/enviador-app";
import { exigirSesion } from "../../../cuentas/sesion-next";
import { ponerAviso } from "../aviso-servidor";
import { procesarCancelacionRecepcion } from "./logica";

export async function accionCancelarRecepcion(formulario: FormData): Promise<void> {
  await exigirSesion();
  const id = formulario.get("cita");
  const r = await procesarCancelacionRecepcion(
    clienteServidor(),
    enviadorDeLaApp(),
    typeof id === "string" ? id : "",
    new Date(),
  );
  await ponerAviso(r.aviso);
  redirect(r.fecha ? `/recepcion/agenda?fecha=${r.fecha}` : "/recepcion/agenda");
}
