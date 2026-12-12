// T-007 · Datos ficticios para la demo (US-006, principio 5).
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { datosDemo } from "./datos-demo";

const RAIZ = join(__dirname, "..", "..");

// Un lunes, un sábado y un domingo de diciembre de 2026.
const DIAS_DE_PRUEBA = ["2026-12-14", "2026-12-19", "2026-12-13"];

function diaSemana(fecha: string): number {
  const d = new Date(`${fecha}T00:00:00Z`).getUTCDay();
  return d === 0 ? 7 : d; // 1 = lunes … 7 = domingo
}

function minutos(hora: string): number {
  const [h, m] = hora.split(":").map(Number);
  return h * 60 + m;
}

describe("script de datos de la demo (T-007)", () => {
  it("US-006 · existe `npm run datos-demo` y su archivo", () => {
    const paquete = JSON.parse(readFileSync(join(RAIZ, "package.json"), "utf8"));
    expect(paquete.scripts["datos-demo"]).toContain("scripts/datos-demo.ts");
    expect(existsSync(join(RAIZ, "scripts", "datos-demo.ts"))).toBe(true);
  });

  it.each(DIAS_DE_PRUEBA)("US-006 · con hoy = %s, todos los correos terminan en @ejemplo.com", (hoy) => {
    const { citas } = datosDemo(hoy);
    expect(citas.length).toBeGreaterThan(0);
    for (const c of citas) expect(c.correo).toMatch(/^[a-z.]+@ejemplo\.com$/);
  });

  it.each(DIAS_DE_PRUEBA)("US-006 · con hoy = %s, todos los documentos empiezan con 0000", (hoy) => {
    for (const c of datosDemo(hoy).citas) expect(c.numero_documento).toMatch(/^0000/);
  });

  it("US-006 · hay 2 médicos", () => {
    expect(datosDemo("2026-12-14").medicos).toHaveLength(2);
  });

  it("US-006 · la agenda de hoy tiene citas de los dos médicos y al menos una cancelada", () => {
    const { citas, medicos } = datosDemo("2026-12-14");
    const deHoy = citas.filter((c) => c.fecha === "2026-12-14");
    for (const m of medicos) expect(deHoy.some((c) => c.medico === m.clave)).toBe(true);
    expect(deHoy.some((c) => c.estado === "cancelada")).toBe(true);
    expect(deHoy.some((c) => c.correo_no_enviado)).toBe(true); // US-012
  });

  it("US-006 · si hoy es domingo, la agenda empieza el lunes", () => {
    const { citas } = datosDemo("2026-12-13");
    expect(citas.some((c) => c.fecha === "2026-12-13")).toBe(false);
    expect(citas.some((c) => c.fecha === "2026-12-14")).toBe(true);
  });

  it.each(DIAS_DE_PRUEBA)("RN-002 y RN-003 · con hoy = %s, los horarios cumplen las reglas", (hoy) => {
    for (const h of datosDemo(hoy).horarios) {
      expect(h.dia_semana).toBeGreaterThanOrEqual(1);
      expect(h.dia_semana).toBeLessThanOrEqual(6);
      expect(minutos(h.hora_inicio)).toBeGreaterThanOrEqual(8 * 60);
      expect(minutos(h.hora_fin)).toBeLessThanOrEqual(18 * 60);
      expect(minutos(h.hora_inicio) % 30).toBe(0);
      expect(minutos(h.hora_fin) % 30).toBe(0);
      expect(minutos(h.hora_fin)).toBeGreaterThan(minutos(h.hora_inicio));
    }
  });

  it.each(DIAS_DE_PRUEBA)("RN-001 y RN-007 · con hoy = %s, cada cita cae en un espacio de un horario de su médico", (hoy) => {
    const { citas, horarios } = datosDemo(hoy);
    for (const c of citas) {
      const inicio = minutos(c.hora_inicio);
      const dentro = horarios.some(
        (h) =>
          h.medico === c.medico &&
          h.dia_semana === diaSemana(c.fecha) &&
          inicio >= minutos(h.hora_inicio) &&
          inicio + 30 <= minutos(h.hora_fin) &&
          (inicio - minutos(h.hora_inicio)) % 30 === 0,
      );
      expect(dentro, `${c.medico} ${c.fecha} ${c.hora_inicio}`).toBe(true);
    }
  });

  it.each(DIAS_DE_PRUEBA)("RN-008 · con hoy = %s, no hay dos citas reservadas en el mismo espacio", (hoy) => {
    const reservadas = datosDemo(hoy).citas.filter((c) => c.estado === "reservada");
    const espacios = reservadas.map((c) => `${c.medico} ${c.fecha} ${c.hora_inicio}`);
    expect(new Set(espacios).size).toBe(espacios.length);
  });

  it.each(DIAS_DE_PRUEBA)("RN-011 · con hoy = %s, nadie tiene más de 2 citas activas el mismo día", (hoy) => {
    const cuenta = new Map<string, number>();
    for (const c of datosDemo(hoy).citas.filter((c) => c.estado === "reservada")) {
      const clave = `${c.tipo_documento} ${c.numero_documento} ${c.fecha}`;
      cuenta.set(clave, (cuenta.get(clave) ?? 0) + 1);
    }
    for (const n of cuenta.values()) expect(n).toBeLessThanOrEqual(2);
  });

  it.each(DIAS_DE_PRUEBA)("RN-013 · con hoy = %s, los códigos son únicos y del formato de D-009", (hoy) => {
    const codigos = datosDemo(hoy).citas.map((c) => c.codigo_cancelacion);
    expect(new Set(codigos).size).toBe(codigos.length);
    for (const codigo of codigos) expect(codigo).toMatch(/^[A-HJKMNP-Z2-9]{8}$/);
  });

  it.each(DIAS_DE_PRUEBA)("RN-006 y RN-017 · con hoy = %s, las citas de una fecha quitada están canceladas por el sistema", (hoy) => {
    const { citas, fechasQuitadas } = datosDemo(hoy);
    expect(fechasQuitadas.length).toBeGreaterThan(0);
    for (const q of fechasQuitadas) {
      const afectadas = citas.filter((c) => c.medico === q.medico && c.fecha === q.fecha);
      expect(afectadas.length).toBeGreaterThan(0);
      for (const c of afectadas) {
        expect(c.estado).toBe("cancelada");
        expect(c.cancelada_por).toBe("sistema");
      }
    }
  });

  it.each(DIAS_DE_PRUEBA)("RN-017 · con hoy = %s, solo las canceladas registran quién canceló", (hoy) => {
    for (const c of datosDemo(hoy).citas) {
      if (c.estado === "cancelada") expect(c.cancelada_por).not.toBeNull();
      else expect(c.cancelada_por).toBeNull();
    }
  });
});
