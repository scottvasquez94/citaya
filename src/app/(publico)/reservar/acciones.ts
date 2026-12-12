"use server";
// Server Action de P-03 (T-040 a T-042).
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { clienteServidor } from "../../../bd/servidor";
import { enviadorDeLaApp } from "../../../correos/enviador-app";
import { COOKIE_RESERVA, valorCookieReserva } from "../reservada/sesion";
import { procesarReserva, type EstadoReserva } from "./logica";

export async function accionReservar(_anterior: EstadoReserva, formulario: FormData): Promise<EstadoReserva> {
  const r = await procesarReserva(clienteServidor(), enviadorDeLaApp(), formulario, new Date());
  if (r.tipo === "formulario") return r.estado;
  if (r.tipo === "volver") redirect(r.url);

  // T-042: POST → redirección → GET. El código queda solo en este navegador,
  // en una cookie de sesión que el JavaScript de la página no puede leer.
  (await cookies()).set(COOKIE_RESERVA, valorCookieReserva(r.id, r.codigo), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/reservada",
  });
  redirect("/reservada");
}
