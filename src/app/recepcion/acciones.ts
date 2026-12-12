"use server";
// "Cerrar sesión" (T-036).
import { redirect } from "next/navigation";
import { cerrarSesion } from "../../cuentas/sesion";
import { clienteDeSesionNext } from "../../cuentas/sesion-next";

export async function accionCerrarSesion(): Promise<void> {
  await cerrarSesion(await clienteDeSesionNext());
  redirect("/ingresar");
}
