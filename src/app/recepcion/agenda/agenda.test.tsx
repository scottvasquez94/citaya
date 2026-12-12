// T-046 · P-09 · Agenda del día (US-006, RN-017, RN-022). Avisos de una vez.
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { Agenda, CitaAgenda } from "../../../citas/servicios";
import { inicioDeEspacio } from "../../../compartido/hora-lima";
import { codificarAviso, decodificarAviso, textoDeAviso } from "../aviso";
import { VistaAgenda } from "./vista";

const cita = (n: number, extra: Partial<CitaAgenda> = {}): CitaAgenda => ({
  id: `00000000-0000-0000-0000-00000000000${n}`,
  estado: "reservada",
  cancelada_por: null,
  nombre: `Paciente ${n}`,
  tipo_documento: "DNI",
  numero_documento: `0000000${n}`,
  telefono: `90000000${n}`,
  correo: `paciente${n}@ejemplo.com`,
  correo_no_enviado: false,
  ...extra,
});

const res = (reservadas: number, canceladas: number, correosNoEnviados: number) => ({ reservadas, canceladas, correosNoEnviados });

const agenda: Agenda = {
  fecha: "2026-12-14",
  medicos: [
    { id: "a", nombre: "Dr. A", especialidad: null, horarioQuitado: false, resumen: res(3, 0, 1) },
    { id: "b", nombre: "Dra. B", especialidad: null, horarioQuitado: false, resumen: res(2, 1, 1) },
  ],
  filas: [
    { hora: "08:00", celdas: [{ estado: "reservada", reservada: cita(1), canceladas: [] }, { estado: "sin_horario", canceladas: [] }] },
    { hora: "09:00", celdas: [{ estado: "reservada", reservada: cita(2, { correo_no_enviado: true }), canceladas: [] }, { estado: "reservada", reservada: cita(4), canceladas: [] }] },
    {
      hora: "10:00",
      celdas: [
        { estado: "reservada", reservada: cita(3), canceladas: [cita(7, { estado: "cancelada", cancelada_por: "paciente" })] },
        { estado: "libre", canceladas: [cita(6, { estado: "cancelada", cancelada_por: "paciente", correo_no_enviado: true })] },
      ],
    },
    { hora: "11:00", celdas: [{ estado: "libre", canceladas: [] }, { estado: "reservada", reservada: cita(5), canceladas: [] }] },
  ],
};

const pintar = (a: Agenda, hora = "07:00", aviso: Parameters<typeof VistaAgenda>[0]["aviso"] = null) =>
  renderToStaticMarkup(<VistaAgenda agenda={a} hoy="2026-12-14" ahora={inicioDeEspacio("2026-12-14", hora)} aviso={aviso} />);

describe("P-09 (T-046)", () => {
  it("es una tabla con caption y un th scope=col por médico, y th scope=row por hora", () => {
    const html = pintar(agenda);
    expect(html).toMatch(/<table[^>]*>\s*<caption>Agenda del lunes 14\/12\/2026<\/caption>/);
    expect(html.match(/<th scope="col"[^>]*>/g)).toHaveLength(3); // "Hora" + 2 médicos
    expect(html).toMatch(/<th scope="col"[^>]*>Dr\. A<\/th>/);
    expect(html).toMatch(/<th scope="col"[^>]*>Dra\. B<\/th>/);
    expect(html).toMatch(/<th scope="row"[^>]*>8:00<\/th>/);
  });

  it("una reservada muestra nombre, documento, teléfono y correo, y el enlace para cancelar", () => {
    const html = pintar(agenda);
    for (const dato of ["Paciente 1", "DNI 00000001", "900000001", "paciente1@ejemplo.com"]) expect(html).toContain(dato);
    expect(html).toContain(`href="/recepcion/cancelar?cita=${cita(1).id}"`);
  });

  it('RN-022 · una cita con correo no enviado muestra "⚠ Correo no enviado: llamar al paciente"', () => {
    const html = pintar(agenda);
    expect(html.match(/⚠ Correo no enviado: llamar al paciente/g)).toHaveLength(2); // una reservada y una cancelada
  });

  it('RN-017 · la cancelada se ve en gris y dice "Cancelada por: paciente", debajo de la reservada', () => {
    const html = pintar(agenda);
    expect(html).toMatch(/class="cita cancelada"[\s\S]*?Cancelada por: paciente/);
    const celda10 = html.slice(html.indexOf("Paciente 3"), html.indexOf("Paciente 7") + 20);
    expect(celda10.indexOf("Paciente 3")).toBeLessThan(celda10.indexOf("Paciente 7"));
  });

  it('libre: "Libre" y el enlace "Reservar" a P-10; fuera de horario: "Sin horario"', () => {
    const html = pintar(agenda);
    expect(html).toContain("Libre");
    expect(html).toContain('href="/recepcion/reservar?medico=a&amp;fecha=2026-12-14&amp;hora=11%3A00"');
    expect(html).toContain("Sin horario");
  });

  it("RN-016 y RN-021 · a las 10:40, las citas y espacios que ya empezaron no tienen Cancelar ni Reservar", () => {
    const html = pintar(agenda, "10:40");
    expect(html).not.toContain(`cita=${cita(1).id}`); // 8:00
    expect(html).not.toContain(`cita=${cita(3).id}`); // 10:00
    expect(html).not.toContain("hora=10%3A00");
    expect(html).toContain(`cita=${cita(5).id}`); // 11:00 de la Dra. B
    expect(html).toContain("hora=11%3A00");
  });

  it('resumen: "Dr. A: 3 reservadas · Dra. B: 2 reservadas, 1 cancelada" y "2 con correo no enviado"', () => {
    const html = pintar(agenda);
    expect(html).toContain("Dr. A: 3 reservadas · Dra. B: 2 reservadas, 1 cancelada");
    expect(html).toContain("2 con correo no enviado");
  });

  it('navegación: "Día anterior", "Hoy", "Día siguiente" y un campo de fecha', () => {
    const html = pintar(agenda);
    expect(html).toContain('href="/recepcion/agenda?fecha=2026-12-13"');
    expect(html).toContain('href="/recepcion/agenda?fecha=2026-12-15"');
    expect(html).toMatch(/>Hoy</);
    expect(html).toMatch(/<input[^>]*type="date"[^>]*name="fecha"/);
  });

  it('horario quitado: la columna lo dice y las celdas vacías dicen "Horario quitado este día"', () => {
    const quitado: Agenda = {
      fecha: "2026-12-21",
      medicos: [{ id: "a", nombre: "Dr. A", especialidad: null, horarioQuitado: true, resumen: res(0, 1, 0) }],
      filas: [
        { hora: "08:00", celdas: [{ estado: "horario_quitado", canceladas: [] }] },
        { hora: "09:00", celdas: [{ estado: "horario_quitado", canceladas: [cita(1, { estado: "cancelada", cancelada_por: "sistema" })] }] },
      ],
    };
    const html = pintar(quitado);
    expect(html).toContain("Horario quitado este día");
    expect(html).toContain("Cancelada por: sistema");
    expect(html).not.toContain("Reservar");
  });

  it('vacío: "Ningún médico atiende el domingo 13/12/2026."', () => {
    expect(pintar({ fecha: "2026-12-13", medicos: [], filas: [] })).toContain("Ningún médico atiende el domingo 13/12/2026.");
  });

  it("muestra el aviso arriba: éxito en role=status, error en role=alert", () => {
    expect(pintar(agenda, "07:00", { tipo: "cancelada" })).toMatch(/<p role="status"[^>]*>Cita cancelada<\/p>/);
    expect(pintar(agenda, "07:00", { tipo: "error", texto: "La cita ya empezó. No se puede cancelar." })).toMatch(
      /<p role="alert"[^>]*>La cita ya empezó\. No se puede cancelar\.<\/p>/,
    );
  });
});

describe("avisos de una sola vez", () => {
  it("textos de 09", () => {
    expect(textoDeAviso({ tipo: "reservada", codigo: "K7MQ2XPA", correoEnviado: true })).toBe(
      "Cita reservada. Código: K7MQ 2XPA. Díctelo al paciente.",
    );
    expect(textoDeAviso({ tipo: "reservada", codigo: "K7MQ2XPA", correoEnviado: false })).toBe(
      "Cita reservada. Código: K7MQ 2XPA. Díctelo al paciente. No se pudo enviar el correo.",
    );
    expect(textoDeAviso({ tipo: "fecha_quitada", canceladas: 3, sinCorreo: 1 })).toBe(
      "Horario quitado. Se cancelaron 3 citas. No se pudo enviar el correo a 1 paciente; aparece marcado en la agenda.",
    );
    expect(textoDeAviso({ tipo: "fecha_quitada", canceladas: 0, sinCorreo: 0 })).toBe("Horario quitado.");
  });

  it("ida y vuelta por la cookie; una cookie dañada no da aviso", () => {
    const a = { tipo: "reservada", codigo: "K7MQ2XPA", correoEnviado: true } as const;
    expect(decodificarAviso(codificarAviso(a))).toEqual(a);
    expect(decodificarAviso("%7Bbasura")).toBeNull();
    expect(decodificarAviso(codificarAviso({ tipo: "otro" } as never))).toBeNull();
  });
});
