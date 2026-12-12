// T-047 · P-10 · Reservar en nombre del paciente (US-007, RN-021).
// Supabase local; datos ficticios. Lunes 14/12, ahora = 10:40.
import { renderToStaticMarkup } from "react-dom/server";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { clienteBdPruebas } from "../../../bd/cliente-pruebas";
import { agendaDelDia } from "../../../citas/servicios";
import { inicioDeEspacio } from "../../../compartido/hora-lima";
import { EnviadorFalso } from "../../../correos/enviador-falso";
import { procesarReserva } from "../../(publico)/reservar/logica";
import { ESTADO_INICIAL } from "../../(publico)/reservar/estado";
import { VistaReserva } from "../../(publico)/reservar/vista";
import { textoDeAviso } from "../aviso";
import { VistaAgenda } from "../agenda/vista";

const bd = clienteBdPruebas();
const ahora = inicioDeEspacio("2026-12-14", "10:40");
let drA: string;

beforeAll(async () => {
  const m = await bd.from("medicos").insert({ nombre: "Dr. A (prueba T-047)" }).select("id").single();
  if (m.error) throw m.error;
  drA = m.data.id;
  const h = await bd.from("horarios_atencion").insert({ medico_id: drA, dia_semana: 1, hora_inicio: "10:00", hora_fin: "12:00" });
  if (h.error) throw h.error;
});
afterEach(async () => {
  await bd.from("citas").delete().eq("medico_id", drA);
});
afterAll(async () => {
  await bd.from("horarios_atencion").delete().eq("medico_id", drA);
  await bd.from("medicos").delete().eq("id", drA);
});

function formulario(hora: string) {
  const f = new FormData();
  for (const [k, v] of Object.entries({
    medico: drA,
    fecha: "2026-12-14",
    hora,
    nombre: "Luis Ramos",
    tipo_documento: "DNI",
    numero_documento: "00000002",
    telefono: "900000002",
    correo: "luis@ejemplo.com",
  }))
    f.set(k, v);
  return f;
}

describe("P-10 (T-047)", () => {
  it("RN-021 · a las 10:40 se reserva el espacio de las 11:00 y el aviso dice el código para dictarlo", async () => {
    const r = await procesarReserva(bd, new EnviadorFalso(), formulario("11:00"), ahora, "recepcion");
    expect(r).toMatchObject({ tipo: "reservada", fecha: "2026-12-14", correoEnviado: true });
    if (r.tipo !== "reservada") return;
    expect(textoDeAviso({ tipo: "reservada", codigo: r.codigo, correoEnviado: r.correoEnviado })).toBe(
      `Cita reservada. Código: ${r.codigo.slice(0, 4)} ${r.codigo.slice(4)}. Díctelo al paciente.`,
    );
    const { data } = await bd.from("citas").select("hora_inicio").eq("id", r.id).single();
    expect(data?.hora_inicio).toBe("11:00:00");
  });

  it("un espacio que ya empezó (10:30) da ESPACIO_INICIADO en el mismo formulario", async () => {
    const r = await procesarReserva(bd, new EnviadorFalso(), formulario("10:30"), ahora, "recepcion");
    expect(r).toMatchObject({ tipo: "formulario", estado: { general: "Ese horario ya empezó. No se puede reservar." } });
  });

  it("el enlace Reservar no aparece en espacios que ya empezaron", async () => {
    const agenda = await agendaDelDia(bd, "2026-12-14");
    const html = renderToStaticMarkup(<VistaAgenda agenda={agenda} hoy="2026-12-14" ahora={ahora} aviso={null} />);
    expect(html).not.toContain(`medico=${drA}&amp;fecha=2026-12-14&amp;hora=10%3A00`);
    expect(html).not.toContain(`medico=${drA}&amp;fecha=2026-12-14&amp;hora=10%3A30`);
    expect(html).toContain(`medico=${drA}&amp;fecha=2026-12-14&amp;hora=11%3A00`);
  });

  it('la pantalla tiene el resumen de la cita y "Volver a la agenda", que no envía el formulario', () => {
    const html = renderToStaticMarkup(
      <VistaReserva
        titulo="Reservar en nombre del paciente"
        resumen="Dr. A · lunes 14/12/2026 · 11:00"
        espacio={{ medico: drA, fecha: "2026-12-14", hora: "11:00" }}
        estado={ESTADO_INICIAL}
        volver={{ href: "/recepcion/agenda?fecha=2026-12-14", texto: "Volver a la agenda" }}
      />,
    );
    expect(html).toContain("<h1>Reservar en nombre del paciente</h1>");
    expect(html).toContain("Esta es una demostración. No ingrese datos reales."); // T-055 (versión demo)
    expect(html).toContain("Dr. A · lunes 14/12/2026 · 11:00");
    expect(html).toMatch(/<\/form><p><a href="\/recepcion\/agenda\?fecha=2026-12-14"[^>]*>Volver a la agenda<\/a>/);
  });
});
