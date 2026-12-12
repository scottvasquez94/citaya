// T-037 · Diseño base (09, criterios generales). Cada grupo de pantallas pone
// su encabezado y su <main id="contenido">: el público en (publico)/layout.tsx
// y el de la recepcionista en recepcion/layout.tsx.
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { telefonoConsultorio } from "../compartido/ajustes";
import "./estilos.css";
import { ProveedorTelefono } from "./telefono";

export const metadata: Metadata = {
  title: "CitaYa",
  description: "Reserva de citas del consultorio",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es-PE">
      <body>
        <a className="saltar" href="#contenido">
          Saltar al contenido
        </a>
        <ProveedorTelefono telefono={telefonoConsultorio()}>{children}</ProveedorTelefono>
      </body>
    </html>
  );
}
