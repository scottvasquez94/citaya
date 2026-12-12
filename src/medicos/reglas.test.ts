// Reglas de la parte `medicos`.
// T-008 · validarMedico (US-009, Q-024, Q-030).
// T-009 y T-010 · validarHorario (RN-002, RN-003). T-011 · validarSinCruces (RN-004).
// T-013 · calcularEspacios (RN-001, RN-005). T-014 · validarQuitarFecha (RN-005).
import { describe, expect, it } from "vitest";
import { inicioDeEspacio } from "../compartido/hora-lima";
import {
  calcularEspacios,
  validarHorario,
  validarMedico,
  validarQuitarFecha,
  validarSinCruces,
} from "./reglas";

describe("validarMedico (T-008)", () => {
  it("US-009 · nombre vacío devuelve MEDICO_NOMBRE_OBLIGATORIO", () => {
    expect(validarMedico({ nombre: "" })).toEqual({ ok: false, error: "MEDICO_NOMBRE_OBLIGATORIO" });
  });

  it("US-009 · nombre de solo espacios devuelve MEDICO_NOMBRE_OBLIGATORIO", () => {
    expect(validarMedico({ nombre: "   " })).toEqual({ ok: false, error: "MEDICO_NOMBRE_OBLIGATORIO" });
  });

  it("US-009 · nombre de 1 carácter devuelve MEDICO_NOMBRE_LONGITUD", () => {
    expect(validarMedico({ nombre: "A" })).toEqual({ ok: false, error: "MEDICO_NOMBRE_LONGITUD" });
  });

  it("US-009 · nombre de 101 caracteres devuelve MEDICO_NOMBRE_LONGITUD", () => {
    expect(validarMedico({ nombre: "A".repeat(101) })).toEqual({
      ok: false,
      error: "MEDICO_NOMBRE_LONGITUD",
    });
  });

  it("US-009 · nombres de 2 y de 100 caracteres pasan", () => {
    expect(validarMedico({ nombre: "Al" }).ok).toBe(true);
    expect(validarMedico({ nombre: "A".repeat(100) }).ok).toBe(true);
  });

  it("US-009 · las letras con tilde cuentan como un carácter", () => {
    expect(validarMedico({ nombre: "Á".repeat(100) }).ok).toBe(true);
  });

  it("US-009 · especialidad de 61 caracteres devuelve MEDICO_ESPECIALIDAD_LARGA", () => {
    expect(validarMedico({ nombre: "Dra. B", especialidad: "P".repeat(61) })).toEqual({
      ok: false,
      error: "MEDICO_ESPECIALIDAD_LARGA",
    });
  });

  it("US-009 · \"Dra. B\" sin especialidad pasa, con especialidad null", () => {
    expect(validarMedico({ nombre: "Dra. B" })).toEqual({
      ok: true,
      valor: { nombre: "Dra. B", especialidad: null },
    });
  });

  it("US-009 · una especialidad vacía o de espacios se guarda como null", () => {
    expect(validarMedico({ nombre: "Dra. B", especialidad: "  " })).toEqual({
      ok: true,
      valor: { nombre: "Dra. B", especialidad: null },
    });
  });

  it("US-009 · quita los espacios de los extremos", () => {
    expect(validarMedico({ nombre: "  Dr. A  ", especialidad: " Medicina general " })).toEqual({
      ok: true,
      valor: { nombre: "Dr. A", especialidad: "Medicina general" },
    });
  });
});

// dia_semana: 1 = lunes … 6 = sábado, 7 = domingo.
describe("validarHorario · horario del consultorio (T-009)", () => {
  const FUERA = { ok: false, error: "HORARIO_FUERA_DEL_CONSULTORIO" };

  it("RN-002 · \"Dra. B, domingo de 9:00 a 13:00\" devuelve HORARIO_FUERA_DEL_CONSULTORIO", () => {
    expect(validarHorario({ dia_semana: 7, hora_inicio: "09:00", hora_fin: "13:00" })).toEqual(FUERA);
  });

  it("RN-002 · \"Dr. A, viernes de 17:00 a 19:00\" devuelve HORARIO_FUERA_DEL_CONSULTORIO", () => {
    expect(validarHorario({ dia_semana: 5, hora_inicio: "17:00", hora_fin: "19:00" })).toEqual(FUERA);
  });

  it("RN-002 · empezar a las 7:30 devuelve HORARIO_FUERA_DEL_CONSULTORIO", () => {
    expect(validarHorario({ dia_semana: 1, hora_inicio: "07:30", hora_fin: "10:00" })).toEqual(FUERA);
  });

  it("RN-002 · un día fuera de 1 a 7 devuelve HORARIO_FUERA_DEL_CONSULTORIO", () => {
    expect(validarHorario({ dia_semana: 0, hora_inicio: "09:00", hora_fin: "13:00" })).toEqual(FUERA);
    expect(validarHorario({ dia_semana: 1.5, hora_inicio: "09:00", hora_fin: "13:00" })).toEqual(FUERA);
  });

  it("RN-002 · \"Dra. B, sábado de 9:00 a 13:00\" pasa", () => {
    expect(validarHorario({ dia_semana: 6, hora_inicio: "09:00", hora_fin: "13:00" })).toEqual({
      ok: true,
      valor: { dia_semana: 6, hora_inicio: "09:00", hora_fin: "13:00" },
    });
  });

  it("RN-002 · lunes de 8:00 a 18:00 (el horario completo) pasa", () => {
    expect(validarHorario({ dia_semana: 1, hora_inicio: "08:00", hora_fin: "18:00" }).ok).toBe(true);
  });

  it("una hora mal escrita es un error del programa, no del usuario", () => {
    expect(() => validarHorario({ dia_semana: 1, hora_inicio: "8:00", hora_fin: "12:00" })).toThrow();
    expect(() => validarHorario({ dia_semana: 1, hora_inicio: "08:00", hora_fin: "12h" })).toThrow();
  });
});

describe("validarHorario · media hora y orden (T-010)", () => {
  const NO_MEDIA_HORA = { ok: false, error: "HORARIO_NO_MEDIA_HORA" };
  const INICIO_MAYOR = { ok: false, error: "HORARIO_INICIO_MAYOR" };

  it("RN-003 · \"Dr. A, martes de 8:15 a 12:00\" devuelve HORARIO_NO_MEDIA_HORA", () => {
    expect(validarHorario({ dia_semana: 2, hora_inicio: "08:15", hora_fin: "12:00" })).toEqual(NO_MEDIA_HORA);
  });

  it("RN-003 · terminar a las 11:45 devuelve HORARIO_NO_MEDIA_HORA", () => {
    expect(validarHorario({ dia_semana: 2, hora_inicio: "08:00", hora_fin: "11:45" })).toEqual(NO_MEDIA_HORA);
  });

  it("RN-003 · de 12:00 a 10:00 devuelve HORARIO_INICIO_MAYOR", () => {
    expect(validarHorario({ dia_semana: 2, hora_inicio: "12:00", hora_fin: "10:00" })).toEqual(INICIO_MAYOR);
  });

  it("RN-003 · de 10:00 a 10:00 (sin duración) devuelve HORARIO_INICIO_MAYOR", () => {
    expect(validarHorario({ dia_semana: 2, hora_inicio: "10:00", hora_fin: "10:00" })).toEqual(INICIO_MAYOR);
  });

  it("RN-003 · de 8:30 a 12:30 pasa", () => {
    expect(validarHorario({ dia_semana: 3, hora_inicio: "08:30", hora_fin: "12:30" }).ok).toBe(true);
  });

  it("RN-003 · de 10:00 a 10:30 (un solo espacio) pasa", () => {
    expect(validarHorario({ dia_semana: 3, hora_inicio: "10:00", hora_fin: "10:30" }).ok).toBe(true);
  });

  it("RN-002 · fuera del consultorio se informa antes que la media hora: de 7:15 a 9:00", () => {
    expect(validarHorario({ dia_semana: 2, hora_inicio: "07:15", hora_fin: "09:00" })).toEqual({
      ok: false,
      error: "HORARIO_FUERA_DEL_CONSULTORIO",
    });
  });
});

describe("validarSinCruces (T-011)", () => {
  const DR_A = "medico-a";
  const DRA_B = "medico-b";
  const LUNES_A = { medico_id: DR_A, dia_semana: 1, hora_inicio: "08:00", hora_fin: "12:00" };
  const existentes = [
    LUNES_A,
    { medico_id: DR_A, dia_semana: 2, hora_inicio: "11:00", hora_fin: "13:00" },
    { medico_id: DRA_B, dia_semana: 1, hora_inicio: "14:00", hora_fin: "18:00" },
  ];

  it("RN-004 · con \"Dr. A, lunes de 8:00 a 12:00\", registrar \"Dr. A, lunes de 11:00 a 13:00\" devuelve HORARIO_CRUZADO", () => {
    const nuevo = { medico_id: DR_A, dia_semana: 1, hora_inicio: "11:00", hora_fin: "13:00" };
    expect(validarSinCruces(nuevo, existentes)).toEqual({
      ok: false,
      error: "HORARIO_CRUZADO",
      cruce: LUNES_A, // para el mensaje: "Se cruza con otro horario de Dr. A el lunes: 8:00 a 12:00."
    });
  });

  it("RN-004 · \"Dr. A, lunes de 14:00 a 18:00\" pasa", () => {
    const nuevo = { medico_id: DR_A, dia_semana: 1, hora_inicio: "14:00", hora_fin: "18:00" };
    expect(validarSinCruces(nuevo, existentes)).toEqual({ ok: true, valor: nuevo });
  });

  it("RN-004 · \"Dra. B, lunes de 11:00 a 13:00\" pasa (otro médico)", () => {
    const nuevo = { medico_id: DRA_B, dia_semana: 1, hora_inicio: "11:00", hora_fin: "13:00" };
    expect(validarSinCruces(nuevo, existentes).ok).toBe(true);
  });

  it("RN-004 · el mismo horario en otro día de la semana pasa", () => {
    const nuevo = { medico_id: DR_A, dia_semana: 3, hora_inicio: "08:00", hora_fin: "12:00" };
    expect(validarSinCruces(nuevo, existentes).ok).toBe(true);
  });

  it("RN-004 · un horario dentro de otro, o que lo contiene, devuelve HORARIO_CRUZADO", () => {
    const dentro = { medico_id: DR_A, dia_semana: 1, hora_inicio: "09:00", hora_fin: "10:00" };
    const contiene = { medico_id: DR_A, dia_semana: 1, hora_inicio: "08:00", hora_fin: "18:00" };
    expect(validarSinCruces(dentro, existentes)).toMatchObject({ ok: false, error: "HORARIO_CRUZADO" });
    expect(validarSinCruces(contiene, existentes)).toMatchObject({ ok: false, error: "HORARIO_CRUZADO" });
  });

  it("RN-004 · el mismo horario exacto devuelve HORARIO_CRUZADO", () => {
    expect(validarSinCruces({ ...LUNES_A }, existentes)).toMatchObject({ ok: false, error: "HORARIO_CRUZADO" });
  });

  it("RN-004 · horarios que solo se tocan (12:00) no se cruzan: no comparten espacios (RN-001)", () => {
    const despues = { medico_id: DR_A, dia_semana: 1, hora_inicio: "12:00", hora_fin: "14:00" };
    const antes = { medico_id: DR_A, dia_semana: 2, hora_inicio: "08:00", hora_fin: "11:00" };
    expect(validarSinCruces(despues, existentes).ok).toBe(true);
    expect(validarSinCruces(antes, existentes).ok).toBe(true);
  });

  it("RN-004 · compara con horarios leídos de la base, que traen segundos (\"08:00:00\")", () => {
    const deLaBase = [{ medico_id: DR_A, dia_semana: 1, hora_inicio: "08:00:00", hora_fin: "12:00:00" }];
    const nuevo = { medico_id: DR_A, dia_semana: 1, hora_inicio: "11:00", hora_fin: "13:00" };
    expect(validarSinCruces(nuevo, deLaBase)).toMatchObject({ ok: false, error: "HORARIO_CRUZADO" });
    expect(() =>
      validarSinCruces(nuevo, [{ ...deLaBase[0], hora_inicio: "08:00:30" }]),
    ).toThrow();
  });

  it("RN-004 · sin horarios previos pasa", () => {
    const nuevo = { medico_id: DR_A, dia_semana: 1, hora_inicio: "08:00", hora_fin: "12:00" };
    expect(validarSinCruces(nuevo, []).ok).toBe(true);
  });
});

describe("calcularEspacios (T-013)", () => {
  const LUNES_8_A_10 = { dia_semana: 1, hora_inicio: "08:00", hora_fin: "10:00" };

  it("RN-001 · \"Dr. A, lunes de 8:00 a 10:00\" da 8:00, 8:30, 9:00 y 9:30 el lunes 14/12", () => {
    expect(calcularEspacios([LUNES_8_A_10], "2026-12-14", false)).toEqual(["08:00", "08:30", "09:00", "09:30"]);
  });

  it("RN-005 · con la fecha quitada, da una lista vacía", () => {
    expect(calcularEspacios([LUNES_8_A_10], "2026-12-21", true)).toEqual([]);
  });

  it("RN-001 · solo usa los horarios del día de la semana de la fecha", () => {
    const martes = { dia_semana: 2, hora_inicio: "15:00", hora_fin: "16:00" };
    expect(calcularEspacios([LUNES_8_A_10, martes], "2026-12-15", false)).toEqual(["15:00", "15:30"]);
  });

  it("RN-004 · varios horarios el mismo día dan sus espacios en orden", () => {
    const tarde = { dia_semana: 1, hora_inicio: "14:00", hora_fin: "15:00" };
    expect(calcularEspacios([tarde, LUNES_8_A_10], "2026-12-14", false)).toEqual([
      "08:00", "08:30", "09:00", "09:30", "14:00", "14:30",
    ]);
  });

  it("RN-002 · un domingo no tiene espacios", () => {
    expect(calcularEspacios([LUNES_8_A_10], "2026-12-13", false)).toEqual([]);
  });

  it("acepta horarios leídos de la base, con segundos (\"08:00:00\")", () => {
    const deLaBase = { dia_semana: 1, hora_inicio: "08:00:00", hora_fin: "09:00:00" };
    expect(calcularEspacios([deLaBase], "2026-12-14", false)).toEqual(["08:00", "08:30"]);
  });

  it("una fecha mal escrita o inexistente es un error del programa", () => {
    expect(() => calcularEspacios([LUNES_8_A_10], "14/12/2026", false)).toThrow();
    expect(() => calcularEspacios([LUNES_8_A_10], "2026-02-30", false)).toThrow();
  });
});

describe("validarQuitarFecha (T-014)", () => {
  // Hora de Lima, como en el resto del backlog: "hoy" = viernes 11/12/2026.
  const VIERNES_11_A_LAS_10 = inicioDeEspacio("2026-12-11", "10:00");
  const LUNES_14_A_LAS_7 = inicioDeEspacio("2026-12-14", "07:00");
  const horariosDrA = [
    { dia_semana: 1, hora_inicio: "08:00", hora_fin: "12:00" },
    { dia_semana: 1, hora_inicio: "14:00", hora_fin: "18:00" },
    { dia_semana: 5, hora_inicio: "08:00", hora_fin: "12:00" },
  ];

  it("RN-005 · quitar el lunes 7/12 devuelve FECHA_PASADA", () => {
    expect(validarQuitarFecha("2026-12-07", VIERNES_11_A_LAS_10, horariosDrA, [])).toEqual({
      ok: false,
      error: "FECHA_PASADA",
    });
  });

  it("RN-005 · quitar dos veces el 21/12 devuelve FECHA_YA_QUITADA", () => {
    expect(validarQuitarFecha("2026-12-21", VIERNES_11_A_LAS_10, horariosDrA, [])).toEqual({
      ok: true,
      valor: "2026-12-21",
    });
    expect(validarQuitarFecha("2026-12-21", VIERNES_11_A_LAS_10, horariosDrA, ["2026-12-21"])).toEqual({
      ok: false,
      error: "FECHA_YA_QUITADA",
    });
  });

  it("RN-005 · el lunes 14/12 a las 7:00 se puede quitar ese mismo día (Q-020)", () => {
    expect(validarQuitarFecha("2026-12-14", LUNES_14_A_LAS_7, horariosDrA, []).ok).toBe(true);
  });

  it("RN-005 · hoy se puede quitar aunque el horario ya haya empezado (RN-006 decide qué citas se cancelan)", () => {
    const viernesALas11 = inicioDeEspacio("2026-12-11", "11:00");
    expect(validarQuitarFecha("2026-12-11", viernesALas11, horariosDrA, []).ok).toBe(true);
  });

  it("RN-005 · \"hoy\" es el día de Lima, no el de UTC: el domingo 13/12 a las 22:00 de Lima ya es lunes en UTC", () => {
    const domingoNoche = inicioDeEspacio("2026-12-13", "22:00"); // 2026-12-14T03:00Z
    expect(validarQuitarFecha("2026-12-14", domingoNoche, horariosDrA, []).ok).toBe(true);
    const lunesNoche = inicioDeEspacio("2026-12-14", "22:00"); // 2026-12-15T03:00Z
    expect(validarQuitarFecha("2026-12-14", lunesNoche, horariosDrA, []).ok).toBe(true);
  });

  it("RN-005 · solo en días en que el médico atiende: el martes 15/12 devuelve MEDICO_NO_ATIENDE", () => {
    expect(validarQuitarFecha("2026-12-15", VIERNES_11_A_LAS_10, horariosDrA, [])).toEqual({
      ok: false,
      error: "MEDICO_NO_ATIENDE",
    });
  });

  it("RN-005 · un domingo devuelve MEDICO_NO_ATIENDE", () => {
    expect(validarQuitarFecha("2026-12-13", VIERNES_11_A_LAS_10, horariosDrA, [])).toMatchObject({
      error: "MEDICO_NO_ATIENDE",
    });
  });

  it("RN-005 · una fecha pasada se informa antes que las otras razones", () => {
    expect(validarQuitarFecha("2026-12-08", VIERNES_11_A_LAS_10, horariosDrA, ["2026-12-08"])).toMatchObject({
      error: "FECHA_PASADA",
    });
  });

  it("una fecha mal escrita es un error del programa", () => {
    expect(() => validarQuitarFecha("21/12/2026", VIERNES_11_A_LAS_10, horariosDrA, [])).toThrow();
  });
});
