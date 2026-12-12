// T-025 · Reservas simultáneas (US-003, RN-008, RN-011, principio 2).
// Cada ronda lanza dos llamadas a la vez a reservar_cita (dos peticiones,
// dos transacciones). Corre contra Supabase local. Datos ficticios.
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { clienteBdPruebas } from "./cliente-pruebas";

const bd = clienteBdPruebas();
const RONDAS = 10;
let drA: string;
let draB: string;
let n = 0;

type Respuesta = { error?: string; cita?: { id: string } };

function reservar(hora: string, numero: string, medico = drA) {
  n += 1;
  return bd
    .rpc("reservar_cita", {
      p_medico_id: medico,
      p_fecha: "2026-12-14",
      p_hora_inicio: hora,
      p_codigo: `CNC${"ABCDEFGHJK"[n % 10]}${"MNPQRSTUVW"[Math.floor(n / 10) % 10]}${"23456789"[Math.floor(n / 100) % 8]}23`,
      p_nombre: "Ana Pérez",
      p_tipo_documento: "DNI",
      p_numero_documento: numero,
      p_telefono: "900000000",
      p_correo: "ana@ejemplo.com",
    })
    .then(({ data, error }) => {
      if (error) throw error;
      return data as Respuesta;
    });
}

async function crearMedico(nombre: string) {
  const { data, error } = await bd.from("medicos").insert({ nombre }).select("id").single();
  if (error) throw error;
  const h = await bd
    .from("horarios_atencion")
    .insert({ medico_id: data.id, dia_semana: 1, hora_inicio: "08:00", hora_fin: "12:00" });
  if (h.error) throw h.error;
  return data.id as string;
}

beforeAll(async () => {
  drA = await crearMedico("Dr. A (prueba T-025)");
  draB = await crearMedico("Dra. B (prueba T-025)");
});

const borrarCitas = () => bd.from("citas").delete().in("medico_id", [drA, draB]);

afterEach(async () => {
  await borrarCitas();
});

afterAll(async () => {
  await bd.from("horarios_atencion").delete().in("medico_id", [drA, draB]);
  await bd.from("medicos").delete().in("id", [drA, draB]);
});

async function reservadasDe(filtro: { hora?: string; numero?: string }) {
  let q = bd.from("citas").select("id").in("medico_id", [drA, draB]).eq("estado", "reservada");
  if (filtro.hora) q = q.eq("hora_inicio", filtro.hora);
  if (filtro.numero) q = q.eq("numero_documento", filtro.numero);
  const { data, error } = await q;
  if (error) throw error;
  return data.length;
}

describe("reservas simultáneas (T-025)", () => {
  it(`US-003 · dos reservas simultáneas del Dr. A, lunes 14/12, 9:00: una se guarda y la otra recibe ESPACIO_TOMADO (${RONDAS} rondas)`, async () => {
    for (let ronda = 0; ronda < RONDAS; ronda++) {
      const respuestas = await Promise.all([reservar("09:00", "00000001"), reservar("09:00", "00000002")]);
      expect(respuestas.filter((r) => r.cita)).toHaveLength(1);
      expect(respuestas.filter((r) => r.error === "ESPACIO_TOMADO")).toHaveLength(1);
      expect(await reservadasDe({ hora: "09:00:00" })).toBe(1);
      await borrarCitas();
    }
  });

  // Con médicos distintos: así no las ordena el bloqueo por médico y fecha,
  // y lo que se prueba es el bloqueo por documento y fecha (T-024).
  it(`RN-011 · dos reservas simultáneas del mismo DNI, que ya tiene 1 cita ese día, en espacios distintos (uno con cada médico): solo una se acepta (${RONDAS} rondas)`, async () => {
    for (let ronda = 0; ronda < RONDAS; ronda++) {
      expect((await reservar("08:00", "00000003")).cita).toBeDefined();
      const respuestas = await Promise.all([reservar("10:00", "00000003", drA), reservar("11:00", "00000003", draB)]);
      expect(respuestas.filter((r) => r.cita)).toHaveLength(1);
      expect(respuestas.filter((r) => r.error === "LIMITE_DIARIO")).toHaveLength(1);
      expect(await reservadasDe({ numero: "00000003" })).toBe(2);
      await borrarCitas();
    }
  });
});
