"use client";
// El teléfono del consultorio (D-013) para los componentes del navegador,
// como la página de error (error.tsx), que no pueden leer el entorno del
// servidor. El layout lo lee en el servidor y lo pasa aquí.
import { createContext, useContext, type ReactNode } from "react";

const Telefono = createContext<string | undefined>(undefined);

export function ProveedorTelefono({ telefono, children }: { telefono: string | undefined; children: ReactNode }) {
  return <Telefono.Provider value={telefono}>{children}</Telefono.Provider>;
}

export function useTelefono(): string | undefined {
  return useContext(Telefono);
}

/**
 * "llame al consultorio al 900 000 099", o sin número si falta el ajuste.
 * Con `mayuscula`, para el inicio de una oración: "Llame al consultorio…".
 */
export function LlameAlConsultorio({ mayuscula = false }: { mayuscula?: boolean }) {
  const telefono = useTelefono();
  return <>{`${mayuscula ? "Llame" : "llame"} al consultorio${telefono ? ` al ${telefono}` : ""}`}</>;
}
