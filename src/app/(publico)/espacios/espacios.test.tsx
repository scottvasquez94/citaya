// T-039 · P-02 · Espacios libres (US-001, RN-020).
// Corre contra Supabase local. Datos ficticios. Hoy = viernes 11/12 (09).
import { renderToStaticMarkup } from "react-dom/server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { clienteBdPruebas } from "../../../bd/cliente-pruebas";
import { consultarEspacios } from "../../../citas/servicios";
import { inicioDeEspacio } from "../../../compartido/hora-lima";
import { EspaciosLibres } from "./espacios-libres";

const bd = clienteBdPruebas();
const ahora = inicioDeEspacio("2026-12-11", "10:00");
let drA: string;

beforeAll(async () => {
  const m = await bd
    .from("medicos")
    .insert({ nombre: "Dr. A (prueba T-039)", especialidad: "Medicina general" })
    .select("id")
    .single();
  if (m.error) throw m.error;
  drA = m.data.id;
  for (const r of [
    await bd.from("horarios_atencion").insert({ medico_id: drA, dia_semana: 1, hora_inicio: "08:00", hora_fin: "10:00" }),
    await bd.from("fechas_quitadas").insert({ medico_id: drA, fecha: "2026-12-21" }),
    await bd.from("citas").insert({
      medico_id: drA,
      fecha: "2026-12-14",
      hora_inicio: "09:00",
      codigo_cancelacion: "P2TEST39",
      nombre: "Ana Pérez",
      tipo_documento: "DNI",
      numero_documento: "00000001",
      telefono: "900000000",
      correo: "ana@ejemplo.com",
    }),
  ]) {
    if (r.error) throw r.error;
  }
});

afterAll(async () => {
  await bd.from("citas").delete().eq("medico_id", drA);
  await bd.from("fechas_quitadas").delete().eq("medico_id", drA);
  await bd.from("horarios_atencion").delete().eq("medico_id", drA);
  await bd.from("medicos").delete().eq("id", drA);
});

async function pintar(fecha: string, error?: string) {
  const datos = await consultarEspacios(bd, drA, fecha, ahora);
  if (!datos) throw new Error("médico no encontrado");
  return renderToStaticMarkup(<EspaciosLibres datos={datos} error={error} />);
}

describe("P-02 (T-039)", () => {
  it("lunes 14/12: muestra 8:00, 8:30 y 9:30, pero no 9:00 (reservada) ni datos del paciente", async () => {
    const html = await pintar("2026-12-14");
    expect(html).toContain("Dr. A (prueba T-039) · Medicina general · lunes 14/12/2026");
    const horas = [...html.matchAll(/<a [^>]*aria-label="Reservar ([^ ]+) con/g)].map((m) => m[1]);
    expect(horas).toEqual(["8:00", "8:30", "9:30"]);
    for (const dato of ["9:00", "Ana", "Pérez", "00000001", "900000000", "ana@ejemplo.com", "P2TEST39"]) {
      expect(html).not.toContain(dato);
    }
  });

  it("cada hora es un enlace a P-03 con un texto completo, dentro de una lista", async () => {
    const html = await pintar("2026-12-14");
    expect(html).toMatch(/<ul[^>]*>\s*<li>/);
    expect(html).toContain(`href="/reservar?medico=${drA}&amp;fecha=2026-12-14&amp;hora=08%3A00"`);
    expect(html).toContain('aria-label="Reservar 8:00 con Dr. A (prueba T-039), lunes 14/12"');
  });

  it('lunes 21/12 (quitado): "El Dr. A … no atiende el lunes 21/12. Pruebe con otra fecha."', async () => {
    const html = await pintar("2026-12-21");
    expect(html).toContain("El Dr. A (prueba T-039) no atiende el lunes 21/12. Pruebe con otra fecha.");
    expect(html).not.toContain("aria-label=\"Reservar");
  });

  it("un día sin horario (martes 15/12) tiene el mismo mensaje", async () => {
    expect(await pintar("2026-12-15")).toContain("no atiende el martes 15/12. Pruebe con otra fecha.");
  });

  it("si todos los espacios están tomados o falta menos de 1 hora: \"No quedan horarios libres…\"", async () => {
    // Hoy 11/12 es viernes, sin horario; el lunes 14/12 a las 9:15 solo
    // quedaría 9:30, que empieza en menos de 1 hora (RN-010).
    const datos = await consultarEspacios(bd, drA, "2026-12-14", inicioDeEspacio("2026-12-14", "09:15"));
    const html = renderToStaticMarkup(<EspaciosLibres datos={datos!} />);
    expect(html).toContain("No quedan horarios libres el lunes 14/12. Pruebe con otra fecha.");
  });

  it("RN-009 · fuera de los 30 días: \"Solo se puede reservar hasta el …\" y ningún espacio", async () => {
    const html = await pintar("2027-01-11");
    expect(html).toContain("Solo se puede reservar hasta el domingo 10/01/2027.");
    expect(html).not.toContain("aria-label=\"Reservar");
  });

  it('tiene "Día anterior", "Día siguiente" y "Cambiar médico"', async () => {
    const html = await pintar("2026-12-14");
    expect(html).toContain(`href="/espacios?medico=${drA}&amp;fecha=2026-12-13"`);
    expect(html).toContain(`href="/espacios?medico=${drA}&amp;fecha=2026-12-15"`);
    expect(html).toMatch(/>Día anterior</);
    expect(html).toMatch(/>Día siguiente</);
    expect(html).toMatch(/<a [^>]*href="\/"[^>]*>Cambiar médico<\/a>/);
  });

  it('hoy no tiene "Día anterior"; el último día del plazo no tiene "Día siguiente"', async () => {
    expect(await pintar("2026-12-11")).not.toContain("Día anterior");
    expect(await pintar("2027-01-10")).not.toContain("Día siguiente");
  });

  it("un médico que no existe devuelve null", async () => {
    expect(await consultarEspacios(bd, "00000000-0000-0000-0000-000000000000", "2026-12-14", ahora)).toBeNull();
    expect(await consultarEspacios(bd, "no-es-un-id", "2026-12-14", ahora)).toBeNull();
  });
});
