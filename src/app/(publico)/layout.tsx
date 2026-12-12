// Páginas públicas del paciente (P-01 a P-07): encabezado público y el
// contenido en una tarjeta centrada.
import type { ReactNode } from "react";
import { EncabezadoPublico } from "./encabezado";

export default function LayoutPublico({ children }: { children: ReactNode }) {
  return (
    <>
      <EncabezadoPublico />
      <main id="contenido" tabIndex={-1} className="contenido-publico">
        <div className="tarjeta">{children}</div>
      </main>
    </>
  );
}
