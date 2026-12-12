// Parte `correos` (07): arma y envía correos; informa si el envío falló
// (RN-022). No usa la base de datos ni decide si una cita se guarda.
// El enviador SMTP (nodemailer hacia Mailtrap) está en enviador-smtp.ts (T-027).

export type Correo = { para: string; asunto: string; texto: string };

export interface Enviador {
  /** Envía un correo. Si no se puede enviar, lanza un error. */
  enviar(correo: Correo): Promise<void>;
}
