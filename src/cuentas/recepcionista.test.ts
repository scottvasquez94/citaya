// T-034 · US-005 · D-012: la cuenta de la recepcionista solo se crea con el
// script (API de administración). El registro público está desactivado.
import { randomBytes } from "node:crypto";
import { afterEach, describe, expect, it } from "vitest";
import { clienteAnonimoNuevo, clienteBdPruebas } from "../bd/cliente-pruebas";
import { crearRecepcionista } from "./recepcionista";

const bd = clienteBdPruebas();
const creados: string[] = [];

// Datos ficticios: correo @ejemplo.com y una contraseña al azar de la prueba.
const correoDePrueba = () => `recepcion-${randomBytes(4).toString("hex")}@ejemplo.com`;
const contrasenaDePrueba = () => randomBytes(12).toString("base64url");

afterEach(async () => {
  for (const id of creados.splice(0)) await bd.auth.admin.deleteUser(id);
});

describe("cuenta de la recepcionista (T-034)", () => {
  it("D-012 · con la llave pública, signUp de un usuario nuevo falla", async () => {
    const { data, error } = await clienteAnonimoNuevo().auth.signUp({
      email: correoDePrueba(),
      password: contrasenaDePrueba(),
    });
    if (data.user) creados.push(data.user.id);
    expect(error).not.toBeNull();
    expect(data.user).toBeNull();
  });

  it("US-005 · después de crearla con el script, la recepcionista inicia sesión", async () => {
    const correo = correoDePrueba();
    const contrasena = contrasenaDePrueba();
    const r = await crearRecepcionista(bd, correo, contrasena);
    expect(r.ok).toBe(true);
    if (r.ok) creados.push(r.valor.id);

    const { data, error } = await clienteAnonimoNuevo().auth.signInWithPassword({ email: correo, password: contrasena });
    expect(error).toBeNull();
    expect(data.user?.email).toBe(correo);
  });

  it("con una contraseña incorrecta no inicia sesión", async () => {
    const correo = correoDePrueba();
    const r = await crearRecepcionista(bd, correo, contrasenaDePrueba());
    if (r.ok) creados.push(r.valor.id);
    const { error } = await clienteAnonimoNuevo().auth.signInWithPassword({ email: correo, password: "otra-clave-123" });
    expect(error).not.toBeNull();
  });

  it("un correo que ya tiene cuenta no se crea dos veces", async () => {
    const correo = correoDePrueba();
    const primera = await crearRecepcionista(bd, correo, contrasenaDePrueba());
    if (primera.ok) creados.push(primera.valor.id);
    const segunda = await crearRecepcionista(bd, correo, contrasenaDePrueba());
    expect(segunda).toEqual({ ok: false, error: "CORREO_YA_REGISTRADO" });
  });
});
