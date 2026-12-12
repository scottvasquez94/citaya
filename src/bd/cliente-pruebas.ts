// Clientes de Supabase solo para las pruebas de base de datos (08: corren
// contra Supabase local). La URL y las llaves se leen en el momento desde
// `supabase status`: no se escriben en ningún archivo ni se muestran (D-008).
import { execFileSync } from "node:child_process";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

type EstadoLocal = { API_URL?: string; SERVICE_ROLE_KEY?: string; ANON_KEY?: string };

let estado: EstadoLocal | undefined;
let clienteServidor: SupabaseClient | undefined;
let clienteAnonimo: SupabaseClient | undefined;

function estadoLocal(): EstadoLocal {
  if (estado) return estado;
  try {
    const salida = execFileSync("npx", ["supabase", "status", "-o", "json"], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    });
    estado = JSON.parse(salida) as EstadoLocal;
  } catch {
    throw new Error(
      "Supabase local no responde. Ejecute `npx supabase start` (necesita Docker).",
    );
  }
  return estado;
}

function crear(llave: keyof EstadoLocal): SupabaseClient {
  const { API_URL } = estadoLocal();
  const valor = estadoLocal()[llave];
  if (!API_URL || !valor) {
    throw new Error(`\`supabase status\` no devolvió API_URL o ${llave}.`);
  }
  return createClient(API_URL, valor, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

/** Cliente con la llave service_role local: salta RLS, como el servidor. */
export function clienteBdPruebas(): SupabaseClient {
  clienteServidor ??= crear("SERVICE_ROLE_KEY");
  return clienteServidor;
}

/**
 * Columnas de una tabla de `public`, leídas de la descripción OpenAPI que
 * publica la API de Supabase (PostgREST) con la llave service_role.
 */
export async function columnasDeTabla(tabla: string): Promise<string[]> {
  const { API_URL, SERVICE_ROLE_KEY } = estadoLocal();
  if (!API_URL || !SERVICE_ROLE_KEY) {
    throw new Error("`supabase status` no devolvió API_URL o SERVICE_ROLE_KEY.");
  }
  const respuesta = await fetch(`${API_URL}/rest/v1/`, {
    headers: {
      apikey: SERVICE_ROLE_KEY,
      Authorization: `Bearer ${SERVICE_ROLE_KEY}`,
      Accept: "application/openapi+json",
    },
  });
  if (!respuesta.ok) throw new Error(`La API respondió ${respuesta.status}.`);
  const descripcion = (await respuesta.json()) as {
    definitions?: Record<string, { properties?: Record<string, unknown> }>;
  };
  const propiedades = descripcion.definitions?.[tabla]?.properties;
  if (!propiedades) throw new Error(`La tabla ${tabla} no existe en la API.`);
  return Object.keys(propiedades).sort();
}

/** Cliente con la llave pública (anónima): la que llega al navegador (D-011). */
export function clienteAnonimoPruebas(): SupabaseClient {
  clienteAnonimo ??= crear("ANON_KEY");
  return clienteAnonimo;
}

/**
 * Cliente anónimo nuevo, sin compartir: para pruebas que inician sesión y no
 * deben dejar esa sesión en el cliente que usan las demás (rls.test.ts).
 */
export function clienteAnonimoNuevo(): SupabaseClient {
  return crear("ANON_KEY");
}

/**
 * Pone en process.env la URL y las llaves de Supabase local, como las tendría
 * la app (.env.example). Para probar código que las lee del entorno, como el
 * middleware. No las muestra ni las escribe en archivos.
 */
export function usarEntornoLocal(): void {
  const { API_URL, ANON_KEY, SERVICE_ROLE_KEY } = estadoLocal();
  if (!API_URL || !ANON_KEY || !SERVICE_ROLE_KEY) throw new Error("`supabase status` no devolvió las llaves.");
  process.env.NEXT_PUBLIC_SUPABASE_URL = API_URL;
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = ANON_KEY;
  process.env.SUPABASE_SERVICE_ROLE_KEY = SERVICE_ROLE_KEY;
}
