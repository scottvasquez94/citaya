// T-021 · Regla validarDatosPaciente (RN-012, en BORRADOR por Q-002; Q-019,
// Q-026, Q-027, D-013). Datos ficticios.
import { describe, expect, it } from "vitest";
import { validarDatosPaciente, type DatosPaciente } from "./reglas";

const ANA: DatosPaciente = {
  nombre: "Ana Pérez",
  tipo_documento: "DNI",
  numero_documento: "00000001",
  telefono: "900000000",
  correo: "ana@ejemplo.com",
};

const errorDe = (datos: Partial<DatosPaciente>) => {
  const r = validarDatosPaciente({ ...ANA, ...datos });
  return r.ok ? [] : r.errores;
};

describe("validarDatosPaciente (T-021)", () => {
  it("RN-012 · datos completos pasan", () => {
    expect(validarDatosPaciente(ANA)).toEqual({ ok: true, valor: ANA });
  });

  it("RN-012 · sin correo devuelve DATO_OBLIGATORIO en el campo correo", () => {
    expect(errorDe({ correo: "" })).toEqual([{ campo: "correo", error: "DATO_OBLIGATORIO" }]);
  });

  it("RN-012 · cada campo vacío (o de espacios) devuelve DATO_OBLIGATORIO", () => {
    expect(errorDe({ nombre: "  " })).toEqual([{ campo: "nombre", error: "DATO_OBLIGATORIO" }]);
    expect(errorDe({ numero_documento: "" })).toEqual([{ campo: "numero_documento", error: "DATO_OBLIGATORIO" }]);
    expect(errorDe({ telefono: "" })).toEqual([{ campo: "telefono", error: "DATO_OBLIGATORIO" }]);
    expect(errorDe({ tipo_documento: "" as DatosPaciente["tipo_documento"] })).toEqual([
      { campo: "tipo_documento", error: "DATO_OBLIGATORIO" },
    ]);
  });

  it("RN-012 · devuelve todos los errores a la vez, en el orden del formulario", () => {
    expect(errorDe({ nombre: "", correo: "" })).toEqual([
      { campo: "nombre", error: "DATO_OBLIGATORIO" },
      { campo: "correo", error: "DATO_OBLIGATORIO" },
    ]);
  });

  it("RN-012 · DNI \"0000001\" (7 números) o \"0000000A\" devuelve DNI_INVALIDO", () => {
    expect(errorDe({ numero_documento: "0000001" })).toEqual([{ campo: "numero_documento", error: "DNI_INVALIDO" }]);
    expect(errorDe({ numero_documento: "0000000A" })).toEqual([{ campo: "numero_documento", error: "DNI_INVALIDO" }]);
  });

  it("RN-012 · CE \"00000001\" (8 caracteres) devuelve CE_INVALIDO", () => {
    expect(errorDe({ tipo_documento: "CE", numero_documento: "00000001" })).toEqual([
      { campo: "numero_documento", error: "CE_INVALIDO" },
    ]);
  });

  it("RN-012 · CE de 9 y de 12 letras o números pasa; de 13 o con guion, no", () => {
    expect(errorDe({ tipo_documento: "CE", numero_documento: "000000001" })).toEqual([]);
    expect(errorDe({ tipo_documento: "CE", numero_documento: "0000AB000001" })).toEqual([]);
    expect(errorDe({ tipo_documento: "CE", numero_documento: "0000AB0000012" })).toEqual([
      { campo: "numero_documento", error: "CE_INVALIDO" },
    ]);
    expect(errorDe({ tipo_documento: "CE", numero_documento: "0000-00001" })).toEqual([
      { campo: "numero_documento", error: "CE_INVALIDO" },
    ]);
  });

  it("RN-012 · el número de documento se guarda sin espacios y en mayúsculas", () => {
    const r = validarDatosPaciente({ ...ANA, tipo_documento: "CE", numero_documento: " 0000 ab 0001 " });
    expect(r).toMatchObject({ ok: true, valor: { numero_documento: "0000AB0001" } });
    const dni = validarDatosPaciente({ ...ANA, numero_documento: "0000 0001" });
    expect(dni).toMatchObject({ ok: true, valor: { numero_documento: "00000001" } });
  });

  it("D-013 · teléfono \"12345\" devuelve TELEFONO_INVALIDO", () => {
    expect(errorDe({ telefono: "12345" })).toEqual([{ campo: "telefono", error: "TELEFONO_INVALIDO" }]);
  });

  it("D-013 · teléfono de 7 a 15 números, con espacios y \"+\" al inicio, pasa", () => {
    expect(errorDe({ telefono: "9000000" })).toEqual([]);
    expect(errorDe({ telefono: "+51 900 000 000" })).toEqual([]);
    expect(errorDe({ telefono: "1".repeat(15) })).toEqual([]);
  });

  it("D-013 · más de 15 números, letras o un \"+\" que no va al inicio devuelven TELEFONO_INVALIDO", () => {
    for (const telefono of ["1".repeat(16), "900-000-000", "9000000a", "900+000000"]) {
      expect(errorDe({ telefono })).toEqual([{ campo: "telefono", error: "TELEFONO_INVALIDO" }]);
    }
  });

  it("RN-012 · un correo sin @ o sin dominio devuelve CORREO_INVALIDO", () => {
    for (const correo of ["ana", "ana@", "ana@ejemplo", "ana @ejemplo.com"]) {
      expect(errorDe({ correo })).toEqual([{ campo: "correo", error: "CORREO_INVALIDO" }]);
    }
  });

  it("RN-012 · nombre de 1 o de 101 caracteres devuelve NOMBRE_LONGITUD (provisional, Q-033)", () => {
    expect(errorDe({ nombre: "A" })).toEqual([{ campo: "nombre", error: "NOMBRE_LONGITUD" }]);
    expect(errorDe({ nombre: "A".repeat(101) })).toEqual([{ campo: "nombre", error: "NOMBRE_LONGITUD" }]);
  });

  it("RN-012 · quita los espacios de los extremos de nombre, teléfono y correo", () => {
    const r = validarDatosPaciente({ ...ANA, nombre: " Ana Pérez ", telefono: " 900000000 ", correo: " ana@ejemplo.com " });
    expect(r).toEqual({ ok: true, valor: ANA });
  });
});
