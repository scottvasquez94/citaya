// T-042 · P-04 · Cita reservada (US-002, US-012). T-041 completa: el espacio
// se toma entre que se abre P-03 y se envía (US-003). Supabase local.
import { renderToStaticMarkup } from "react-dom/server";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { clienteBdPruebas } from "../../../bd/cliente-pruebas";
import { consultarEspacios } from "../../../citas/servicios";
import { inicioDeEspacio } from "../../../compartido/hora-lima";
import { EnviadorFalso } from "../../../correos/enviador-falso";
import { EspaciosLibres } from "../espacios/espacios-libres";
import { procesarReserva } from "../reservar/logica";
import { citaDeLaSesion, valorCookieReserva } from "./sesion";
import { VistaReservada } from "./vista";

const bd = clienteBdPruebas();
const ahora = inicioDeEspacio("2026-12-11", "10:00");
let drA: string;

beforeAll(async () => {
  const m = await bd.from("medicos").insert({ nombre: "Dr. A (prueba T-042)" }).select("id").single();
  if (m.error) throw m.error;
  drA = m.data.id;
  const h = await bd.from("horarios_atencion").insert({ medico_id: drA, dia_semana: 1, hora_inicio: "08:00", hora_fin: "10:00" });
  if (h.error) throw h.error;
});
afterEach(async () => {
  await bd.from("citas").delete().eq("medico_id", drA);
});
afterAll(async () => {
  await bd.from("horarios_atencion").delete().eq("medico_id", drA);
  await bd.from("medicos").delete().eq("id", drA);
});

function formulario(hora: string, documento = "00000001") {
  const f = new FormData();
  for (const [k, v] of Object.entries({
    medico: drA,
    fecha: "2026-12-14",
    hora,
    nombre: "Ana Pérez",
    tipo_documento: "DNI",
    numero_documento: documento,
    telefono: "900000000",
    correo: "ana@ejemplo.com",
  }))
    f.set(k, v);
  return f;
}

async function reservar(enviador = new EnviadorFalso()) {
  const r = await procesarReserva(bd, enviador, formulario("09:00"), ahora);
  if (r.tipo !== "reservada") throw new Error(`se esperaba una reserva: ${JSON.stringify(r)}`);
  return r;
}

async function cuantasCitas() {
  const { count, error } = await bd.from("citas").select("id", { count: "exact", head: true }).eq("medico_id", drA);
  if (error) throw error;
  return count;
}

describe("P-04 (T-042)", () => {
  it("muestra el médico, la fecha, la hora, el código con espacios y el correo de quien reservó", async () => {
    const r = await reservar();
    const cita = await citaDeLaSesion(bd, valorCookieReserva(r.id, r.codigo));
    const html = renderToStaticMarkup(<VistaReservada cita={cita!} />);
    expect(html).toMatch(/<div role="status"><h1>Su cita está reservada<\/h1><\/div>/);
    expect(html).toContain("Dr. A (prueba T-042)");
    expect(html).toContain("lunes 14/12/2026");
    expect(html).toContain("9:00");
    expect(html).toContain(`${r.codigo.slice(0, 4)} ${r.codigo.slice(4)}`);
    expect(html).toContain(r.codigo.split("").join(", ")); // para el lector de pantalla
    expect(html).toContain(
      "Guarde este código. Lo necesita para cancelar la cita por la web. También se lo enviamos a ana@ejemplo.com.",
    );
    expect(html).toMatch(/<a [^>]*href="\/"[^>]*>Reservar otra cita<\/a>/);
  });

  it("recargar P-04 no crea otra cita (la página solo lee)", async () => {
    const r = await reservar();
    expect(await cuantasCitas()).toBe(1);
    await citaDeLaSesion(bd, valorCookieReserva(r.id, r.codigo));
    await citaDeLaSesion(bd, valorCookieReserva(r.id, r.codigo));
    expect(await cuantasCitas()).toBe(1);
  });

  it("desde otra sesión (sin la cookie, o con otra) no se ve la cita ni el código", async () => {
    const r = await reservar();
    expect(await citaDeLaSesion(bd, undefined)).toBeNull();
    expect(await citaDeLaSesion(bd, valorCookieReserva(r.id, "AAAAAAAA"))).toBeNull();
    expect(await citaDeLaSesion(bd, `${r.id}`)).toBeNull();
    expect(await citaDeLaSesion(bd, "basura")).toBeNull();
  });

  it('RN-022 · con el correo fallido: "No pudimos enviarle el correo de confirmación…" y el código igual', async () => {
    const r = await reservar(new EnviadorFalso({ fallarEnIntentos: [1] }));
    const cita = await citaDeLaSesion(bd, valorCookieReserva(r.id, r.codigo));
    const html = renderToStaticMarkup(<VistaReservada cita={cita!} />);
    expect(html).toContain(
      "No pudimos enviarle el correo de confirmación. Anote su código; el consultorio se comunicará con usted.",
    );
    expect(html).not.toContain("También se lo enviamos");
    expect(html).toContain(`${r.codigo.slice(0, 4)} ${r.codigo.slice(4)}`);
  });
});

describe("P-03 → P-02 con la base (T-041)", () => {
  it("si el espacio se reserva entre que se abre P-03 y se envía, vuelve a P-02 con el mensaje y sin ese espacio", async () => {
    // Otra persona reserva las 9:00 mientras Ana escribe sus datos.
    const otra = await procesarReserva(bd, new EnviadorFalso(), formulario("09:00", "00000002"), ahora);
    expect(otra.tipo).toBe("reservada");

    const r = await procesarReserva(bd, new EnviadorFalso(), formulario("09:00"), ahora);
    expect(r).toEqual({ tipo: "volver", url: `/espacios?medico=${drA}&fecha=2026-12-14&error=ESPACIO_TOMADO` });

    const datos = await consultarEspacios(bd, drA, "2026-12-14", ahora);
    const html = renderToStaticMarkup(<EspaciosLibres datos={datos!} error="ESPACIO_TOMADO" />);
    expect(html).toContain('<p role="alert" class="error">Ese horario ya fue tomado. Elija otro.</p>');
    expect(html).not.toContain('aria-label="Reservar 9:00');
    expect(html).toContain('aria-label="Reservar 9:30');
  });
});
