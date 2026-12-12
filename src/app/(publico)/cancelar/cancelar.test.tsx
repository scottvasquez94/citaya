// T-043 · P-05 y P-06 (US-004, RN-014, RN-015). T-044 · P-07 (US-004, US-012).
// Corre contra Supabase local. Datos ficticios. Cita del lunes 14/12 a las 9:00.
import { renderToStaticMarkup } from "react-dom/server";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { clienteBdPruebas } from "../../../bd/cliente-pruebas";
import { consultarEspacios } from "../../../citas/servicios";
import { inicioDeEspacio } from "../../../compartido/hora-lima";
import { EnviadorFalso } from "../../../correos/enviador-falso";
import { EspaciosLibres } from "../espacios/espacios-libres";
import { ProveedorTelefono } from "../../telefono";
import { ESTADO_INICIAL_CANCELAR, procesarCancelacion, type EstadoCancelar } from "./logica";
import { VistaCancelar } from "./vista";

const bd = clienteBdPruebas();
const lunes = (hora: string) => inicioDeEspacio("2026-12-14", hora);
const CODIGO = "C4NC3K4R";
let drA: string;

beforeAll(async () => {
  const m = await bd.from("medicos").insert({ nombre: "Dr. A (prueba T-043)" }).select("id").single();
  if (m.error) throw m.error;
  drA = m.data.id;
  const h = await bd.from("horarios_atencion").insert({ medico_id: drA, dia_semana: 1, hora_inicio: "08:00", hora_fin: "10:00" });
  if (h.error) throw h.error;
});
beforeEach(async () => {
  const { error } = await bd.from("citas").insert({
    medico_id: drA,
    fecha: "2026-12-14",
    hora_inicio: "09:00",
    codigo_cancelacion: CODIGO,
    nombre: "Ana Pérez",
    tipo_documento: "DNI",
    numero_documento: "00000001",
    telefono: "900000000",
    correo: "ana@ejemplo.com",
  });
  if (error) throw error;
});
afterEach(async () => {
  await bd.from("citas").delete().eq("medico_id", drA);
});
afterAll(async () => {
  await bd.from("horarios_atencion").delete().eq("medico_id", drA);
  await bd.from("medicos").delete().eq("id", drA);
});

const enviar = (datos: Record<string, string>, ahora: Date, enviador = new EnviadorFalso()) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(datos)) f.set(k, v);
  return procesarCancelacion(bd, enviador, f, ahora);
};

const pintar = (estado: EstadoCancelar) =>
  renderToStaticMarkup(
    <ProveedorTelefono telefono="900 000 099">
      <VistaCancelar estado={estado} />
    </ProveedorTelefono>,
  );

const DATOS_PRIVADOS = ["00000001", "900000000", "ana@ejemplo.com"];

describe("P-05 (T-043)", () => {
  it('vacío: campo del código, botón "Buscar mi cita" y el teléfono para quien perdió su código', () => {
    const html = pintar(ESTADO_INICIAL_CANCELAR);
    expect(html).toMatch(/<input[^>]*name="codigo"[^>]*>/);
    expect(html).toMatch(/autoComplete="off"/i);
    expect(html).toMatch(/autoCapitalize="characters"/i);
    expect(html).toMatch(/<button[^>]*>Buscar mi cita<\/button>/);
    expect(html).toContain("¿Perdió su código? Llame al consultorio al 900 000 099.");
  });

  it('RN-015 · con un código inexistente se ve "El código no es válido…" sin datos', async () => {
    const estado = await enviar({ paso: "buscar", codigo: "H4RT9WXN" }, lunes("07:00"));
    const html = pintar(estado);
    expect(html).toContain("El código no es válido. Revíselo o llame al consultorio.");
    expect(html).toMatch(/<input[^>]*aria-describedby="error-codigo"/);
    for (const dato of [...DATOS_PRIVADOS, "Ana", "9:00", "Dr. A"]) expect(html).not.toContain(dato);
  });

  it('sin código: "Escriba su código."', async () => {
    expect(pintar(await enviar({ paso: "buscar", codigo: " " }, lunes("07:00")))).toContain("Escriba su código.");
  });

  it("con un código válido (en minúsculas y con guion) lleva a P-06", async () => {
    const estado = await enviar({ paso: "buscar", codigo: "c4nc-3k4r" }, lunes("07:00"));
    expect(estado.paso).toBe("confirmar");
  });
});

describe("P-06 (T-043)", () => {
  it("muestra médico, fecha, hora y nombre, sin documento, teléfono ni correo, y los dos botones", async () => {
    const html = pintar(await enviar({ paso: "buscar", codigo: CODIGO }, lunes("07:00")));
    for (const dato of ["Dr. A (prueba T-043)", "lunes 14/12/2026", "9:00", "Ana Pérez"]) expect(html).toContain(dato);
    for (const dato of DATOS_PRIVADOS) expect(html).not.toContain(dato);
    expect(html).toMatch(/<button[^>]*>Sí, cancelar mi cita<\/button>/);
    expect(html).toMatch(/>No, volver</);
    // El código viaja en el formulario para volver a validarlo al confirmar.
    expect(html).toMatch(new RegExp(`<input type="hidden" name="codigo" value="${CODIGO}"`));
  });

  it("RN-014 · a las 7:30 muestra el mensaje con el teléfono y no tiene el botón para cancelar", async () => {
    const html = pintar(await enviar({ paso: "buscar", codigo: CODIGO }, lunes("07:30")));
    expect(html).toContain(
      "Faltan menos de 2 horas para su cita. Para cancelarla, llame al consultorio al 900 000 099.",
    );
    expect(html).not.toContain("Sí, cancelar mi cita");
  });

  it("RN-014 · si el plazo vence con la página abierta, al confirmar se vuelve a validar", async () => {
    const estado = await enviar({ paso: "confirmar", codigo: CODIGO }, lunes("07:30"));
    expect(estado).toMatchObject({ paso: "confirmar", plazoVencido: true });
    const { data } = await bd.from("citas").select("estado").eq("codigo_cancelacion", CODIGO).single();
    expect(data?.estado).toBe("reservada");
  });

  it("RN-018 · una cita ya cancelada vuelve a P-05 con \"Esta cita ya fue cancelada.\"", async () => {
    await enviar({ paso: "confirmar", codigo: CODIGO }, lunes("07:00"));
    const html = pintar(await enviar({ paso: "buscar", codigo: CODIGO }, lunes("07:00")));
    expect(html).toContain("Esta cita ya fue cancelada.");
  });
});

describe("P-07 (T-044)", () => {
  it("después de confirmar a las 7:00 se ve el mensaje y el espacio vuelve a aparecer en P-02", async () => {
    const estado = await enviar({ paso: "confirmar", codigo: CODIGO }, lunes("07:00"));
    const html = pintar(estado);
    expect(html).toMatch(/<div role="status">/);
    expect(html).toContain(
      "Su cita del lunes 14/12/2026 a las 9:00 con el Dr. A (prueba T-043) fue cancelada. Le enviamos un correo de confirmación.",
    );
    expect(html).toMatch(/<a [^>]*href="\/"[^>]*>Reservar otra cita<\/a>/);

    const datos = await consultarEspacios(bd, drA, "2026-12-14", lunes("07:00"));
    expect(renderToStaticMarkup(<EspaciosLibres datos={datos!} />)).toContain('aria-label="Reservar 9:00');
  });

  it("RN-022 · si el correo no se envió, no dice que se envió", async () => {
    const estado = await enviar({ paso: "confirmar", codigo: CODIGO }, lunes("07:00"), new EnviadorFalso({ fallarEnIntentos: [1] }));
    const html = pintar(estado);
    expect(html).toContain("fue cancelada.");
    expect(html).not.toContain("Le enviamos un correo");
  });
});
