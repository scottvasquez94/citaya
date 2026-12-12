// T-052 · Accesibilidad básica de las 14 pantallas (09, WCAG 2.1 AA).
// Cada pantalla, dentro de su layout, tiene lang="es-PE", un solo <h1>, el
// enlace "Saltar al contenido" (que lleva a #contenido) y un <label> para cada
// campo. La prueba falla si falta uno. Los datos son ficticios.
import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { Agenda } from "../citas/servicios";
import { inicioDeEspacio } from "../compartido/hora-lima";
import LayoutPublico from "./(publico)/layout";
import { ElegirMedico } from "./(publico)/elegir-medico";
import { EspaciosLibres } from "./(publico)/espacios/espacios-libres";
import { ESTADO_INICIAL } from "./(publico)/reservar/estado";
import { VistaReserva } from "./(publico)/reservar/vista";
import { VistaReservada } from "./(publico)/reservada/vista";
import { VistaCancelar } from "./(publico)/cancelar/vista";
import { VistaIngresar } from "./(publico)/ingresar/vista";
import PaginaError from "./error";
import RootLayout from "./layout";
import NoEncontrada from "./not-found";
import { VistaAgenda } from "./recepcion/agenda/vista";
import { VistaConfirmarCancelacion } from "./recepcion/cancelar/vista";
import { MarcoRecepcion } from "./recepcion/marco";
import { VistaMedicos } from "./recepcion/medicos/vista";
import { VistaFicha } from "./recepcion/medicos/[id]/vista";
import { VistaQuitar } from "./recepcion/medicos/[id]/quitar/vista";

const ID = "00000000-0000-0000-0000-0000000000a1";
const medico = { id: ID, nombre: "Dr. A", especialidad: "Medicina general" };
const espacio = { medico: ID, fecha: "2026-12-14", hora: "09:00" };
const ahora = inicioDeEspacio("2026-12-14", "07:00");
const cita = { medico: "Dr. A", fecha: "2026-12-14", hora_inicio: "09:00", nombre: "Ana Pérez" };
const agenda: Agenda = {
  fecha: "2026-12-14",
  medicos: [{ ...medico, horarioQuitado: false, resumen: { reservadas: 1, canceladas: 0, correosNoEnviados: 0 } }],
  filas: [
    {
      hora: "09:00",
      celdas: [
        {
          estado: "reservada",
          canceladas: [],
          reservada: {
            id: ID,
            estado: "reservada",
            cancelada_por: null,
            nombre: "Ana Pérez",
            tipo_documento: "DNI",
            numero_documento: "00000001",
            telefono: "900000000",
            correo: "ana@ejemplo.com",
            correo_no_enviado: false,
          },
        },
      ],
    },
    { hora: "09:30", celdas: [{ estado: "libre", canceladas: [] }] },
  ],
};
const ficha = { medico, horarios: [{ dia_semana: 1, hora_inicio: "08:00", hora_fin: "12:00" }], fechasQuitadas: ["2026-12-21"] };

const publica = (contenido: ReactElement) => (
  <RootLayout>
    <LayoutPublico>{contenido}</LayoutPublico>
  </RootLayout>
);
const recepcion = (contenido: ReactElement) => (
  <RootLayout>
    <MarcoRecepcion correo="recepcion@ejemplo.com">{contenido}</MarcoRecepcion>
  </RootLayout>
);

const PANTALLAS: [string, ReactElement][] = [
  ["P-01", publica(<ElegirMedico medicos={[medico]} hoy="2026-12-11" ultimoDia="2027-01-10" valores={{}} errores={{ medico: "Elija un médico." }} />)],
  ["P-01 vacío", publica(<ElegirMedico medicos={[]} hoy="2026-12-11" ultimoDia="2027-01-10" valores={{}} errores={{}} />)],
  ["P-02", publica(<EspaciosLibres datos={{ medico, fecha: "2026-12-14", hoy: "2026-12-11", ultimoDia: "2027-01-10", estado: "con_libres", espacios: ["08:00", "08:30"] }} error="ESPACIO_TOMADO" />)],
  ["P-03", publica(<VistaReserva resumen="Dr. A · lunes 14/12/2026 · 9:00" espacio={espacio} estado={ESTADO_INICIAL} />)],
  [
    "P-03 con errores",
    publica(
      <VistaReserva
        resumen="Dr. A · lunes 14/12/2026 · 9:00"
        espacio={espacio}
        estado={{ ...ESTADO_INICIAL, errores: [{ campo: "correo", mensaje: "Escriba su correo." }], general: "Este documento ya tiene 2 citas ese día. No se puede reservar una tercera." }}
      />,
    ),
  ],
  ["P-04", publica(<VistaReservada cita={{ medico: "Dr. A", fecha: "2026-12-14", hora_inicio: "09:00", codigo: "K7MQ2XPA", correo: "ana@ejemplo.com", correo_no_enviado: false }} />)],
  ["P-05", publica(<VistaCancelar estado={{ paso: "codigo", codigo: "X", error: "El código no es válido. Revíselo o llame al consultorio." }} />)],
  ["P-06", publica(<VistaCancelar estado={{ paso: "confirmar", codigo: "K7MQ2XPA", cita, plazoVencido: false }} />)],
  ["P-06 plazo vencido", publica(<VistaCancelar estado={{ paso: "confirmar", codigo: "K7MQ2XPA", cita, plazoVencido: true }} />)],
  ["P-07", publica(<VistaCancelar estado={{ paso: "cancelada", cita, correoEnviado: true }} />)],
  ["P-08", publica(<VistaIngresar estado={{ usuario: "recepcion@ejemplo.com", error: true }} siguiente="/recepcion/agenda" />)],
  ["P-09", recepcion(<VistaAgenda agenda={agenda} hoy="2026-12-14" ahora={ahora} aviso={{ tipo: "cancelada" }} />)],
  ["P-09 vacío", recepcion(<VistaAgenda agenda={{ fecha: "2026-12-13", medicos: [], filas: [] }} hoy="2026-12-14" ahora={ahora} aviso={null} />)],
  ["P-10", recepcion(<VistaReserva titulo="Reservar en nombre del paciente" resumen="Dr. A · lunes 14/12/2026 · 9:00" espacio={espacio} estado={ESTADO_INICIAL} volver={{ href: "/recepcion/agenda", texto: "Volver a la agenda" }} />)],
  ["P-11", recepcion(<VistaConfirmarCancelacion cita={{ id: ID, ...cita, estado: "reservada" }} />)],
  ["P-12", recepcion(<VistaMedicos medicos={[{ ...medico, horarios: ficha.horarios }]} estado={{ valores: { nombre: "", especialidad: "" }, error: { campo: "nombre", mensaje: "Escriba el nombre del médico." } }} />)],
  ["P-12 vacío", recepcion(<VistaMedicos medicos={[]} estado={{ valores: { nombre: "", especialidad: "" } }} />)],
  ["P-13", recepcion(<VistaFicha ficha={ficha} hoy="2026-12-11" estado={{ errorHorario: "La hora de fin debe ser posterior a la de inicio." }} aviso={null} />)],
  ["P-14", recepcion(<VistaQuitar previa={{ medico, porCancelar: [{ hora: "09:00", nombre: "Ana Pérez" }], yaEmpezaron: [] }} medicoId={ID} fecha="2026-12-21" />)],
  ["404", <RootLayout><NoEncontrada /></RootLayout>],
  ["500", <RootLayout><PaginaError error={new Error("x")} reset={() => {}} /></RootLayout>],
];

/** Los campos que la persona ve y llena (no los ocultos ni los botones). */
const campos = (html: string) =>
  [...html.matchAll(/<(input|select|textarea)\b([^>]*)>/g)]
    .map((m) => m[2])
    .filter((attrs) => !/type="(hidden|submit|button)"/.test(attrs));

describe("accesibilidad básica de las pantallas (T-052)", () => {
  it("están las 14 pantallas", () => {
    const ids = new Set(PANTALLAS.map(([n]) => n.split(" ")[0]).filter((n) => n.startsWith("P-")));
    expect(ids.size).toBe(14);
  });

  for (const [nombre, elemento] of PANTALLAS) {
    describe(nombre, () => {
      const html = renderToStaticMarkup(elemento);

      it('lang="es-PE"', () => {
        expect(html).toMatch(/^<html lang="es-PE"/);
      });

      it("un solo <h1>", () => {
        expect(html.match(/<h1[\s>]/g) ?? []).toHaveLength(1);
      });

      it('"Saltar al contenido" es el primer enlace y lleva al <main id="contenido">', () => {
        const primero = html.match(/<a [^>]*>[^<]*<\/a>/)![0];
        expect(primero).toMatch(/href="#contenido"[^>]*>Saltar al contenido</);
        expect(html).toMatch(/<main [^>]*id="contenido"/);
      });

      it("cada campo tiene un <label for> visible", () => {
        for (const attrs of campos(html)) {
          const id = /\bid="([^"]+)"/.exec(attrs)?.[1];
          expect(id, `campo sin id: ${attrs}`).toBeDefined();
          expect(html, `campo sin <label for="${id}">`).toMatch(new RegExp(`<label[^>]*for="${id}"[^>]*>[^<]+`));
        }
      });
    });
  }

  it("la prueba falla si a un campo le falta su <label>", () => {
    const html = renderToStaticMarkup(publica(<input type="text" id="sin-etiqueta" name="x" />));
    const sinEtiqueta = campos(html).filter((a) => {
      const id = /\bid="([^"]+)"/.exec(a)?.[1];
      return !new RegExp(`<label[^>]*for="${id}"`).test(html);
    });
    expect(sinEtiqueta).toHaveLength(1);
  });
});
