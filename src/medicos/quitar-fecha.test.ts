// T-016 · Servicio quitarFecha (RN-005, RN-006, RN-022): valida (T-014),
// llama a quitar_fecha (T-015) y envía el correo de cancelación de cada cita.
// Corre contra Supabase local, con el enviador falso. Datos ficticios.
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { clienteBdPruebas } from "../bd/cliente-pruebas";
import { inicioDeEspacio } from "../compartido/hora-lima";
import { EnviadorFalso } from "../correos/enviador-falso";
import { quitarFecha } from "./servicios";

const bd = clienteBdPruebas();
const VIERNES_11_A_LAS_10 = inicioDeEspacio("2026-12-11", "10:00");
let drA: string;

const PACIENTES = [
  { hora: "08:00", nombre: "Ana Pérez", correo: "ana@ejemplo.com", dni: "00000001", codigo: "QFDA2345" },
  { hora: "08:30", nombre: "Luis Ramos", correo: "luis@ejemplo.com", dni: "00000002", codigo: "QFDB2345" },
  { hora: "09:00", nombre: "Rosa Díaz", correo: "rosa@ejemplo.com", dni: "00000003", codigo: "QFDC2345" },
];

async function crearCitasDel21() {
  const { error } = await bd.from("citas").insert(
    PACIENTES.map((p) => ({
      medico_id: drA,
      fecha: "2026-12-21",
      hora_inicio: p.hora,
      codigo_cancelacion: p.codigo,
      nombre: p.nombre,
      tipo_documento: "DNI",
      numero_documento: p.dni,
      telefono: "900000000",
      correo: p.correo,
    })),
  );
  if (error) throw error;
}

async function citasDel21() {
  const { data, error } = await bd
    .from("citas")
    .select("hora_inicio, estado, cancelada_por, correo_no_enviado")
    .eq("medico_id", drA)
    .eq("fecha", "2026-12-21")
    .order("hora_inicio");
  if (error) throw error;
  return data;
}

beforeAll(async () => {
  const { data, error } = await bd
    .from("medicos")
    .insert({ nombre: "Dr. A (prueba T-016)" })
    .select("id")
    .single();
  if (error) throw error;
  drA = data.id;
  // El Dr. A atiende los lunes de 8:00 a 12:00.
  const horario = await bd
    .from("horarios_atencion")
    .insert({ medico_id: drA, dia_semana: 1, hora_inicio: "08:00", hora_fin: "12:00" });
  if (horario.error) throw horario.error;
});

beforeEach(crearCitasDel21);

afterEach(async () => {
  await bd.from("citas").delete().eq("medico_id", drA);
  await bd.from("fechas_quitadas").delete().eq("medico_id", drA);
});

afterAll(async () => {
  await bd.from("horarios_atencion").delete().eq("medico_id", drA);
  await bd.from("medicos").delete().eq("id", drA);
});

describe("quitarFecha (T-016)", () => {
  it("RN-022 · con un enviador que falla en el segundo correo: las 3 citas quedan canceladas, hay 2 envíos y solo la segunda queda con correo_no_enviado", async () => {
    const enviador = new EnviadorFalso({ fallarEnIntentos: [2] });

    const resultado = await quitarFecha(bd, enviador, drA, "2026-12-21", VIERNES_11_A_LAS_10);

    expect(resultado).toEqual({ ok: true, valor: { canceladas: 3, correosNoEnviados: 1 } });
    expect(enviador.enviados).toHaveLength(2);
    expect(await citasDel21()).toEqual([
      { hora_inicio: "08:00:00", estado: "cancelada", cancelada_por: "sistema", correo_no_enviado: false },
      { hora_inicio: "08:30:00", estado: "cancelada", cancelada_por: "sistema", correo_no_enviado: true },
      { hora_inicio: "09:00:00", estado: "cancelada", cancelada_por: "sistema", correo_no_enviado: false },
    ]);
  });

  it("RN-006 · cada paciente recibe su correo de cancelación, en orden de hora", async () => {
    const enviador = new EnviadorFalso();
    await quitarFecha(bd, enviador, drA, "2026-12-21", VIERNES_11_A_LAS_10);

    expect(enviador.enviados.map((c) => c.para)).toEqual(PACIENTES.map((p) => p.correo));
    expect(enviador.enviados[1].texto).toContain("Luis Ramos");
    expect(enviador.enviados[1].texto).toContain("lunes 21/12/2026");
    expect(enviador.enviados[1].texto).toContain("8:30");
    // El correo nombra al médico tal como está registrado.
    expect(enviador.enviados[1].texto).toContain("Dr. A (prueba T-016)");
  });

  it("RN-005 · el lunes 7/12 devuelve FECHA_PASADA, no cancela nada y no envía correos", async () => {
    const enviador = new EnviadorFalso();
    expect(await quitarFecha(bd, enviador, drA, "2026-12-07", VIERNES_11_A_LAS_10)).toEqual({
      ok: false,
      error: "FECHA_PASADA",
    });
    expect(enviador.intentos).toBe(0);
    expect((await citasDel21()).every((c) => c.estado === "reservada")).toBe(true);
  });

  it("RN-005 · el martes 22/12 devuelve MEDICO_NO_ATIENDE", async () => {
    expect(await quitarFecha(bd, new EnviadorFalso(), drA, "2026-12-22", VIERNES_11_A_LAS_10)).toEqual({
      ok: false,
      error: "MEDICO_NO_ATIENDE",
    });
  });

  it("RN-005 · quitar dos veces el 21/12 devuelve FECHA_YA_QUITADA y no envía más correos", async () => {
    await quitarFecha(bd, new EnviadorFalso(), drA, "2026-12-21", VIERNES_11_A_LAS_10);
    const enviador = new EnviadorFalso();
    expect(await quitarFecha(bd, enviador, drA, "2026-12-21", VIERNES_11_A_LAS_10)).toEqual({
      ok: false,
      error: "FECHA_YA_QUITADA",
    });
    expect(enviador.intentos).toBe(0);
  });

  it("RN-006 · sin citas reservadas ese día, quita la fecha y no envía correos", async () => {
    const enviador = new EnviadorFalso();
    expect(await quitarFecha(bd, enviador, drA, "2026-12-28", VIERNES_11_A_LAS_10)).toEqual({
      ok: true,
      valor: { canceladas: 0, correosNoEnviados: 0 },
    });
    expect(enviador.intentos).toBe(0);
  });
});
