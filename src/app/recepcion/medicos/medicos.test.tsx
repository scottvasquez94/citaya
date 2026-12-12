// T-049 · P-12 · Médicos: lista y registro (US-009). Supabase local; datos ficticios.
import { renderToStaticMarkup } from "react-dom/server";
import { afterAll, describe, expect, it } from "vitest";
import { clienteBdPruebas } from "../../../bd/cliente-pruebas";
import { medicosConSusHorarios } from "../../../medicos/servicios";
import { ESTADO_INICIAL_MEDICO, procesarRegistroMedico, resumenHorarios } from "./logica";
import { VistaMedicos } from "./vista";

const bd = clienteBdPruebas();
const creados: string[] = [];

afterAll(async () => {
  await bd.from("horarios_atencion").delete().in("medico_id", creados);
  await bd.from("medicos").delete().in("id", creados);
});

const formulario = (nombre: string, especialidad = "") => {
  const f = new FormData();
  f.set("nombre", nombre);
  f.set("especialidad", especialidad);
  return f;
};

describe("P-12 (T-049)", () => {
  it('registrar "Dra. B" muestra "Médico registrado. Ahora registre sus horarios." con el enlace a sus horarios', async () => {
    const estado = await procesarRegistroMedico(bd, formulario("Dra. B (prueba T-049)", "Pediatría"));
    expect(estado.registrado).toBeDefined();
    creados.push(estado.registrado!.id);
    const html = renderToStaticMarkup(<VistaMedicos medicos={await medicosConSusHorarios(bd)} estado={estado} />);
    expect(html).toContain("Médico registrado. Ahora registre sus horarios.");
    expect(html).toContain(`href="/recepcion/medicos/${estado.registrado!.id}"`);
  });

  it('un médico sin horarios dice "Sin horarios: no aparece para los pacientes"; con horarios, el resumen', async () => {
    const estado = await procesarRegistroMedico(bd, formulario("Dr. C (prueba T-049)"));
    const id = estado.registrado!.id;
    creados.push(id);
    let html = renderToStaticMarkup(<VistaMedicos medicos={await medicosConSusHorarios(bd)} estado={ESTADO_INICIAL_MEDICO} />);
    const fila = (h: string) => h.slice(h.indexOf("Dr. C (prueba T-049)"), h.indexOf("</tr>", h.indexOf("Dr. C (prueba T-049)")));
    expect(fila(html)).toContain("Sin horarios: no aparece para los pacientes");

    const h = await bd.from("horarios_atencion").insert([
      { medico_id: id, dia_semana: 1, hora_inicio: "14:00", hora_fin: "18:00" },
      { medico_id: id, dia_semana: 1, hora_inicio: "08:00", hora_fin: "12:00" },
      { medico_id: id, dia_semana: 3, hora_inicio: "09:00", hora_fin: "11:30" },
    ]);
    if (h.error) throw h.error;
    html = renderToStaticMarkup(<VistaMedicos medicos={await medicosConSusHorarios(bd)} estado={ESTADO_INICIAL_MEDICO} />);
    expect(fila(html)).toContain("Lun 8:00–12:00, 14:00–18:00 · Mié 9:00–11:30");
    expect(fila(html)).toContain(`href="/recepcion/medicos/${id}"`);
  });

  it("los errores van junto al campo y se conserva lo escrito", async () => {
    const vacio = await procesarRegistroMedico(bd, formulario("  "));
    expect(vacio.error).toEqual({ campo: "nombre", mensaje: "Escriba el nombre del médico." });
    const largo = await procesarRegistroMedico(bd, formulario("Dr. D", "x".repeat(61)));
    expect(largo.error).toEqual({ campo: "especialidad", mensaje: "La especialidad puede tener hasta 60 caracteres." });
    const html = renderToStaticMarkup(<VistaMedicos medicos={[]} estado={largo} />);
    expect(html).toMatch(/<input[^>]*name="nombre"[^>]*value="Dr\. D"/);
    expect(html).toMatch(/<input[^>]*id="especialidad"[^>]*aria-invalid="true"[^>]*aria-describedby="error-especialidad"/);
  });

  it('vacío: "Todavía no hay médicos registrados." y el formulario "Registrar médico"', () => {
    const html = renderToStaticMarkup(<VistaMedicos medicos={[]} estado={ESTADO_INICIAL_MEDICO} />);
    expect(html).toContain("Todavía no hay médicos registrados.");
    expect(html).toContain("<h2>Registrar médico</h2>");
  });

  it("resumenHorarios ordena por día y hora", () => {
    expect(
      resumenHorarios([
        { dia_semana: 6, hora_inicio: "08:00", hora_fin: "12:00" },
        { dia_semana: 1, hora_inicio: "14:00", hora_fin: "18:00" },
        { dia_semana: 1, hora_inicio: "08:00", hora_fin: "12:00" },
      ]),
    ).toBe("Lun 8:00–12:00, 14:00–18:00 · Sáb 8:00–12:00");
  });
});
