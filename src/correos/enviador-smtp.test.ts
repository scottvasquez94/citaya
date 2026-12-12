// T-027 · Enviador SMTP (nodemailer). Envía por SMTP al Mailpit de Supabase
// local (no entrega a nadie) y lee el correo con su API. Datos ficticios.
import { randomBytes } from "node:crypto";
import { describe, expect, it } from "vitest";
import { EnviadorSmtp, enviadorDesdeEntorno } from "./enviador-smtp";
import { correoConfirmacion } from "./plantillas";

const MAILPIT = "http://127.0.0.1:54324";
const smtpLocal = { host: "127.0.0.1", puerto: 54325, remitente: "CitaYa <citas@ejemplo.com>" };

async function buscarEnMailpit(para: string) {
  for (let i = 0; i < 20; i++) {
    const r = await fetch(`${MAILPIT}/api/v1/search?query=${encodeURIComponent(`to:"${para}"`)}`);
    const { messages } = (await r.json()) as { messages: { ID: string }[] };
    if (messages.length > 0) {
      const m = await fetch(`${MAILPIT}/api/v1/message/${messages[0].ID}`);
      return (await m.json()) as { Subject: string; Text: string; From: { Address: string; Name: string } };
    }
    await new Promise((listo) => setTimeout(listo, 100));
  }
  throw new Error(`Mailpit no recibió el correo para ${para}`);
}

describe("EnviadorSmtp (T-027)", () => {
  it("RN-013 · envía la confirmación con la fecha, la hora y el código", async () => {
    const para = `ana-${randomBytes(4).toString("hex")}@ejemplo.com`;
    await new EnviadorSmtp(smtpLocal).enviar(
      correoConfirmacion({
        nombre: "Ana Pérez",
        correo: para,
        medico: "Dr. A",
        fecha: "2026-12-14",
        hora_inicio: "09:00",
        codigo_cancelacion: "K7MQ2XPA",
      }),
    );
    const recibido = await buscarEnMailpit(para);
    expect(recibido.Subject).toBe("CitaYa: su cita está reservada");
    expect(recibido.From).toMatchObject({ Address: "citas@ejemplo.com", Name: "CitaYa" });
    for (const dato of ["lunes 14/12/2026", "9:00", "K7MQ2XPA"]) expect(recibido.Text).toContain(dato);
  });

  it("RN-022 · si el servidor SMTP no responde, enviar falla (para marcar correo_no_enviado)", async () => {
    const caido = new EnviadorSmtp({ ...smtpLocal, puerto: 1 });
    await expect(caido.enviar({ para: "x@ejemplo.com", asunto: "a", texto: "b" })).rejects.toThrow();
  });
});

describe("enviadorDesdeEntorno (T-027)", () => {
  it("sin SMTP_HOST devuelve null (la app usa el enviador sin configurar)", () => {
    expect(enviadorDesdeEntorno({})).toBeNull();
  });

  it("con las variables, arma el enviador SMTP", () => {
    const e = enviadorDesdeEntorno({
      SMTP_HOST: "127.0.0.1",
      SMTP_PORT: "54325",
      CORREO_REMITENTE: "CitaYa <citas@ejemplo.com>",
    });
    expect(e).toBeInstanceOf(EnviadorSmtp);
  });

  it("sin CORREO_REMITENTE o con un puerto que no es número, avisa con un error claro", () => {
    expect(() => enviadorDesdeEntorno({ SMTP_HOST: "h", SMTP_PORT: "25" })).toThrow(/CORREO_REMITENTE/);
    expect(() => enviadorDesdeEntorno({ SMTP_HOST: "h", SMTP_PORT: "x", CORREO_REMITENTE: "a@ejemplo.com" })).toThrow(
      /SMTP_PORT/,
    );
  });
});
