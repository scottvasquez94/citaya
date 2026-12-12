// T-053 · RN-020 · Los registros (la consola del servidor) no tienen datos
// personales del paciente.
import type { SupabaseClient } from "@supabase/supabase-js";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { reservarCita } from "../citas/servicios";
import { inicioDeEspacio } from "./hora-lima";
import { EnviadorFalso } from "../correos/enviador-falso";

const DATOS = ["00000001", "900000000", "ana@ejemplo.com", "Ana Pérez"];
let escrito: string[];

beforeEach(() => {
  escrito = [];
  for (const nivel of ["log", "info", "warn", "error", "debug"] as const) {
    vi.spyOn(console, nivel).mockImplementation((...args: unknown[]) => {
      escrito.push(args.map((a) => (a instanceof Error ? `${a.message} ${JSON.stringify(a)} ${a.stack}` : JSON.stringify(a))).join(" "));
    });
  }
});
afterEach(() => vi.restoreAllMocks());

/** Una base que falla como Postgres cuando una fila no cumple un check: con la fila en `details`. */
const bdQueFalla = {
  rpc: async () => ({
    data: null,
    error: {
      code: "23514",
      message: 'new row for relation "citas" violates check constraint "citas_tipo_documento_valido"',
      details: "Failing row contains (Ana Pérez, DNI, 00000001, 900000000, ana@ejemplo.com).",
      hint: null,
    },
  }),
} as unknown as SupabaseClient;

const solicitud = {
  medicoId: "00000000-0000-0000-0000-000000000001",
  fecha: "2026-12-14",
  hora: "09:00",
  paciente: {
    nombre: "Ana Pérez",
    tipo_documento: "DNI",
    numero_documento: "00000001",
    telefono: "900000000",
    correo: "ana@ejemplo.com",
  },
};

describe("registros sin datos personales (T-053)", () => {
  it("al forzar un error en reservarCita, la consola no tiene el DNI, el teléfono, el correo ni el nombre", async () => {
    const error = await reservarCita(
      bdQueFalla,
      new EnviadorFalso(),
      solicitud as never,
      "web",
      inicioDeEspacio("2026-12-11", "10:00"),
    ).catch((e: unknown) => e);

    expect(error).toBeInstanceOf(Error);
    expect(escrito.length).toBeGreaterThan(0); // el error sí se registra
    expect(escrito.join("\n")).toContain("23514"); // con su código, para poder investigarlo
    for (const dato of DATOS) expect(escrito.join("\n")).not.toContain(dato);
  });

  it("el error que sale del servicio tampoco los tiene (Next.js lo escribe en la consola)", async () => {
    const error = (await reservarCita(
      bdQueFalla,
      new EnviadorFalso(),
      solicitud as never,
      "web",
      inicioDeEspacio("2026-12-11", "10:00"),
    ).catch((e: unknown) => e)) as Error;
    const todo = `${error.message} ${JSON.stringify(error)} ${error.stack} ${JSON.stringify((error as { cause?: unknown }).cause ?? null)}`;
    for (const dato of DATOS) expect(todo).not.toContain(dato);
  });
});
