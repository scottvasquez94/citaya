import { describe, expect, it } from "vitest";
import { ahoraLima, inicioDeEspacio } from "./hora-lima";

// D-010: las fechas y horas de las citas se guardan en hora de Lima (UTC−5 fijo).
// RN-010 y las demás reglas de plazos comparan contra este instante.
describe("hora de Lima (D-010)", () => {
  it("RN-010 · inicioDeEspacio('2026-12-14', '09:00') es 2026-12-14T14:00:00Z", () => {
    expect(inicioDeEspacio("2026-12-14", "09:00").toISOString()).toBe(
      "2026-12-14T14:00:00.000Z",
    );
  });

  it("RN-010 · un espacio de las 20:00 en Lima cae al día siguiente en UTC", () => {
    expect(inicioDeEspacio("2026-12-14", "20:00").toISOString()).toBe(
      "2026-12-15T01:00:00.000Z",
    );
  });

  it("RN-010 · inicioDeEspacio rechaza fechas u horas mal escritas", () => {
    expect(() => inicioDeEspacio("14/12/2026", "09:00")).toThrow();
    expect(() => inicioDeEspacio("2026-12-14", "9:00")).toThrow();
    expect(() => inicioDeEspacio("2026-02-30", "09:00")).toThrow();
    expect(() => inicioDeEspacio("2026-12-14", "24:00")).toThrow();
  });

  it("RN-010 · ahoraLima da la fecha y la hora de Lima de un instante UTC", () => {
    // Viernes 11/12/2026 a las 03:30 UTC = jueves 10/12/2026 a las 22:30 en Lima.
    expect(ahoraLima(new Date("2026-12-11T03:30:00Z"))).toEqual({
      fecha: "2026-12-10",
      hora: "22:30",
    });
  });

  it("RN-010 · ahoraLima e inicioDeEspacio son inversas", () => {
    const instante = inicioDeEspacio("2026-12-14", "09:30");
    expect(ahoraLima(instante)).toEqual({ fecha: "2026-12-14", hora: "09:30" });
  });
});
