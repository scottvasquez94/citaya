// T-016 (parte de T-027) · Enviador falso y correo de cancelación (RN-018).
import { describe, expect, it } from "vitest";
import { EnviadorFalso } from "./enviador-falso";
import { formatearFecha, formatearHora } from "./formato";
import { correoCancelacion, correoConfirmacion } from "./plantillas";

describe("formato de fechas y horas para el correo", () => {
  it("formatearFecha('2026-12-21') es 'lunes 21/12/2026'", () => {
    expect(formatearFecha("2026-12-21")).toBe("lunes 21/12/2026");
    expect(formatearFecha("2026-12-19")).toBe("sábado 19/12/2026");
  });

  it("formatearHora quita el cero inicial y los segundos: '09:00:00' es '9:00'", () => {
    expect(formatearHora("09:00:00")).toBe("9:00");
    expect(formatearHora("08:30")).toBe("8:30");
    expect(formatearHora("14:00")).toBe("14:00");
  });
});

describe("correoCancelacion", () => {
  it("RN-018 · va al correo del paciente, con el médico, la fecha y la hora", () => {
    const correo = correoCancelacion({
      nombre: "Ana Pérez",
      correo: "ana@ejemplo.com",
      medico: "Dr. A",
      fecha: "2026-12-21",
      hora_inicio: "08:30:00",
    });
    expect(correo.para).toBe("ana@ejemplo.com");
    expect(correo.asunto).toContain("cancelada");
    expect(correo.texto).toContain("Ana Pérez");
    expect(correo.texto).toContain("Dr. A");
    expect(correo.texto).toContain("lunes 21/12/2026");
    expect(correo.texto).toContain("8:30");
  });
});

describe("EnviadorFalso", () => {
  const correo = { para: "ana@ejemplo.com", asunto: "Prueba", texto: "Hola" };

  it("guarda los correos enviados", async () => {
    const enviador = new EnviadorFalso();
    await enviador.enviar(correo);
    expect(enviador.enviados).toEqual([correo]);
  });

  it("falla en los intentos indicados (contando desde 1) y no los guarda", async () => {
    const enviador = new EnviadorFalso({ fallarEnIntentos: [2] });
    await enviador.enviar(correo);
    await expect(enviador.enviar(correo)).rejects.toThrow();
    await enviador.enviar(correo);
    expect(enviador.enviados).toHaveLength(2);
    expect(enviador.intentos).toBe(3);
  });
});

describe("correoConfirmacion (T-027)", () => {
  it("RN-013 · va al correo del paciente, con el médico, la fecha, la hora y el código", () => {
    const correo = correoConfirmacion({
      nombre: "Ana Pérez",
      correo: "ana@ejemplo.com",
      medico: "Dr. A",
      fecha: "2026-12-14",
      hora_inicio: "09:00",
      codigo_cancelacion: "K7MQ2XPA",
    });
    expect(correo.para).toBe("ana@ejemplo.com");
    expect(correo.asunto).toContain("reservada");
    for (const parte of ["Ana Pérez", "Dr. A", "lunes 14/12/2026", "9:00", "K7MQ2XPA"]) {
      expect(correo.texto).toContain(parte);
    }
  });
});

describe("medicoConArticulo", () => {
  it("usa el artículo del título escrito", async () => {
    const { medicoConArticulo } = await import("./formato");
    expect(medicoConArticulo("Dr. A")).toBe("el Dr. A");
    expect(medicoConArticulo("Dra. B", true)).toBe("La Dra. B");
    expect(medicoConArticulo("Ana Torres", true)).toBe("Ana Torres");
  });
});
