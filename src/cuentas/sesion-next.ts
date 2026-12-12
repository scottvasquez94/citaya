// La sesión con las cookies de Next.js (Server Components y Server Actions).
import { cookies } from "next/headers";
import type { SupabaseClient } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import { clienteDeSesion, usuarioDeLaSesion } from "./sesion";

export async function clienteDeSesionNext(): Promise<SupabaseClient> {
  const almacen = await cookies();
  return clienteDeSesion({
    getAll: () => almacen.getAll(),
    setAll: (lista) => {
      try {
        for (const { name, value, options } of lista) almacen.set(name, value, options);
      } catch {
        // En un Server Component no se pueden escribir cookies; el middleware renueva la sesión.
      }
    },
  });
}

/**
 * Para las Server Actions de la recepcionista: también se pueden llamar
 * directo, así que cada una vuelve a exigir sesión (RN-020).
 */
export async function exigirSesion(): Promise<{ id: string; correo: string }> {
  const usuario = await usuarioDeLaSesion(await clienteDeSesionNext());
  if (!usuario) redirect("/ingresar");
  return usuario;
}
