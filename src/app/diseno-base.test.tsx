// T-037 · Diseño base (09, criterios generales): idioma, "Saltar al
// contenido", encabezado público y páginas 404 y 500.
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";
import PaginaError from "./error";
import LayoutPublico from "./(publico)/layout";
import RootLayout from "./layout";
import NoEncontrada from "./not-found";
import { ProveedorTelefono } from "./telefono";

const TELEFONO = "900 000 099"; // ficticio (principio 5)

afterEach(() => {
  delete process.env.TELEFONO_CONSULTORIO;
});

describe("página 500 (T-037)", () => {
  const conTelefono = (telefono: string | undefined) => {
    const error = Object.assign(new Error('duplicate key value violates unique constraint "citas_pkey" (00000001)'), {
      digest: "abc123",
    });
    return renderToStaticMarkup(
      <ProveedorTelefono telefono={telefono}>
        <PaginaError error={error} reset={() => {}} />
      </ProveedorTelefono>,
    );
  };

  it("muestra el teléfono del ajuste TELEFONO_CONSULTORIO", () => {
    const html = conTelefono(TELEFONO);
    expect(html).toContain("Algo salió mal. Intente de nuevo en unos minutos.");
    expect(html).toContain(`llame al consultorio al ${TELEFONO}`);
  });

  it("no muestra detalles técnicos ni datos del paciente", () => {
    const html = conTelefono(TELEFONO);
    for (const detalle of ["duplicate", "citas_pkey", "00000001", "abc123", "Error"]) {
      expect(html).not.toContain(detalle);
    }
  });

  it("tiene un solo h1", () => {
    expect(conTelefono(TELEFONO).match(/<h1/g)).toHaveLength(1);
  });
});

describe("página 404 (T-037)", () => {
  it('dice "No encontramos esta página." y enlaza al inicio', () => {
    const html = renderToStaticMarkup(<NoEncontrada />);
    expect(html).toContain("No encontramos esta página.");
    expect(html).toMatch(/<a [^>]*href="\/"/);
  });
});

describe("diseño base (T-037)", () => {
  process.env.TELEFONO_CONSULTORIO = TELEFONO;
  const html = () => renderToStaticMarkup(<RootLayout><LayoutPublico><p>contenido de prueba</p></LayoutPublico></RootLayout>);

  it('el idioma es lang="es-PE"', () => {
    expect(html()).toContain('<html lang="es-PE"');
  });

  it('"Saltar al contenido" es el primer enlace y lleva al contenido principal', () => {
    const h = html();
    const primerEnlace = h.match(/<a [^>]*>[^<]*<\/a>/)![0];
    expect(primerEnlace).toContain('href="#contenido"');
    expect(primerEnlace).toContain("Saltar al contenido");
    expect(h).toMatch(/<main [^>]*id="contenido"[^>]*>[\s\S]*contenido de prueba[\s\S]*<\/main>/);
  });

  it('el encabezado público tiene "CitaYa", "Reservar cita" y "Cancelar mi cita"', () => {
    const h = html();
    expect(h).toMatch(/<header[\s\S]*CitaYa[\s\S]*Reservar cita[\s\S]*Cancelar mi cita[\s\S]*<\/header>/);
    expect(h).toMatch(/<a [^>]*href="\/"[^>]*>Reservar cita<\/a>/);
    expect(h).toMatch(/<a [^>]*href="\/cancelar"[^>]*>Cancelar mi cita<\/a>/);
  });
});
