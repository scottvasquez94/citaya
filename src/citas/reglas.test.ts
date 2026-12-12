// Reglas de la parte `citas`.
// T-017 · dentroDelPlazo (RN-009). T-018 · cumpleAnticipacion (RN-010).
// T-019 · noEmpezo (RN-021).
import { describe, expect, it } from "vitest";
import { inicioDeEspacio } from "../compartido/hora-lima";
import { cumpleAnticipacion, dentroDelPlazo, noEmpezo } from "./reglas";

// "Hoy" = viernes 11/12/2026, hora de Lima.
const HOY_A_LAS_10 = inicioDeEspacio("2026-12-11", "10:00");

describe("dentroDelPlazo (T-017)", () => {
  it("RN-009 · hoy 11/12, el 8/01 (28 días) está dentro del plazo", () => {
    expect(dentroDelPlazo("2027-01-08", HOY_A_LAS_10)).toBe(true);
  });

  it("RN-009 · hoy 11/12, el 15/01 (35 días) está fuera del plazo", () => {
    expect(dentroDelPlazo("2027-01-15", HOY_A_LAS_10)).toBe(false);
  });

  it("RN-009 · el día 30 (10/01) está dentro; el 31 (11/01), fuera", () => {
    expect(dentroDelPlazo("2027-01-10", HOY_A_LAS_10)).toBe(true);
    expect(dentroDelPlazo("2027-01-11", HOY_A_LAS_10)).toBe(false);
  });

  it("RN-009 · hoy está dentro del plazo; ayer, no", () => {
    expect(dentroDelPlazo("2026-12-11", HOY_A_LAS_10)).toBe(true);
    expect(dentroDelPlazo("2026-12-10", HOY_A_LAS_10)).toBe(false);
  });

  it("RN-009 · cuenta desde el día de Lima: el 11/12 a las 22:00 de Lima (ya 12/12 en UTC) el 10/01 sigue dentro", () => {
    const nocheDel11 = inicioDeEspacio("2026-12-11", "22:00");
    expect(dentroDelPlazo("2027-01-10", nocheDel11)).toBe(true);
    expect(dentroDelPlazo("2027-01-11", nocheDel11)).toBe(false);
  });

  it("una fecha mal escrita es un error del programa", () => {
    expect(() => dentroDelPlazo("08/01/2027", HOY_A_LAS_10)).toThrow();
  });
});

describe("cumpleAnticipacion (T-018)", () => {
  const lunes = (hora: string) => inicioDeEspacio("2026-12-14", hora);

  it("RN-010 · a las 9:50 del lunes 14/12, el espacio de las 10:00 no cumple", () => {
    expect(cumpleAnticipacion("2026-12-14", "10:00", lunes("09:50"))).toBe(false);
  });

  it("RN-010 · a las 8:50, el espacio de las 10:00 cumple", () => {
    expect(cumpleAnticipacion("2026-12-14", "10:00", lunes("08:50"))).toBe(true);
  });

  it("RN-010 · con exactamente 1 hora (9:00 para las 10:00) cumple: \"al menos 1 hora\"", () => {
    expect(cumpleAnticipacion("2026-12-14", "10:00", lunes("09:00"))).toBe(true);
    expect(cumpleAnticipacion("2026-12-14", "10:00", new Date(lunes("09:00").getTime() + 1))).toBe(false);
  });

  it("RN-010 · un espacio que ya empezó no cumple", () => {
    expect(cumpleAnticipacion("2026-12-14", "10:00", lunes("10:30"))).toBe(false);
  });

  it("RN-010 · el día siguiente cumple aunque sea de noche", () => {
    expect(cumpleAnticipacion("2026-12-15", "08:00", lunes("22:00"))).toBe(true);
  });

  it("acepta horas de la base con segundos (\"10:00:00\")", () => {
    expect(cumpleAnticipacion("2026-12-14", "10:00:00", lunes("08:50"))).toBe(true);
  });
});

describe("noEmpezo (T-019)", () => {
  const lunes = (hora: string) => inicioDeEspacio("2026-12-14", hora);

  it("RN-021 · a las 10:40, el espacio de las 11:00 no empezó", () => {
    expect(noEmpezo("2026-12-14", "11:00", lunes("10:40"))).toBe(true);
  });

  it("RN-021 · a las 11:10, el espacio de las 11:00 ya empezó", () => {
    expect(noEmpezo("2026-12-14", "11:00", lunes("11:10"))).toBe(false);
  });

  it("RN-021 · a las 11:00 en punto, el espacio de las 11:00 ya empezó (\"ya llegó o pasó\")", () => {
    expect(noEmpezo("2026-12-14", "11:00", lunes("11:00"))).toBe(false);
  });
});

describe("puedeCancelarPaciente (RN-014)", () => {
  it("cita a las 9:00: a las 7:00 sí; a las 7:00:01 y a las 7:30, no", async () => {
    const { puedeCancelarPaciente } = await import("./reglas");
    const { inicioDeEspacio } = await import("../compartido/hora-lima");
    const a = (h: string) => inicioDeEspacio("2026-12-14", h);
    expect(puedeCancelarPaciente("2026-12-14", "09:00", a("07:00"))).toBe(true);
    expect(puedeCancelarPaciente("2026-12-14", "09:00", new Date(a("07:00").getTime() + 1000))).toBe(false);
    expect(puedeCancelarPaciente("2026-12-14", "09:00:00", a("07:30"))).toBe(false);
  });
});
