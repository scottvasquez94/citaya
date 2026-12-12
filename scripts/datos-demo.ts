// T-007 · `npm run datos-demo`: carga los datos ficticios de la demo.
// Usa NEXT_PUBLIC_SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY, del entorno o de
// .env.local (D-008). Solo carga en una base sin médicos.
import { createClient } from "@supabase/supabase-js";
import { ahoraLima } from "../src/compartido/hora-lima";
import { cargarDatosDemo } from "../src/demo/datos-demo";

async function main() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const llave = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !llave) {
    console.error(
      "Faltan NEXT_PUBLIC_SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY (ver .env.example).",
    );
    process.exit(1);
  }

  const bd = createClient(url, llave, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const hoy = ahoraLima().fecha;
  const datos = await cargarDatosDemo(bd, hoy);

  console.log(
    `Datos de la demo cargados (hoy = ${hoy}): ${datos.medicos.length} médicos, ` +
      `${datos.horarios.length} horarios, ${datos.fechasQuitadas.length} fecha quitada, ` +
      `${datos.citas.length} citas.`,
  );
}

main().catch((error: unknown) => {
  // Sin datos de pacientes en el mensaje (07, registros).
  const mensaje = error instanceof Error ? error.message : (error as { message?: string })?.message;
  console.error(`No se cargaron los datos de la demo: ${mensaje ?? "error desconocido"}`);
  process.exit(1);
});
