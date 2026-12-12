"use server";
// Server Action de P-08 (T-036).
import { redirect } from "next/navigation";
import { iniciarSesion } from "../../../cuentas/sesion";
import { clienteDeSesionNext } from "../../../cuentas/sesion-next";
import type { EstadoIngresar } from "./estado";

const texto = (f: FormData, campo: string) => {
  const v = f.get(campo);
  return typeof v === "string" ? v : "";
};

export async function accionIngresar(_anterior: EstadoIngresar, formulario: FormData): Promise<EstadoIngresar> {
  const usuario = texto(formulario, "usuario");
  const r = await iniciarSesion(await clienteDeSesionNext(), usuario, texto(formulario, "contrasena"), texto(formulario, "siguiente"));
  if (!r.ok) return { usuario, error: true };
  redirect(r.url);
}
