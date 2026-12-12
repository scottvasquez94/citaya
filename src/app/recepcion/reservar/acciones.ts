"use server";
// Server Action de P-10 (T-047): canal recepción (RN-021). Al reservar,
// vuelve a P-09 con el código para dictarlo (aviso de una sola vez).
import { redirect } from "next/navigation";
import { clienteServidor } from "../../../bd/servidor";
import { enviadorDeLaApp } from "../../../correos/enviador-app";
import { exigirSesion } from "../../../cuentas/sesion-next";
import type { EstadoReserva } from "../../(publico)/reservar/estado";
import { procesarReserva } from "../../(publico)/reservar/logica";
import { ponerAviso } from "../aviso-servidor";

export async function accionReservarRecepcion(_anterior: EstadoReserva, formulario: FormData): Promise<EstadoReserva> {
  await exigirSesion();
  const r = await procesarReserva(clienteServidor(), enviadorDeLaApp(), formulario, new Date(), "recepcion");
  if (r.tipo === "formulario") return r.estado;
  if (r.tipo === "volver") redirect(r.url); // no ocurre en recepción
  await ponerAviso({ tipo: "reservada", codigo: r.codigo, correoEnviado: r.correoEnviado });
  redirect(`/recepcion/agenda?fecha=${r.fecha}`);
}
