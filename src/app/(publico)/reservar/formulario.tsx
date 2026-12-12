"use client";
// T-040 · El formulario de P-03 en el navegador: guarda el estado que
// devuelve la Server Action, lleva el foco al resumen de errores y desactiva
// el botón mientras se envía. Sin JavaScript, el formulario funciona igual.
import { useActionState, useEffect, useState } from "react";
import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";
import { ESTADO_INICIAL, type EstadoReserva } from "./estado";
import { VistaReserva } from "./vista";

function BotonReservar() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="lg" disabled={pending}>
      {pending ? "Reservando…" : "Reservar cita"}
    </Button>
  );
}

/** P-03 (web) y P-10 (recepción): cada página le pasa su Server Action. */
export function FormularioReserva({
  accionServidor,
  ...props
}: {
  accionServidor: (anterior: EstadoReserva, formulario: FormData) => Promise<EstadoReserva>;
  resumen: string;
  espacio: { medico: string; fecha: string; hora: string };
  titulo?: string;
  volver?: { href: string; texto: string };
}) {
  const [estado, accion] = useActionState(accionServidor, ESTADO_INICIAL);
  const [tipo, setTipo] = useState(estado.valores.tipo_documento);

  useEffect(() => {
    setTipo(estado.valores.tipo_documento);
    if (estado.errores.length > 0 || estado.general) document.getElementById("resumen-errores")?.focus();
  }, [estado]);

  return (
    <VistaReserva
      {...props}
      estado={{
        ...estado,
        valores: { ...estado.valores, tipo_documento: tipo },
      }}
      accion={accion}
      alCambiarTipo={setTipo}
      boton={<BotonReservar />}
    />
  );
}
