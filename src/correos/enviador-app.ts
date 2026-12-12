// El enviador que usa la app (T-027): el SMTP si están las variables
// (enviadorDesdeEntorno); si no, uno que siempre falla. Así las citas quedan
// marcadas con correo_no_enviado (RN-022) y las pantallas nunca dicen "le
// enviamos un correo" sin haberlo enviado.
import type { Correo, Enviador } from "./enviador";
import { enviadorDesdeEntorno } from "./enviador-smtp";

class EnviadorSinConfigurar implements Enviador {
  async enviar(_correo: Correo): Promise<void> {
    throw new Error("El envío de correos no está configurado (falta SMTP_HOST).");
  }
}

let enviador: Enviador | undefined;

export function enviadorDeLaApp(): Enviador {
  enviador ??= enviadorDesdeEntorno() ?? new EnviadorSinConfigurar();
  return enviador;
}
