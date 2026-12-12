// T-005 · RLS sin acceso anónimo (D-011, RN-020).
// Con la llave pública, que llega al navegador, no se lee ni se escribe nada:
// toda consulta pasa por el servidor. Datos ficticios (principio 5).
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { clienteAnonimoPruebas, clienteBdPruebas } from "./cliente-pruebas";

const bd = clienteBdPruebas();
const anonimo = clienteAnonimoPruebas();
let drA: string;

const TABLAS = ["medicos", "horarios_atencion", "fechas_quitadas", "citas"] as const;

beforeAll(async () => {
  const medico = await bd
    .from("medicos")
    .insert({ nombre: "Dr. A (prueba T-005)" })
    .select("id")
    .single();
  if (medico.error) throw medico.error;
  drA = medico.data.id;

  const resultados = await Promise.all([
    bd.from("horarios_atencion").insert({
      medico_id: drA,
      dia_semana: 1,
      hora_inicio: "08:00",
      hora_fin: "12:00",
    }),
    bd.from("fechas_quitadas").insert({ medico_id: drA, fecha: "2026-12-21" }),
    bd.from("citas").insert({
      medico_id: drA,
      fecha: "2026-12-14",
      hora_inicio: "09:00",
      codigo_cancelacion: "R7LS5TQX",
      nombre: "Ana Pérez",
      tipo_documento: "DNI",
      numero_documento: "00000001",
      telefono: "900000000",
      correo: "ana@ejemplo.com",
    }),
  ]);
  for (const { error } of resultados) if (error) throw error;
});

afterAll(async () => {
  if (!drA) return;
  await bd.from("citas").delete().eq("medico_id", drA);
  await bd.from("fechas_quitadas").delete().eq("medico_id", drA);
  await bd.from("horarios_atencion").delete().eq("medico_id", drA);
  await bd.from("medicos").delete().eq("id", drA);
});

describe("RLS sin acceso anónimo (T-005)", () => {
  it("RN-020 · con la llave pública, select de citas no devuelve ninguna fila aunque haya citas", async () => {
    const conServidor = await bd.from("citas").select("id").eq("medico_id", drA);
    expect(conServidor.data).toHaveLength(1);

    const { data, error } = await anonimo.from("citas").select("*");
    // Con RLS y sin políticas, Postgres devuelve una lista vacía; si además se
    // quitan los permisos, devuelve un error. Las dos formas no filtran datos.
    expect(data ?? []).toHaveLength(0);
    if (error) expect(error.code).toBe("42501");
  });

  it("RN-020 · con la llave pública, un insert en citas falla", async () => {
    const { error } = await anonimo.from("citas").insert({
      medico_id: drA,
      fecha: "2026-12-14",
      hora_inicio: "10:00",
      codigo_cancelacion: "R7LS5TQY",
      nombre: "Luis Ramos",
      tipo_documento: "DNI",
      numero_documento: "00000002",
      telefono: "900000000",
      correo: "luis@ejemplo.com",
    });
    expect(error?.code).toBe("42501");
    const { data } = await bd.from("citas").select("id").eq("codigo_cancelacion", "R7LS5TQY");
    expect(data).toHaveLength(0);
  });

  it.each(TABLAS)("RN-020 · con la llave pública, %s no devuelve filas", async (tabla) => {
    const { data } = await anonimo.from(tabla).select("*");
    expect(data ?? []).toHaveLength(0);
  });

  it.each(TABLAS)("RN-020 · con la llave pública, no se puede modificar ni borrar en %s", async (tabla) => {
    await anonimo.from(tabla).delete().neq("id", "00000000-0000-0000-0000-000000000000");
    await anonimo.from(tabla).update({ id: "00000000-0000-0000-0000-000000000000" }).neq("id", "00000000-0000-0000-0000-000000000000");
    const columna = tabla === "medicos" ? "id" : "medico_id";
    const { data } = await bd.from(tabla).select("id").eq(columna, drA);
    expect(data).toHaveLength(1);
  });
});
