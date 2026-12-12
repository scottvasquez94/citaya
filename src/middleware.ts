// T-035 · RN-020: toda ruta /recepcion/* sin sesión lleva a /ingresar
// (P-08), antes de mostrar ningún dato. También renueva la sesión.
import { NextResponse, type NextRequest } from "next/server";
import { CABECERA_AVISO, COOKIE_AVISO } from "./app/recepcion/aviso";
import { clienteDeSesion, usuarioDeLaSesion } from "./cuentas/sesion";

export async function middleware(pedido: NextRequest) {
  // El aviso de una sola vez pasa a la página en una cabecera y se borra.
  const aviso = pedido.cookies.get(COOKIE_AVISO)?.value;
  if (aviso) {
    pedido.headers.set(CABECERA_AVISO, aviso);
    pedido.cookies.delete(COOKIE_AVISO);
  }
  const siguiente = () => {
    const r = NextResponse.next({ request: pedido });
    if (aviso) r.cookies.set(COOKIE_AVISO, "", { path: "/recepcion", maxAge: 0 });
    return r;
  };
  let respuesta = siguiente();
  const cliente = clienteDeSesion({
    getAll: () => pedido.cookies.getAll(),
    setAll: (cookies) => {
      for (const { name, value } of cookies) pedido.cookies.set(name, value);
      respuesta = siguiente();
      for (const { name, value, options } of cookies) respuesta.cookies.set(name, value, options);
    },
  });

  if (await usuarioDeLaSesion(cliente)) return respuesta;

  const destino = new URL("/ingresar", pedido.url);
  destino.searchParams.set("siguiente", pedido.nextUrl.pathname + pedido.nextUrl.search);
  return NextResponse.redirect(destino);
}

export const config = { matcher: ["/recepcion", "/recepcion/:path*"] };
