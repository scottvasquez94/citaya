// Encabezado y contenido de las pantallas de la recepcionista (09,
// navegación). Solo dibuja: el layout pone el correo de la sesión.
import Link from "next/link";
import type { ReactNode } from "react";

export function MarcoRecepcion({
  correo,
  cerrarSesion,
  children,
}: {
  correo: string;
  cerrarSesion?: () => void | Promise<void>;
  children: ReactNode;
}) {
  return (
    <>
      <header className="encabezado encabezado-recepcion">
        <Link href="/recepcion/agenda" className="marca">
          CitaYa
        </Link>
        <nav aria-label="Principal">
          <Link href="/recepcion/agenda">Agenda</Link>
          <Link href="/recepcion/medicos">Médicos</Link>
        </nav>
        <span className="usuario">{correo}</span>
        <form action={cerrarSesion}>
          <button type="submit" className="boton-secundario">
            Cerrar sesión
          </button>
        </form>
      </header>
      <main id="contenido" tabIndex={-1} className="recepcion">
        {children}
      </main>
    </>
  );
}
