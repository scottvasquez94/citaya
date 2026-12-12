// T-035 · middleware: /recepcion/* sin sesión → /ingresar (RN-020).
// T-036 · iniciar y cerrar sesión (US-005). Supabase local; datos ficticios.
import { randomBytes } from "node:crypto";
import { NextRequest } from "next/server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { clienteBdPruebas, usarEntornoLocal } from "../bd/cliente-pruebas";
import { middleware } from "../middleware";
import { crearRecepcionista } from "./recepcionista";
import { cerrarSesion, clienteDeSesion, iniciarSesion, siguienteSeguro, type FrascoCookies } from "./sesion";

usarEntornoLocal();
const bd = clienteBdPruebas();
const correo = `recepcion-${randomBytes(4).toString("hex")}@ejemplo.com`;
const contrasena = randomBytes(12).toString("base64url");
let usuarioId: string;

/** Un frasco de cookies en memoria, como el de un navegador. */
function frasco(): FrascoCookies & { cabecera(): string } {
  const cookies = new Map<string, string>();
  return {
    getAll: () => [...cookies].map(([name, value]) => ({ name, value })),
    setAll: (lista) => {
      for (const { name, value } of lista) value ? cookies.set(name, value) : cookies.delete(name);
    },
    cabecera: () => [...cookies].map(([n, v]) => `${n}=${v}`).join("; "),
  };
}

beforeAll(async () => {
  const r = await crearRecepcionista(bd, correo, contrasena);
  if (!r.ok) throw new Error("no se creó la cuenta de prueba");
  usuarioId = r.valor.id;
});
afterAll(async () => {
  await bd.auth.admin.deleteUser(usuarioId);
});

describe("middleware (T-035)", () => {
  it("GET /recepcion/agenda sin sesión redirige a /ingresar y el cuerpo no tiene datos", async () => {
    const r = await middleware(new NextRequest("http://localhost:3000/recepcion/agenda"));
    expect([303, 307]).toContain(r.status);
    expect(r.headers.get("location")).toBe("http://localhost:3000/ingresar?siguiente=%2Frecepcion%2Fagenda");
    expect(await r.text()).toBe("");
  });

  it("conserva la dirección completa en ?siguiente", async () => {
    const r = await middleware(new NextRequest("http://localhost:3000/recepcion/agenda?fecha=2026-12-14"));
    expect(r.headers.get("location")).toBe(
      `http://localhost:3000/ingresar?siguiente=${encodeURIComponent("/recepcion/agenda?fecha=2026-12-14")}`,
    );
  });

  it("con sesión, deja pasar", async () => {
    const f = frasco();
    expect(await iniciarSesion(clienteDeSesion(f), correo, contrasena, "")).toMatchObject({ ok: true });
    const r = await middleware(
      new NextRequest("http://localhost:3000/recepcion/agenda", { headers: { cookie: f.cabecera() } }),
    );
    expect(r.headers.get("location")).toBeNull();
    expect(r.headers.get("x-middleware-next")).toBe("1");
  });
});

describe("iniciarSesion (T-036)", () => {
  it('con una contraseña incorrecta devuelve LOGIN_INVALIDO y no crea sesión', async () => {
    const f = frasco();
    expect(await iniciarSesion(clienteDeSesion(f), correo, "otra-clave-123", "")).toEqual({
      ok: false,
      error: "LOGIN_INVALIDO",
    });
    expect(f.getAll()).toEqual([]);
  });

  it("con un usuario que no existe, el mismo error (no dice cuál de los dos falló)", async () => {
    expect(await iniciarSesion(clienteDeSesion(frasco()), "nadie@ejemplo.com", contrasena, "")).toEqual({
      ok: false,
      error: "LOGIN_INVALIDO",
    });
  });

  it("con campos vacíos, LOGIN_INVALIDO sin ir a la base", async () => {
    expect(await iniciarSesion(clienteDeSesion(frasco()), "", "", "")).toEqual({ ok: false, error: "LOGIN_INVALIDO" });
  });

  it("con la correcta, lleva a /recepcion/agenda o a la página que intentaba abrir", async () => {
    expect(await iniciarSesion(clienteDeSesion(frasco()), correo, contrasena, "")).toEqual({
      ok: true,
      url: "/recepcion/agenda",
    });
    expect(await iniciarSesion(clienteDeSesion(frasco()), ` ${correo} `, contrasena, "/recepcion/medicos?x=1")).toEqual({
      ok: true,
      url: "/recepcion/medicos?x=1",
    });
  });

  it("cerrar sesión borra la sesión: el middleware vuelve a pedir iniciar sesión", async () => {
    const f = frasco();
    await iniciarSesion(clienteDeSesion(f), correo, contrasena, "");
    await cerrarSesion(clienteDeSesion(f));
    const r = await middleware(
      new NextRequest("http://localhost:3000/recepcion/agenda", { headers: { cookie: f.cabecera() } }),
    );
    expect(r.headers.get("location")).toContain("/ingresar");
  });
});

describe("siguienteSeguro", () => {
  it("solo acepta direcciones de /recepcion del mismo sitio", () => {
    expect(siguienteSeguro("/recepcion/medicos")).toBe("/recepcion/medicos");
    expect(siguienteSeguro("https://otro.ejemplo.com/recepcion")).toBe("/recepcion/agenda");
    expect(siguienteSeguro("//otro.ejemplo.com/recepcion")).toBe("/recepcion/agenda");
    expect(siguienteSeguro("/recepcionx")).toBe("/recepcion/agenda");
    expect(siguienteSeguro("/")).toBe("/recepcion/agenda");
    expect(siguienteSeguro(undefined)).toBe("/recepcion/agenda");
  });
});
