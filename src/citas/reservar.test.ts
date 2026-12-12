// T-026 · Servicio reservarCita (US-002, US-007; RN-009, RN-010, RN-012,
// RN-021). T-027 (correo de confirmación) y T-028 (RN-013, RN-022).
// Corre contra Supabase local. Datos ficticios.
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { clienteBdPruebas } from "../bd/cliente-pruebas";
import { inicioDeEspacio } from "../compartido/hora-lima";
import { EnviadorFalso } from "../correos/enviador-falso";
import type { DatosPaciente } from "./reglas";
import { reservarCita } from "./servicios";

const bd = clienteBdPruebas();
const lunes = (hora: string) => inicioDeEspacio("2026-12-14", hora);
const HOY_A_LAS_10 = inicioDeEspacio("2026-12-11", "10:00");
let drA: string;

const ANA: DatosPaciente = {
  nombre: "Ana Pérez",
  tipo_documento: "DNI",
  numero_documento: "00000001",
  telefono: "900000000",
  correo: "ana@ejemplo.com",
};

beforeAll(async () => {
  const { data, error } = await bd.from("medicos").insert({ nombre: "Dr. A (prueba T-026)" }).select("id").single();
  if (error) throw error;
  drA = data.id;
  const h = await bd.from("horarios_atencion").insert({ medico_id: drA, dia_semana: 1, hora_inicio: "08:00", hora_fin: "12:00" });
  if (h.error) throw h.error;
});

afterEach(async () => {
  await bd.from("citas").delete().eq("medico_id", drA);
});

afterAll(async () => {
  await bd.from("horarios_atencion").delete().eq("medico_id", drA);
  await bd.from("medicos").delete().eq("id", drA);
});

describe("reservarCita (T-026)", () => {
  it("RN-021 · con canal recepcion a las 10:40, el espacio de las 11:00 se reserva", async () => {
    const r = await reservarCita(bd, new EnviadorFalso(), { medicoId: drA, fecha: "2026-12-14", hora: "11:00", paciente: ANA }, "recepcion", lunes("10:40"));
    expect(r).toMatchObject({ ok: true, valor: { fecha: "2026-12-14", hora_inicio: "11:00" } });
  });

  it("RN-010 · con canal web a las 10:40, el de las 11:00 devuelve ANTICIPACION_INSUFICIENTE", async () => {
    expect(await reservarCita(bd, new EnviadorFalso(), { medicoId: drA, fecha: "2026-12-14", hora: "11:00", paciente: ANA }, "web", lunes("10:40"))).toEqual({
      ok: false,
      error: "ANTICIPACION_INSUFICIENTE",
    });
  });

  it("RN-021 · a las 11:10 con canal recepcion, el de las 11:00 devuelve ESPACIO_INICIADO", async () => {
    expect(await reservarCita(bd, new EnviadorFalso(), { medicoId: drA, fecha: "2026-12-14", hora: "11:00", paciente: ANA }, "recepcion", lunes("11:10"))).toEqual({
      ok: false,
      error: "ESPACIO_INICIADO",
    });
  });

  it("US-002 · devuelve la cita con su código de cancelación (D-009) y la guarda con los datos normalizados", async () => {
    const r = await reservarCita(
      bd,
      new EnviadorFalso(),
      { medicoId: drA, fecha: "2026-12-14", hora: "09:00", paciente: { ...ANA, numero_documento: "0000 0001", nombre: " Ana Pérez " } },
      "web",
      HOY_A_LAS_10,
    );
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.valor.codigo_cancelacion).toMatch(/^[A-HJKMNP-Z2-9]{8}$/);
    const { data } = await bd.from("citas").select("nombre, numero_documento, estado").eq("id", r.valor.id).single();
    expect(data).toEqual({ nombre: "Ana Pérez", numero_documento: "00000001", estado: "reservada" });
  });

  it("RN-012 · con datos inválidos devuelve los errores por campo y no guarda nada", async () => {
    const r = await reservarCita(bd, new EnviadorFalso(), { medicoId: drA, fecha: "2026-12-14", hora: "09:00", paciente: { ...ANA, correo: "" } }, "web", HOY_A_LAS_10);
    expect(r).toEqual({ ok: false, errores: [{ campo: "correo", error: "DATO_OBLIGATORIO" }] });
    const { data } = await bd.from("citas").select("id").eq("medico_id", drA);
    expect(data).toEqual([]);
  });

  it("RN-009 · una fecha a más de 30 días devuelve ESPACIO_NO_DISPONIBLE", async () => {
    // El 18/01/2027 es lunes, a 38 días del 11/12.
    expect(await reservarCita(bd, new EnviadorFalso(), { medicoId: drA, fecha: "2027-01-18", hora: "09:00", paciente: ANA }, "web", HOY_A_LAS_10)).toEqual({
      ok: false,
      error: "ESPACIO_NO_DISPONIBLE",
    });
  });

  it("RN-008 y RN-011 · pasa los errores de reservar_cita: ESPACIO_TOMADO y LIMITE_DIARIO", async () => {
    const reservar = (hora: string, numero: string) =>
      reservarCita(bd, new EnviadorFalso(), { medicoId: drA, fecha: "2026-12-14", hora, paciente: { ...ANA, numero_documento: numero } }, "web", HOY_A_LAS_10);
    await reservar("09:00", "00000001");
    expect(await reservar("09:00", "00000002")).toEqual({ ok: false, error: "ESPACIO_TOMADO" });
    await reservar("09:30", "00000001");
    expect(await reservar("10:00", "00000001")).toEqual({ ok: false, error: "LIMITE_DIARIO" });
  });

  it("D-009 · si el código generado ya existe, genera otro y reserva igual", async () => {
    await reservarCita(bd, new EnviadorFalso(), { medicoId: drA, fecha: "2026-12-14", hora: "09:00", paciente: ANA }, "web", HOY_A_LAS_10, () => "K7MQ2XPA");
    const codigos = ["K7MQ2XPA", "H4RT9WXN"];
    const r = await reservarCita(
      bd,
      new EnviadorFalso(),
      { medicoId: drA, fecha: "2026-12-14", hora: "10:00", paciente: { ...ANA, numero_documento: "00000002" } },
      "web",
      HOY_A_LAS_10,
      () => codigos.shift()!,
    );
    expect(r).toMatchObject({ ok: true, valor: { codigo_cancelacion: "H4RT9WXN" } });
  });
});

describe("correo de confirmación al reservar (T-027 y T-028)", () => {
  const solicitud = { fecha: "2026-12-14", hora: "09:00", paciente: ANA };

  it("RN-013 · con el enviador falso, reservar envía un correo al paciente con \"lunes 14/12/2026\", \"9:00\" y el código", async () => {
    const enviador = new EnviadorFalso();
    const r = await reservarCita(bd, enviador, { ...solicitud, medicoId: drA }, "web", HOY_A_LAS_10);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(enviador.enviados).toHaveLength(1);
    const correo = enviador.enviados[0];
    expect(correo.para).toBe("ana@ejemplo.com");
    expect(correo.texto).toContain("lunes 14/12/2026");
    expect(correo.texto).toContain("9:00");
    expect(correo.texto).toContain(r.valor.codigo_cancelacion);
    expect(correo.texto).toContain("Dr. A (prueba T-026)");
    expect(r.valor.correo_no_enviado).toBe(false);
  });

  it("RN-022 · con un enviador que falla: la cita queda reservada, devuelve el código y correo_no_enviado = true", async () => {
    const r = await reservarCita(bd, new EnviadorFalso({ fallarEnIntentos: [1] }), { ...solicitud, medicoId: drA }, "web", HOY_A_LAS_10);
    expect(r).toMatchObject({ ok: true, valor: { correo_no_enviado: true } });
    if (!r.ok) return;
    expect(r.valor.codigo_cancelacion).toMatch(/^[A-HJKMNP-Z2-9]{8}$/);
    const { data } = await bd.from("citas").select("estado, correo_no_enviado").eq("id", r.valor.id).single();
    expect(data).toEqual({ estado: "reservada", correo_no_enviado: true });
  });

  it("RN-022 · si la reserva no se guarda, no se envía ningún correo", async () => {
    const enviador = new EnviadorFalso();
    await reservarCita(bd, enviador, { ...solicitud, medicoId: drA, paciente: { ...ANA, correo: "" } }, "web", HOY_A_LAS_10);
    expect(enviador.intentos).toBe(0);
  });
});
