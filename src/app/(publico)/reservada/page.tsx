// P-04 · Cita reservada (09, T-042). Solo lee: recargar no reserva otra vez.
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { clienteServidor } from "../../../bd/servidor";
import { citaDeLaSesion, COOKIE_RESERVA } from "./sesion";
import { VistaReservada } from "./vista";

export const dynamic = "force-dynamic";

export default async function Reservada() {
  const valor = (await cookies()).get(COOKIE_RESERVA)?.value;
  const cita = await citaDeLaSesion(clienteServidor(), valor);
  // Otra sesión, o una cita que ya no está reservada: a P-01, sin datos.
  if (!cita) redirect("/");
  return <VistaReservada cita={cita} />;
}
