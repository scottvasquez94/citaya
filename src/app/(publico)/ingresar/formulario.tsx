"use client";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";
import { accionIngresar } from "./acciones";
import { ESTADO_INICIAL_INGRESAR } from "./estado";
import { VistaIngresar } from "./vista";

function Boton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="lg" className="w-full" disabled={pending}>
      {pending ? "Iniciando sesión…" : "Iniciar sesión"}
    </Button>
  );
}

export function FormularioIngresar({ siguiente }: { siguiente: string }) {
  const [estado, accion] = useActionState(accionIngresar, ESTADO_INICIAL_INGRESAR);
  return <VistaIngresar estado={estado} siguiente={siguiente} accion={accion} boton={<Boton />} />;
}
