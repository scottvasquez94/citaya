// T-027 · Enviador SMTP con nodemailer (07): en la demo, hacia la bandeja de
// prueba de Mailtrap, que no entrega a correos reales (principio 5). En las
// pruebas, hacia el Mailpit de Supabase local.
// Los errores de envío pueden traer el correo del paciente en el mensaje: quien
// llama los atrapa y no los registra (RN-022, T-053).
import nodemailer, { type Transporter } from "nodemailer";
import type { Correo, Enviador } from "./enviador";

export type OpcionesSmtp = {
  host: string;
  puerto: number;
  usuario?: string;
  contrasena?: string;
  remitente: string; // por ejemplo, "CitaYa <citas@ejemplo.com>"
};

const ESPERA_MS = 10_000; // que una reserva no quede colgada si el servidor no responde

export class EnviadorSmtp implements Enviador {
  private readonly transporte: Transporter;
  private readonly remitente: string;

  constructor(o: OpcionesSmtp) {
    this.remitente = o.remitente;
    this.transporte = nodemailer.createTransport({
      host: o.host,
      port: o.puerto,
      secure: o.puerto === 465,
      auth: o.usuario ? { user: o.usuario, pass: o.contrasena ?? "" } : undefined,
      connectionTimeout: ESPERA_MS,
      greetingTimeout: ESPERA_MS,
      socketTimeout: ESPERA_MS,
    });
  }

  async enviar(correo: Correo): Promise<void> {
    await this.transporte.sendMail({
      from: this.remitente,
      to: correo.para,
      subject: correo.asunto,
      text: correo.texto,
    });
  }
}

type Entorno = Record<string, string | undefined>;

/**
 * El enviador SMTP según las variables SMTP_HOST, SMTP_PORT, SMTP_USER,
 * SMTP_PASS y CORREO_REMITENTE (.env.example). Sin SMTP_HOST devuelve null.
 */
export function enviadorDesdeEntorno(entorno: Entorno = process.env): EnviadorSmtp | null {
  const host = entorno.SMTP_HOST?.trim();
  if (!host) return null;

  const puerto = Number(entorno.SMTP_PORT ?? "587");
  if (!Number.isInteger(puerto) || puerto <= 0) throw new Error("SMTP_PORT debe ser un número de puerto.");
  const remitente = entorno.CORREO_REMITENTE?.trim();
  if (!remitente) throw new Error("Falta CORREO_REMITENTE (ver .env.example).");

  return new EnviadorSmtp({
    host,
    puerto,
    usuario: entorno.SMTP_USER?.trim() || undefined,
    contrasena: entorno.SMTP_PASS,
    remitente,
  });
}
