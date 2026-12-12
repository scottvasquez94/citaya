// T-034 · D-012: crear la cuenta de la recepcionista con la API de
// administración de Supabase (llave service_role). No hay pantalla de
// registro: el registro público está desactivado en supabase/config.jsonc.
import type { SupabaseClient } from "@supabase/supabase-js";
import { exito, fallo, type Resultado } from "../compartido/resultado";

export type ErrorCrearRecepcionista = "CORREO_YA_REGISTRADO" | "DATOS_NO_VALIDOS";

/**
 * Crea el usuario con el correo ya confirmado, para que pueda iniciar sesión
 * de inmediato. Las reglas de la contraseña son las de Supabase Auth
 * (config.jsonc); si no las cumple, devuelve DATOS_NO_VALIDOS con el detalle.
 */
export async function crearRecepcionista(
  bd: SupabaseClient,
  correo: string,
  contrasena: string,
): Promise<Resultado<{ id: string }, ErrorCrearRecepcionista> & { detalle?: string }> {
  const { data, error } = await bd.auth.admin.createUser({
    email: correo.trim(),
    password: contrasena,
    email_confirm: true,
  });
  if (error) {
    if (error.code === "email_exists") return fallo("CORREO_YA_REGISTRADO");
    if (error.status === 400 || error.status === 422) {
      return { ...fallo("DATOS_NO_VALIDOS"), detalle: error.message };
    }
    throw error;
  }
  return exito({ id: data.user.id });
}
