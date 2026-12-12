// T-034 · `npm run crear-recepcionista` (D-012): crea la cuenta de la
// recepcionista. Pide el correo y la contraseña por la terminal; la
// contraseña no se muestra ni queda escrita en ningún archivo.
// Usa NEXT_PUBLIC_SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY, del entorno o de
// .env.local (D-008).
import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";
import { createClient } from "@supabase/supabase-js";
import { crearRecepcionista } from "../src/cuentas/recepcionista";

/**
 * Lee una línea sin mostrar lo que se escribe: pone la terminal en modo
 * "raw" (sin eco) y lee carácter por carácter. Borrar funciona; Ctrl+C sale.
 */
function preguntarOculto(pregunta: string): Promise<string> {
  if (!stdin.isTTY) {
    console.error("Ejecute este comando en una terminal: la contraseña se escribe a mano y no se muestra.");
    process.exit(1);
  }
  stdout.write(pregunta);
  return new Promise((listo) => {
    let valor = "";
    const terminar = () => {
      stdin.off("data", alLeer);
      stdin.setRawMode(false);
      stdin.pause();
      stdout.write("\n");
      listo(valor);
    };
    const alLeer = (texto: string) => {
      for (const c of texto) {
        if (c === "\r" || c === "\n") return terminar();
        if (c === "\u0003") {
          stdin.setRawMode(false);
          stdout.write("\n");
          process.exit(130); // Ctrl+C
        }
        if (c === "\u007f" || c === "\b") valor = valor.slice(0, -1);
        else if (c >= " ") valor += c;
      }
    };
    stdin.setEncoding("utf8");
    stdin.setRawMode(true);
    stdin.resume();
    stdin.on("data", alLeer);
  });
}

async function main() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const llave = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !llave) {
    console.error("Faltan NEXT_PUBLIC_SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY (ver .env.example).");
    process.exit(1);
  }

  const rl = createInterface({ input: stdin, output: stdout });
  const correo = (await rl.question("Correo de la recepcionista: ")).trim();
  rl.close();
  const contrasena = await preguntarOculto("Contraseña: ");
  const repetida = await preguntarOculto("Repita la contraseña: ");
  if (contrasena !== repetida) {
    console.error("Las contraseñas no coinciden. No se creó la cuenta.");
    process.exit(1);
  }

  const bd = createClient(url, llave, { auth: { persistSession: false, autoRefreshToken: false } });
  const r = await crearRecepcionista(bd, correo, contrasena);
  if (r.ok) {
    console.log("Cuenta creada. Ya puede iniciar sesión.");
    return;
  }
  console.error(
    r.error === "CORREO_YA_REGISTRADO"
      ? "Ese correo ya tiene una cuenta. No se creó otra."
      : `Datos no válidos: ${r.detalle ?? "revise el correo y la contraseña"}.`,
  );
  process.exit(1);
}

main().catch((error: unknown) => {
  const mensaje = error instanceof Error ? error.message : (error as { message?: string })?.message;
  console.error(`No se creó la cuenta: ${mensaje ?? "error desconocido"}`);
  process.exit(1);
});
