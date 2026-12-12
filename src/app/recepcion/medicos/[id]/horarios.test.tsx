// T-050 · P-13 · Horarios de un médico (US-010, US-011). T-051 · P-14 ·
// Confirmar quitar el horario de una fecha (RN-006). Supabase local; datos
// ficticios. Hoy = viernes 11/12/2026.
import { renderToStaticMarkup } from "react-dom/server";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { clienteBdPruebas } from "../../../../bd/cliente-pruebas";
import { fichaDeMedico, previaQuitarFecha } from "../../../../medicos/servicios";
import { inicioDeEspacio } from "../../../../compartido/hora-lima";
import { EnviadorFalso } from "../../../../correos/enviador-falso";
import { textoDeAviso } from "../../aviso";
import { ESTADO_INICIAL_FICHA, procesarAgregarHorario, procesarConfirmarQuitar, procesarElegirFecha } from "./logica";
import { VistaFicha } from "./vista";
import { VistaQuitar } from "./quitar/vista";

const bd = clienteBdPruebas();
const viernes = inicioDeEspacio("2026-12-11", "10:00");
let drA: string;

beforeAll(async () => {
  const m = await bd.from("medicos").insert({ nombre: "Dr. A (prueba T-050)" }).select("id").single();
  if (m.error) throw m.error;
  drA = m.data.id;
});
beforeEach(async () => {
  await bd.from("citas").delete().eq("medico_id", drA);
  await bd.from("fechas_quitadas").delete().eq("medico_id", drA);
  await bd.from("horarios_atencion").delete().eq("medico_id", drA);
});
afterAll(async () => {
  await bd.from("citas").delete().eq("medico_id", drA);
  await bd.from("fechas_quitadas").delete().eq("medico_id", drA);
  await bd.from("horarios_atencion").delete().eq("medico_id", drA);
  await bd.from("medicos").delete().eq("id", drA);
});

const horario = (dia: string, inicio: string, fin: string) => {
  const f = new FormData();
  f.set("dia_semana", dia);
  f.set("hora_inicio", inicio);
  f.set("hora_fin", fin);
  return f;
};
const conFecha = (fecha: string) => {
  const f = new FormData();
  f.set("fecha", fecha);
  return f;
};
const pintarFicha = async (estado = ESTADO_INICIAL_FICHA) =>
  renderToStaticMarkup(<VistaFicha ficha={(await fichaDeMedico(bd, drA, "2026-12-11"))!} hoy="2026-12-11" estado={estado} aviso={null} />);

async function cita(hora: string, n: number) {
  const { error } = await bd.from("citas").insert({
    medico_id: drA,
    fecha: "2026-12-21",
    hora_inicio: hora,
    codigo_cancelacion: `QTAR${"ABCDEFGH"[n]}XYZ`,
    nombre: `Paciente ${n}`,
    tipo_documento: "DNI",
    numero_documento: `0000000${n}`,
    telefono: `90000000${n}`,
    correo: `p${n}@ejemplo.com`,
  });
  if (error) throw error;
}

describe("P-13 (T-050)", () => {
  it('vacío: "El Dr. A … todavía no tiene horarios."', async () => {
    expect(await pintarFicha()).toContain("El Dr. A (prueba T-050) todavía no tiene horarios.");
  });

  it('agregar un horario: "Horario agregado. Sus espacios ya aparecen para los próximos 30 días." y la lista por día', async () => {
    const estado = await procesarAgregarHorario(bd, drA, horario("1", "08:00", "12:00"));
    expect(estado).toEqual({ exito: "Horario agregado. Sus espacios ya aparecen para los próximos 30 días." });
    await procesarAgregarHorario(bd, drA, horario("1", "14:00", "18:00"));
    const html = await pintarFicha(estado);
    expect(html).toContain("Horario agregado. Sus espacios ya aparecen para los próximos 30 días.");
    expect(html).toContain("Lunes: 8:00–12:00 · 14:00–18:00");
  });

  it('RN-004 · "lunes de 11:00 a 13:00" con un horario de 8:00 a 12:00: "Se cruza con otro horario de Dr. A el lunes: 8:00 a 12:00."', async () => {
    await procesarAgregarHorario(bd, drA, horario("1", "08:00", "12:00"));
    const estado = await procesarAgregarHorario(bd, drA, horario("1", "11:00", "13:00"));
    expect(estado).toEqual({ errorHorario: "Se cruza con otro horario de Dr. A (prueba T-050) el lunes: 8:00 a 12:00." });
    expect(await pintarFicha(estado)).toContain("Se cruza con otro horario de Dr. A (prueba T-050) el lunes: 8:00 a 12:00.");
  });

  it("las listas: días de lunes a sábado (sin domingo), inicio de 8:00 a 17:30 y fin de 8:30 a 18:00", async () => {
    const html = await pintarFicha();
    const opciones = (id: string) => {
      const select = html.match(new RegExp(`<select[^>]*id="${id}"[^>]*>([\\s\\S]*?)</select>`))![1];
      return [...select.matchAll(/<option value="([^"]*)"[^>]*>([^<]*)<\/option>/g)].map((m) => m[2]);
    };
    expect(opciones("dia_semana")).toEqual(["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"]);
    expect(opciones("hora_inicio")[0]).toBe("8:00");
    expect(opciones("hora_inicio").at(-1)).toBe("17:30");
    expect(opciones("hora_inicio")).toHaveLength(20);
    expect(opciones("hora_fin")[0]).toBe("8:30");
    expect(opciones("hora_fin").at(-1)).toBe("18:00");
  });

  it("RN-002 · el servidor vuelve a validar: domingo o 7:00 dan el mensaje del catálogo", async () => {
    expect(await procesarAgregarHorario(bd, drA, horario("0", "08:00", "12:00"))).toEqual({
      errorHorario: "El horario debe estar de lunes a sábado, entre las 8:00 y las 18:00.",
    });
    expect(await procesarAgregarHorario(bd, drA, horario("1", "12:00", "08:00"))).toEqual({
      errorHorario: "La hora de fin debe ser posterior a la de inicio.",
    });
  });

  it("quitar una fecha: si es válida lleva a P-14; si no, el mensaje", async () => {
    await procesarAgregarHorario(bd, drA, horario("1", "08:00", "12:00"));
    expect(await procesarElegirFecha(bd, drA, conFecha("2026-12-21"), viernes)).toEqual({
      ir: `/recepcion/medicos/${drA}/quitar?fecha=2026-12-21`,
    });
    expect(await procesarElegirFecha(bd, drA, conFecha("2026-12-07"), viernes)).toEqual({
      errorFecha: "No se puede quitar el horario de una fecha que ya pasó.",
    });
    expect(await procesarElegirFecha(bd, drA, conFecha("2026-12-22"), viernes)).toEqual({
      errorFecha: "El Dr. A (prueba T-050) no atiende ese día.",
    });
    expect(await procesarElegirFecha(bd, drA, conFecha(""), viernes)).toEqual({ errorFecha: "Elija una fecha." });
  });

  it('"Fechas sin atención" lista las fechas quitadas de hoy en adelante', async () => {
    await procesarAgregarHorario(bd, drA, horario("1", "08:00", "12:00"));
    await bd.from("fechas_quitadas").insert([
      { medico_id: drA, fecha: "2026-12-07" },
      { medico_id: drA, fecha: "2026-12-21" },
    ]);
    const html = await pintarFicha();
    expect(html).toMatch(/<h2[^>]*>Fechas sin atención<\/h2>/);
    expect(html).toContain("lunes 21/12/2026");
    expect(html).not.toContain("lunes 07/12/2026");
  });
});

describe("P-14 (T-051)", () => {
  beforeEach(async () => {
    await procesarAgregarHorario(bd, drA, horario("1", "08:00", "12:00"));
  });

  it('con 3 citas el lunes 21/12, el botón dice "Quitar horario y cancelar 3 citas"; al confirmar, "Horario quitado. Se cancelaron 3 citas."', async () => {
    await cita("08:00", 1);
    await cita("09:00", 2);
    await cita("10:30", 3);
    const previa = await previaQuitarFecha(bd, drA, "2026-12-21", viernes);
    expect(previa.ok).toBe(true);
    if (!previa.ok) return;
    const html = renderToStaticMarkup(<VistaQuitar previa={previa.valor} medicoId={drA} fecha="2026-12-21" />);
    expect(html).toContain("¿Quitar el horario del Dr. A (prueba T-050) el lunes 21/12/2026?");
    expect(html).toContain("Se cancelarán 3 citas y se enviará un correo a cada paciente:");
    for (const linea of ["8:00 · Paciente 1", "9:00 · Paciente 2", "10:30 · Paciente 3"]) expect(html).toContain(linea);
    expect(html).toMatch(/<button[^>]*>Quitar horario y cancelar 3 citas<\/button>/);

    const r = await procesarConfirmarQuitar(bd, new EnviadorFalso(), drA, "2026-12-21", viernes);
    expect(r.aviso).toEqual({ tipo: "fecha_quitada", canceladas: 3, sinCorreo: 0 });
    expect(textoDeAviso(r.aviso)).toBe("Horario quitado. Se cancelaron 3 citas.");
    expect(r.ir).toBe(`/recepcion/medicos/${drA}`);
  });

  it('sin citas: "No hay citas reservadas." y el botón "Sí, quitar horario"', async () => {
    const previa = await previaQuitarFecha(bd, drA, "2026-12-21", viernes);
    if (!previa.ok) throw new Error("se esperaba la previa");
    const html = renderToStaticMarkup(<VistaQuitar previa={previa.valor} medicoId={drA} fecha="2026-12-21" />);
    expect(html).toContain("¿Quitar el horario del Dr. A (prueba T-050) el lunes 21/12/2026? No hay citas reservadas.");
    expect(html).toMatch(/<button[^>]*>Sí, quitar horario<\/button>/);
    expect(html).toMatch(/>No, volver</);
  });

  it('RN-006 · hoy, las citas que ya empezaron aparecen aparte: "Ya empezaron; no se cancelan"', async () => {
    await cita("08:00", 1);
    await cita("11:00", 2);
    const previa = await previaQuitarFecha(bd, drA, "2026-12-21", inicioDeEspacio("2026-12-21", "09:30"));
    if (!previa.ok) throw new Error("se esperaba la previa");
    expect(previa.valor.porCancelar.map((c) => c.hora)).toEqual(["11:00"]);
    expect(previa.valor.yaEmpezaron.map((c) => c.hora)).toEqual(["08:00"]);
    const html = renderToStaticMarkup(<VistaQuitar previa={previa.valor} medicoId={drA} fecha="2026-12-21" />);
    expect(html).toContain("Ya empezaron; no se cancelan");
    expect(html).toMatch(/<button[^>]*>Quitar horario y cancelar 1 cita<\/button>/);
  });

  it("FECHA_YA_QUITADA al confirmar: vuelve a P-13 con el mensaje", async () => {
    await procesarConfirmarQuitar(bd, new EnviadorFalso(), drA, "2026-12-21", viernes);
    const r = await procesarConfirmarQuitar(bd, new EnviadorFalso(), drA, "2026-12-21", viernes);
    expect(r.aviso).toEqual({ tipo: "error", texto: "El horario de Dr. A (prueba T-050) ya fue quitado ese día." });
  });
});
