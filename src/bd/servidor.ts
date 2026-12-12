// Cliente de Supabase del servidor (07, D-011): usa la llave service_role,
// que nunca llega al navegador. Solo se importa desde Server Components,
// Server Actions y scripts.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let cliente: SupabaseClient | undefined;

export function clienteServidor(): SupabaseClient {
  if (cliente) return cliente;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const llave = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !llave) {
    throw new Error("Faltan NEXT_PUBLIC_SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY (ver .env.example).");
  }
  cliente = createClient(url, llave, { auth: { persistSession: false, autoRefreshToken: false } });
  return cliente;
}
