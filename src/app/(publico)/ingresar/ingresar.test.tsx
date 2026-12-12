// T-036 · P-08 · Iniciar sesión (US-005).
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { VistaIngresar } from "./vista";

describe("P-08 (T-036)", () => {
  it('con LOGIN_INVALIDO: "Usuario o contraseña incorrectos.", el usuario se conserva y la contraseña queda vacía', () => {
    const html = renderToStaticMarkup(
      <VistaIngresar estado={{ usuario: "recepcion@ejemplo.com", error: true }} siguiente="" />,
    );
    expect(html).toContain("Usuario o contraseña incorrectos.");
    expect(html).toMatch(/<input[^>]*name="usuario"[^>]*value="recepcion@ejemplo\.com"/);
    const contrasena = html.match(/<input[^>]*name="contrasena"[^>]*>/)![0];
    expect(contrasena).toContain('type="password"');
    expect(contrasena).not.toContain("value=");
  });

  it("autocomplete username y current-password; sin \"Olvidé mi contraseña\"", () => {
    const html = renderToStaticMarkup(<VistaIngresar estado={{ usuario: "", error: false }} siguiente="" />);
    expect(html).toMatch(/autoComplete="username"/i);
    expect(html).toMatch(/autoComplete="current-password"/i);
    expect(html).toMatch(/<button[^>]*>Iniciar sesión<\/button>/);
    expect(html).not.toMatch(/olvid/i);
  });

  it('si llegó desde una página de la recepcionista: "Inicie sesión para continuar" y la página viaja en el formulario', () => {
    const html = renderToStaticMarkup(
      <VistaIngresar estado={{ usuario: "", error: false }} siguiente="/recepcion/agenda" />,
    );
    expect(html).toContain("Inicie sesión para continuar");
    expect(html).toContain('<input type="hidden" name="siguiente" value="/recepcion/agenda"/>');
  });
});
