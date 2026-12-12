// T-006 · La tabla `citas` tiene solo las columnas de 07, sin datos de salud
// (RN-019, principio 1). RN-019 sigue en BORRADOR: esta lista puede cambiar
// cuando se resuelva Q-002 (por ejemplo, con un campo de consentimiento).
import { describe, expect, it } from "vitest";
import { columnasDeTabla } from "./cliente-pruebas";

// 07-architecture, modelo de datos, tabla `citas`.
const COLUMNAS_DE_07 = [
  "id",
  "medico_id",
  "fecha",
  "hora_inicio",
  "estado",
  "cancelada_por",
  "codigo_cancelacion",
  "nombre",
  "tipo_documento",
  "numero_documento",
  "telefono",
  "correo",
  "correo_no_enviado",
  "creada_en",
].sort();

// Nombres que delatan un dato de salud. Dan un mensaje más claro que la
// comparación exacta, que de todos modos también fallaría.
const PALABRAS_DE_SALUD = [
  "motivo",
  "sintoma",
  "diagnostic",
  "tratamiento",
  "alergia",
  "medicamento",
  "receta",
  "enfermedad",
  "historia",
  "clinic",
];

describe("columnas de citas (T-006)", () => {
  it("RN-019 · ninguna columna de citas guarda datos de salud", async () => {
    const columnas = await columnasDeTabla("citas");
    const deSalud = columnas.filter((c) =>
      PALABRAS_DE_SALUD.some((p) => c.toLowerCase().includes(p)),
    );
    expect(deSalud, "Columnas con datos de salud en citas (RN-019)").toEqual([]);
  });

  it("RN-019 · la lista de columnas de citas es exactamente la de 07", async () => {
    expect(await columnasDeTabla("citas")).toEqual(COLUMNAS_DE_07);
  });
});
