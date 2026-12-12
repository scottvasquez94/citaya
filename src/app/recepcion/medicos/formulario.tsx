"use client";
import { useActionState, useEffect } from "react";
import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";
import type { MedicoConHorarios } from "../../../medicos/servicios";
import { accionRegistrarMedico } from "./acciones";
import { ESTADO_INICIAL_MEDICO } from "./estado";
import { VistaMedicos } from "./vista";

function Boton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending}>
      {pending ? "Registrando…" : "Registrar médico"}
    </Button>
  );
}

export function PantallaMedicos({ medicos }: { medicos: MedicoConHorarios[] }) {
  const [estado, accion] = useActionState(accionRegistrarMedico, ESTADO_INICIAL_MEDICO);
  useEffect(() => {
    if (estado.error) document.getElementById(estado.error.campo)?.focus();
  }, [estado]);
  return <VistaMedicos medicos={medicos} estado={estado} accion={accion} boton={<Boton />} />;
}
