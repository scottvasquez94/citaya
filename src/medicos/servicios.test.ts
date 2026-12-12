// T-008 · Servicio registrarMedico (US-009). Corre contra Supabase local.
import { afterEach, describe, expect, it } from "vitest";
import { clienteBdPruebas } from "../bd/cliente-pruebas";
import { registrarMedico } from "./servicios";

const bd = clienteBdPruebas();
const creados: string[] = [];

afterEach(async () => {
  if (creados.length) await bd.from("medicos").delete().in("id", creados.splice(0));
});

describe("registrarMedico (T-008)", () => {
  it("US-009 · \"Dra. B\" sin especialidad se guarda", async () => {
    const resultado = await registrarMedico(bd, { nombre: "Dra. B" });
    expect(resultado.ok).toBe(true);
    if (!resultado.ok) return;
    creados.push(resultado.valor.id);

    const { data } = await bd
      .from("medicos")
      .select("nombre, especialidad")
      .eq("id", resultado.valor.id)
      .single();
    expect(data).toEqual({ nombre: "Dra. B", especialidad: null });
  });

  it("US-009 · con especialidad, la guarda sin espacios de más", async () => {
    const resultado = await registrarMedico(bd, { nombre: " Dr. A ", especialidad: " Medicina general " });
    expect(resultado).toMatchObject({
      ok: true,
      valor: { nombre: "Dr. A", especialidad: "Medicina general" },
    });
    if (resultado.ok) creados.push(resultado.valor.id);
  });

  it("US-009 · nombre vacío devuelve MEDICO_NOMBRE_OBLIGATORIO y no guarda nada", async () => {
    const { count: antes } = await bd.from("medicos").select("id", { count: "exact", head: true });
    expect(await registrarMedico(bd, { nombre: "" })).toEqual({
      ok: false,
      error: "MEDICO_NOMBRE_OBLIGATORIO",
    });
    const { count: despues } = await bd.from("medicos").select("id", { count: "exact", head: true });
    expect(despues).toBe(antes);
  });
});
