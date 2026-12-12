// T-035 y T-036 · Sesión de la recepcionista con Supabase Auth y
// @supabase/ssr (07): la sesión vive en cookies. Usa la llave pública: la
// sesión solo sirve para saber quién entró; los datos se leen con el cliente
// del servidor (D-011).
import { createServerClient, type CookieMethodsServer } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";

/** Dónde se leen y escriben las cookies: las de Next.js o, en las pruebas, un frasco en memoria. */
export type FrascoCookies = Required<Pick<CookieMethodsServer, "getAll">> & Pick<CookieMethodsServer, "setAll">;

export function clienteDeSesion(cookies: FrascoCookies): SupabaseClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const llave = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !llave) throw new Error("Faltan NEXT_PUBLIC_SUPABASE_URL o NEXT_PUBLIC_SUPABASE_ANON_KEY (ver .env.example).");
  return createServerClient(url, llave, { cookies });
}

export const INICIO_RECEPCION = "/recepcion/agenda";

/**
 * A dónde ir después de iniciar sesión: la página que se intentaba abrir, si
 * es de /recepcion en este mismo sitio. Cualquier otra cosa va a la agenda
 * (evita redirigir a otro sitio).
 */
export function siguienteSeguro(valor: string | undefined | null): string {
  return valor && /^\/recepcion(\/|\?|$)/.test(valor) ? valor : INICIO_RECEPCION;
}

/** US-005 · Inicia sesión. Si falla, LOGIN_INVALIDO, sin decir si falló el usuario o la contraseña. */
export async function iniciarSesion(
  cliente: SupabaseClient,
  usuario: string,
  contrasena: string,
  siguiente: string | undefined,
): Promise<{ ok: true; url: string } | { ok: false; error: "LOGIN_INVALIDO" }> {
  const correo = usuario.trim();
  if (!correo || !contrasena) return { ok: false, error: "LOGIN_INVALIDO" };
  const { error } = await cliente.auth.signInWithPassword({ email: correo, password: contrasena });
  if (error) return { ok: false, error: "LOGIN_INVALIDO" };
  return { ok: true, url: siguienteSeguro(siguiente) };
}

export async function cerrarSesion(cliente: SupabaseClient): Promise<void> {
  await cliente.auth.signOut();
}

/** El usuario con sesión válida (lo confirma Supabase Auth), o null. */
export async function usuarioDeLaSesion(cliente: SupabaseClient): Promise<{ id: string; correo: string } | null> {
  const { data, error } = await cliente.auth.getUser();
  if (error || !data.user) return null;
  return { id: data.user.id, correo: data.user.email ?? "" };
}
