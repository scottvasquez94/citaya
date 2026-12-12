"use client";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { accionIngresar } from "./acciones";
import { ESTADO_INICIAL_INGRESAR } from "./estado";
import { VistaIngresar } from "./vista";

function Boton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending}>
      {pending ? "Iniciando sesión…" : "Iniciar sesión"}
    </button>
  );
}

export function FormularioIngresar({ siguiente }: { siguiente: string }) {
  const [estado, accion] = useActionState(accionIngresar, ESTADO_INICIAL_INGRESAR);
  return <VistaIngresar estado={estado} siguiente={siguiente} accion={accion} boton={<Boton />} />;
}
