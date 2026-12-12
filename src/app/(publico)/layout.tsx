// Páginas públicas del paciente (P-01 a P-07): encabezado público y contenido.
import type { ReactNode } from "react";
import { EncabezadoPublico } from "./encabezado";

export default function LayoutPublico({ children }: { children: ReactNode }) {
  return (
    <>
      <EncabezadoPublico />
      <main id="contenido" tabIndex={-1}>
        {children}
      </main>
    </>
  );
}
