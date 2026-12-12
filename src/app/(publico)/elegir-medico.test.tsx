// T-038 · P-01 · Elegir médico y fecha (US-001).
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { inicioDeEspacio } from "../../compartido/hora-lima";
import { ultimoDiaDelPlazo } from "../../citas/reglas";
import { ElegirMedico, validarEleccion } from "./elegir-medico";
import { ProveedorTelefono } from "../telefono";

const ahora = inicioDeEspacio("2026-12-11", "10:00"); // viernes 11/12 = hoy (09)
const medicos = [
  { id: "a", nombre: "Dr. A", especialidad: "Medicina general" },
  { id: "b", nombre: "Dra. B", especialidad: null },
];

const pintar = (props: Partial<Parameters<typeof ElegirMedico>[0]> = {}) =>
  renderToStaticMarkup(
    <ProveedorTelefono telefono="900 000 099">
      <ElegirMedico medicos={medicos} hoy="2026-12-11" ultimoDia="2027-01-10" valores={{}} errores={{}} {...props} />
    </ProveedorTelefono>,
  );

describe("ultimoDiaDelPlazo (RN-009)", () => {
  it("con hoy = viernes 11/12, el último día es el domingo 10/01/2027", () => {
    expect(ultimoDiaDelPlazo(ahora)).toBe("2027-01-10");
  });
});

describe("P-01 (T-038)", () => {
  it("lista los médicos que recibe, con su especialidad si la tiene", () => {
    const html = pintar();
    expect(html).toContain("Dr. A");
    expect(html).toContain("Medicina general");
    expect(html).toContain("Dra. B");
    expect(html.match(/type="radio"/g)).toHaveLength(2);
  });

  it("los médicos van en un fieldset con la leyenda \"Médico\"", () => {
    expect(pintar()).toMatch(/<fieldset[^>]*>\s*<legend>Médico[^<]*<\/legend>/);
  });

  it("la fecha va de hoy a hoy + 30 días, con hoy como valor inicial y el rango en texto", () => {
    const html = pintar();
    const campo = html.match(/<input[^>]*type="date"[^>]*>/)![0];
    expect(campo).toContain('min="2026-12-11"');
    expect(campo).toContain('max="2027-01-10"');
    expect(campo).toContain('value="2026-12-11"');
    expect(html).toContain("Puede reservar hasta el domingo 10/01/2027");
  });

  it('el botón dice "Ver horarios libres"', () => {
    expect(pintar()).toMatch(/<button[^>]*>Ver horarios libres<\/button>/);
  });

  it("sin médicos con horario, muestra el estado vacío con el teléfono", () => {
    const html = pintar({ medicos: [] });
    expect(html).toContain("Todavía no hay horarios para reservar. Llame al consultorio al 900 000 099.");
    expect(html).not.toContain("<form");
  });

  it("muestra el error junto al campo y conserva lo elegido", () => {
    const html = pintar({
      valores: { medico: "b", fecha: "" },
      errores: { fecha: "Elija una fecha." },
    });
    expect(html).toContain("Elija una fecha.");
    expect(html).toMatch(/<input[^>]*value="b"[^>]*checked=""|<input[^>]*checked=""[^>]*value="b"/);
    expect(html).toMatch(/<input[^>]*type="date"[^>]*aria-invalid="true"/);
  });
});

describe("validarEleccion (T-038)", () => {
  it("sin médico ni fecha, pide los dos", () => {
    expect(validarEleccion({}, medicos, ahora)).toEqual({
      ok: false,
      errores: { medico: "Elija un médico.", fecha: "Elija una fecha." },
    });
  });

  it("un médico que no está en la lista (sin horario) se trata como no elegido", () => {
    expect(validarEleccion({ medico: "z", fecha: "2026-12-14" }, medicos, ahora)).toEqual({
      ok: false,
      errores: { medico: "Elija un médico." },
    });
  });

  it("RN-009 · una fecha fuera de los 30 días da el mensaje de ESPACIO_NO_DISPONIBLE", () => {
    expect(validarEleccion({ medico: "a", fecha: "2027-01-11" }, medicos, ahora)).toEqual({
      ok: false,
      errores: { fecha: "Ese horario ya no está disponible. Elija otro." },
    });
  });

  it("una fecha que no existe se trata como no elegida", () => {
    expect(validarEleccion({ medico: "a", fecha: "2026-02-30" }, medicos, ahora)).toEqual({
      ok: false,
      errores: { fecha: "Elija una fecha." },
    });
  });

  it("con médico y fecha válidos, devuelve los dos", () => {
    expect(validarEleccion({ medico: "a", fecha: "2027-01-10" }, medicos, ahora)).toEqual({
      ok: true,
      valor: { medico: "a", fecha: "2027-01-10" },
    });
  });
});
