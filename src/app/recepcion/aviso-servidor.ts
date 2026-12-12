// Poner y leer el aviso de una sola vez (aviso.ts) desde el servidor.
import { cookies, headers } from "next/headers";
import { CABECERA_AVISO, COOKIE_AVISO, codificarAviso, decodificarAviso, type Aviso } from "./aviso";

/** En una Server Action, antes de redirigir. */
export async function ponerAviso(aviso: Aviso): Promise<void> {
  (await cookies()).set(COOKIE_AVISO, codificarAviso(aviso), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/recepcion",
    maxAge: 60,
  });
}

/** En la página: el aviso que el middleware pasó en la cabecera. */
export async function leerAviso(): Promise<Aviso | null> {
  return decodificarAviso((await headers()).get(CABECERA_AVISO));
}
