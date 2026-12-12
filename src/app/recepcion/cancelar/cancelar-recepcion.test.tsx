// T-048 · P-11 · Confirmar cancelación (US-008, RN-016, RN-017).
// Supabase local; datos ficticios. Cita del lunes 14/12 a las 9:00.
import { renderToStaticMarkup } from "react-dom/server";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { clienteBdPruebas } from "../../../bd/cliente-pruebas";
import { agendaDelDia } from "../../../citas/servicios";
import { inicioDeEspacio } from "../../../compartido/hora-lima";
import { EnviadorFalso } from "../../../correos/enviador-falso";
import { textoDeAviso } from "../aviso";
import { VistaAgenda } from "../agenda/vista";
import { citaParaCancelar, procesarCancelacionRecepcion } from "./logica";
import { VistaConfirmarCancelacion } from "./vista";

const bd = clienteBdPruebas();
const lunes = (hora: string) => inicioDeEspacio("2026-12-14", hora);
let drA: string;
let citaId: string;

beforeAll(async () => {
  const m = await bd.from("medicos").insert({ nombre: "Dr. A (prueba T-048)" }).select("id").single();
  if (m.error) throw m.error;
  drA = m.data.id;
  const h = await bd.from("horarios_atencion").insert({ medico_id: drA, dia_semana: 1, hora_inicio: "08:00", hora_fin: "10:00" });
  if (h.error) throw h.error;
});
beforeEach(async () => {
  await bd.from("citas").delete().eq("medico_id", drA);
  const c = await bd
    .from("citas")
    .insert({
      medico_id: drA,
      fecha: "2026-12-14",
      hora_inicio: "09:00",
      codigo_cancelacion: "RCPC4NCE",
      nombre: "Ana Pérez",
      tipo_documento: "DNI",
      numero_documento: "00000001",
      telefono: "900000000",
      correo: "ana@ejemplo.com",
    })
    .select("id")
    .single();
  if (c.error) throw c.error;
  citaId = c.data.id;
});
afterAll(async () => {
  await bd.from("citas").delete().eq("medico_id", drA);
  await bd.from("horarios_atencion").delete().eq("medico_id", drA);
  await bd.from("medicos").delete().eq("id", drA);
});

const agendaA = async (hora: string) =>
  renderToStaticMarkup(
    <VistaAgenda agenda={await agendaDelDia(bd, "2026-12-14")} hoy="2026-12-14" ahora={lunes(hora)} aviso={null} />,
  );

describe("P-11 (T-048)", () => {
  it("pregunta con el nombre, el médico, la fecha y la hora, y avisa del correo", async () => {
    const cita = await citaParaCancelar(bd, citaId);
    const html = renderToStaticMarkup(<VistaConfirmarCancelacion cita={cita!} />);
    expect(html).toContain(
      "¿Cancelar la cita de Ana Pérez con el Dr. A (prueba T-048) el lunes 14/12/2026 a las 9:00? Se enviará un correo de cancelación al paciente.",
    );
    expect(html).toMatch(/<button[^>]*>Sí, cancelar cita<\/button>/);
    expect(html).toMatch(/<a [^>]*href="\/recepcion\/agenda\?fecha=2026-12-14"[^>]*>No, volver a la agenda<\/a>/);
    expect(html).toContain(`<input type="hidden" name="cita" value="${citaId}"/>`);
  });

  it('a las 8:45 se cancela: aviso "Cita cancelada" y P-09 la muestra con "Cancelada por: recepcionista"', async () => {
    const r = await procesarCancelacionRecepcion(bd, new EnviadorFalso(), citaId, lunes("08:45"));
    expect(r).toEqual({ fecha: "2026-12-14", aviso: { tipo: "cancelada" } });
    expect(textoDeAviso(r.aviso)).toBe("Cita cancelada");
    const html = await agendaA("08:45");
    expect(html).toMatch(/class="cita cancelada"><p class="nombre">Ana Pérez<\/p><p>Cancelada por: recepcionista<\/p>/);
  });

  it("a las 9:10 el botón Cancelar no aparece, y confirmar igual da CITA_INICIADA sin cambiar la cita", async () => {
    expect(await agendaA("09:10")).not.toContain(`/recepcion/cancelar?cita=${citaId}`);
    expect(await agendaA("08:59")).toContain(`/recepcion/cancelar?cita=${citaId}`);
    const r = await procesarCancelacionRecepcion(bd, new EnviadorFalso(), citaId, lunes("09:10"));
    expect(r.aviso).toEqual({ tipo: "error", texto: "La cita ya empezó. No se puede cancelar." });
    const { data } = await bd.from("citas").select("estado").eq("id", citaId).single();
    expect(data?.estado).toBe("reservada");
  });

  it("una cita ya cancelada: aviso CITA_YA_CANCELADA", async () => {
    await procesarCancelacionRecepcion(bd, new EnviadorFalso(), citaId, lunes("08:00"));
    const r = await procesarCancelacionRecepcion(bd, new EnviadorFalso(), citaId, lunes("08:10"));
    expect(r.aviso).toEqual({ tipo: "error", texto: "Esta cita ya fue cancelada." });
  });

  it("un id que no existe o mal escrito: citaParaCancelar devuelve null", async () => {
    expect(await citaParaCancelar(bd, "00000000-0000-0000-0000-000000000000")).toBeNull();
    expect(await citaParaCancelar(bd, "x")).toBeNull();
  });
});
