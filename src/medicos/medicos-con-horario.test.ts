// T-038 · US-009: en P-01 solo aparecen los médicos con al menos un horario.
// Corre contra Supabase local. Datos ficticios.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { clienteBdPruebas } from "../bd/cliente-pruebas";
import { medicosConHorario } from "./servicios";

const bd = clienteBdPruebas();
let conHorario: string;
let sinHorario: string;

beforeAll(async () => {
  const { data, error } = await bd
    .from("medicos")
    .insert([
      { nombre: "Dr. A (prueba T-038)", especialidad: "Medicina general" },
      { nombre: "Dra. B (prueba T-038)", especialidad: null },
    ])
    .select("id, nombre");
  if (error) throw error;
  conHorario = data.find((m) => m.nombre.startsWith("Dr. A"))!.id;
  sinHorario = data.find((m) => m.nombre.startsWith("Dra. B"))!.id;
  const h = await bd
    .from("horarios_atencion")
    .insert({ medico_id: conHorario, dia_semana: 1, hora_inicio: "08:00", hora_fin: "12:00" });
  if (h.error) throw h.error;
});

afterAll(async () => {
  await bd.from("horarios_atencion").delete().eq("medico_id", conHorario);
  await bd.from("medicos").delete().in("id", [conHorario, sinHorario]);
});

describe("medicosConHorario (T-038)", () => {
  it("incluye al médico con horario, con su especialidad", async () => {
    const medicos = await medicosConHorario(bd);
    expect(medicos).toContainEqual({ id: conHorario, nombre: "Dr. A (prueba T-038)", especialidad: "Medicina general" });
  });

  it("no incluye al médico sin horario", async () => {
    const medicos = await medicosConHorario(bd);
    expect(medicos.map((m) => m.id)).not.toContain(sinHorario);
  });

  it("cada médico aparece una sola vez, aunque tenga varios horarios", async () => {
    const h = await bd
      .from("horarios_atencion")
      .insert({ medico_id: conHorario, dia_semana: 2, hora_inicio: "08:00", hora_fin: "12:00" });
    if (h.error) throw h.error;
    const ids = (await medicosConHorario(bd)).map((m) => m.id);
    expect(ids.filter((id) => id === conHorario)).toHaveLength(1);
  });
});
