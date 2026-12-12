// P-08 · Iniciar sesión (09, T-036). Con sesión, va directo a la agenda.
import { redirect } from "next/navigation";
import { siguienteSeguro, usuarioDeLaSesion } from "../../../cuentas/sesion";
import { clienteDeSesionNext } from "../../../cuentas/sesion-next";
import { FormularioIngresar } from "./formulario";

export const dynamic = "force-dynamic";

export default async function Ingresar({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const p = await searchParams;
  const pedido = typeof p.siguiente === "string" ? p.siguiente : "";
  if (await usuarioDeLaSesion(await clienteDeSesionNext())) redirect(siguienteSeguro(pedido));
  return <FormularioIngresar siguiente={pedido ? siguienteSeguro(pedido) : ""} />;
}
