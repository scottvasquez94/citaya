// T-040 · P-03 · Datos para reservar (US-002). T-041 · volver a P-02 si el
// espacio ya fue tomado (US-003).
import type { SupabaseClient } from "@supabase/supabase-js";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";
import { inicioDeEspacio } from "../../../compartido/hora-lima";
import { EnviadorFalso } from "../../../correos/enviador-falso";
import { ESTADO_INICIAL, procesarReserva, type EstadoReserva } from "./logica";
import { VistaReserva } from "./vista";

const ahora = inicioDeEspacio("2026-12-11", "10:00");
const MEDICO = "00000000-0000-0000-0000-0000000000a1";

function formulario(datos: Record<string, string>) {
  const f = new FormData();
  const base = { medico: MEDICO, fecha: "2026-12-14", hora: "09:00", tipo_documento: "DNI" };
  for (const [k, v] of Object.entries({ ...base, ...datos })) f.set(k, v);
  return f;
}

const completo = {
  nombre: "Ana Pérez",
  numero_documento: "00000001",
  telefono: "900000000",
  correo: "ana@ejemplo.com",
};

/** Una base que no debe usarse (la validación falla antes). */
const sinBase = new Proxy({}, { get: () => { throw new Error("no debía usar la base"); } }) as SupabaseClient;

/** Una base cuyo reservar_cita responde con un error del catálogo. */
const baseQueResponde = (error: string) => ({ rpc: async () => ({ data: { error }, error: null }) }) as unknown as SupabaseClient;

const pintar = (estado: EstadoReserva) =>
  renderToStaticMarkup(
    <VistaReserva
      resumen="Dr. A · lunes 14/12/2026 · 9:00"
      espacio={{ medico: MEDICO, fecha: "2026-12-14", hora: "09:00" }}
      estado={estado}
    />,
  );

describe("P-03 (T-040)", () => {
  it('enviar sin correo muestra "Escriba su correo." y conserva el nombre escrito', async () => {
    const r = await procesarReserva(sinBase, new EnviadorFalso(), formulario({ ...completo, correo: "" }), ahora);
    expect(r.tipo).toBe("formulario");
    if (r.tipo !== "formulario") return;
    expect(r.estado.errores).toEqual([{ campo: "correo", mensaje: "Escriba su correo." }]);

    const html = pintar(r.estado);
    expect(html).toContain("Escriba su correo.");
    expect(html).toMatch(/<input[^>]*name="nombre"[^>]*value="Ana Pérez"/);
    expect(html).toMatch(/<input[^>]*name="telefono"[^>]*value="900000000"/);
  });

  it("el formulario no tiene campos de motivo, síntomas ni otros datos de salud (RN-019)", () => {
    const html = pintar(ESTADO_INICIAL);
    const nombres = [...html.matchAll(/<input[^>]*name="([^"]+)"/g)].map((m) => m[1]);
    expect(new Set(nombres)).toEqual(
      new Set(["medico", "fecha", "hora", "nombre", "tipo_documento", "numero_documento", "telefono", "correo"]),
    );
    expect(html).not.toMatch(/motivo|síntoma|sintoma|diagn/i);
    expect(html).not.toContain("<textarea");
  });

  it("T-055 · Q-002 (versión demo): antes del botón dice que es una demostración y que no se ingresen datos reales", () => {
    const html = pintar(ESTADO_INICIAL);
    const aviso = "Esta es una demostración. No ingrese datos reales.";
    expect(html).toContain(aviso);
    expect(html.indexOf(aviso)).toBeLessThan(html.indexOf("Reservar cita</button>"));
    expect(html.indexOf(aviso)).toBeGreaterThan(html.indexOf('id="correo"'));
  });

  it("muestra el resumen de la cita, la ayuda y las etiquetas con (obligatorio)", () => {
    const html = pintar(ESTADO_INICIAL);
    expect(html).toContain("Dr. A · lunes 14/12/2026 · 9:00");
    expect(html).toContain(
      "Escriba los datos de la persona que recibirá la atención. Si la cita es para un menor, use su documento.",
    );
    for (const etiqueta of ["Nombre completo", "Número de documento", "Teléfono", "Correo"]) {
      expect(html).toMatch(new RegExp(`<label[^>]*>${etiqueta} \\(obligatorio\\)</label>`));
    }
    expect(html).toMatch(/<fieldset[^>]*>\s*<legend>Tipo de documento \(obligatorio\)<\/legend>/);
    expect(html).toMatch(/<button[^>]*type="submit"[^>]*>Reservar cita<\/button>/);
  });

  it("DNI marcado por defecto, autocomplete en nombre, teléfono y correo, e inputmode numérico para el DNI", () => {
    const html = pintar(ESTADO_INICIAL);
    expect(html).toMatch(/<input[^>]*value="DNI"[^>]*checked=""|<input[^>]*checked=""[^>]*value="DNI"/);
    expect(html).toMatch(/<input[^>]*name="nombre"[^>]*autoComplete="name"|<input[^>]*autoComplete="name"[^>]*name="nombre"/i);
    expect(html).toMatch(/type="tel"/);
    expect(html).toMatch(/type="email"/);
    expect(html).toMatch(/<input[^>]*inputMode="numeric"[^>]*name="numero_documento"|<input[^>]*name="numero_documento"[^>]*inputMode="numeric"/i);
  });

  it("con errores: resumen arriba que enlaza a cada campo, y cada campo con aria-invalid y aria-describedby", async () => {
    const r = await procesarReserva(
      sinBase,
      new EnviadorFalso(),
      formulario({ nombre: "", numero_documento: "123", telefono: "900000000", correo: "x" }),
      ahora,
    );
    if (r.tipo !== "formulario") throw new Error("se esperaba el formulario");
    const html = pintar(r.estado);
    expect(html).toMatch(/<div[^>]*id="resumen-errores"[^>]*tabindex="-1"|<div[^>]*tabindex="-1"[^>]*id="resumen-errores"/i);
    for (const [campo, mensaje] of [
      ["nombre", "Escriba su nombre completo."],
      ["numero_documento", "El DNI debe tener 8 números."],
      ["correo", "Escriba un correo válido, por ejemplo nombre@ejemplo.com."],
    ]) {
      expect(html).toContain(`<a href="#${campo}">${mensaje}</a>`);
      expect(html).toMatch(new RegExp(`<input[^>]*id="${campo}"[^>]*aria-invalid="true"[^>]*aria-describedby="error-${campo}"`));
    }
  });

  it("LIMITE_DIARIO: se queda en P-03 con el mensaje y los datos", async () => {
    const r = await procesarReserva(baseQueResponde("LIMITE_DIARIO"), new EnviadorFalso(), formulario(completo), ahora);
    expect(r.tipo).toBe("formulario");
    if (r.tipo !== "formulario") return;
    const html = pintar(r.estado);
    expect(html).toContain("Este documento ya tiene 2 citas ese día. No se puede reservar una tercera.");
    expect(html).toMatch(/<input[^>]*name="nombre"[^>]*value="Ana Pérez"/);
  });

  // T-086 (Q-035): como PLAZO_CANCELACION, el mensaje dice a quién llamar.
  // Solo por la web: en recepción (P-10) no tiene sentido.
  describe("T-086 · LIMITE_DIARIO con el teléfono del consultorio", () => {
    const anterior = process.env.TELEFONO_CONSULTORIO;
    afterEach(() => {
      if (anterior === undefined) delete process.env.TELEFONO_CONSULTORIO;
      else process.env.TELEFONO_CONSULTORIO = anterior;
    });
    const general = async (canal: "web" | "recepcion") => {
      const r = await procesarReserva(baseQueResponde("LIMITE_DIARIO"), new EnviadorFalso(), formulario(completo), ahora, canal);
      if (r.tipo !== "formulario") throw new Error("se esperaba el formulario");
      return r.estado.general;
    };

    it("por la web agrega \"Si necesita otra cita ese día, llame al consultorio al <TELEFONO_CONSULTORIO>.\"", async () => {
      process.env.TELEFONO_CONSULTORIO = "900000000";
      expect(await general("web")).toBe(
        "Este documento ya tiene 2 citas ese día. No se puede reservar una tercera. Si necesita otra cita ese día, llame al consultorio al 900000000.",
      );
    });

    it("sin el ajuste del teléfono dice \"llame al consultorio.\" sin número", async () => {
      delete process.env.TELEFONO_CONSULTORIO;
      expect(await general("web")).toBe(
        "Este documento ya tiene 2 citas ese día. No se puede reservar una tercera. Si necesita otra cita ese día, llame al consultorio.",
      );
    });

    it("en recepción el mensaje no cambia", async () => {
      process.env.TELEFONO_CONSULTORIO = "900000000";
      expect(await general("recepcion")).toBe("Este documento ya tiene 2 citas ese día. No se puede reservar una tercera.");
    });
  });
});

describe("P-03 → P-02 (T-041)", () => {
  for (const codigo of ["ESPACIO_TOMADO", "ESPACIO_NO_DISPONIBLE"]) {
    it(`${codigo}: vuelve a P-02 de ese médico y fecha, con el código del mensaje`, async () => {
      const r = await procesarReserva(baseQueResponde(codigo), new EnviadorFalso(), formulario(completo), ahora);
      expect(r).toEqual({
        tipo: "volver",
        url: `/espacios?medico=${MEDICO}&fecha=2026-12-14&error=${codigo}`,
      });
    });
  }

  it("ANTICIPACION_INSUFICIENTE (falta menos de 1 hora) también vuelve a P-02", async () => {
    const r = await procesarReserva(
      sinBase,
      new EnviadorFalso(),
      formulario({ ...completo, fecha: "2026-12-11", hora: "10:30" }),
      ahora,
    );
    expect(r).toEqual({
      tipo: "volver",
      url: `/espacios?medico=${MEDICO}&fecha=2026-12-11&error=ANTICIPACION_INSUFICIENTE`,
    });
  });
});
