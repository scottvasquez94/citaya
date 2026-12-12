// Pantallas de la recepcionista (P-09 a P-14). El middleware ya exige sesión
// (T-035); aquí se vuelve a comprobar, por si una ruta quedara fuera del
// middleware (RN-020).
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { usuarioDeLaSesion } from "../../cuentas/sesion";
import { clienteDeSesionNext } from "../../cuentas/sesion-next";
import { accionCerrarSesion } from "./acciones";
import { MarcoRecepcion } from "./marco";

export const dynamic = "force-dynamic";

export default async function LayoutRecepcion({ children }: { children: ReactNode }) {
  const usuario = await usuarioDeLaSesion(await clienteDeSesionNext());
  if (!usuario) redirect("/ingresar?siguiente=%2Frecepcion%2Fagenda");
  return (
    <MarcoRecepcion correo={usuario.correo} cerrarSesion={accionCerrarSesion}>
      {children}
    </MarcoRecepcion>
  );
}
