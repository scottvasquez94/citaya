"use client";
// El flujo "Cancelar mi cita" en el navegador. Sin JavaScript funciona igual.
import { useActionState, useEffect } from "react";
import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";
import { accionCancelar } from "./acciones";
import { ESTADO_INICIAL_CANCELAR } from "./estado";
import { VistaCancelar } from "./vista";

function Boton({ texto, enviando, peligro = false }: { texto: string; enviando: string; peligro?: boolean }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="lg" variant={peligro ? "destructive" : "default"} disabled={pending}>
      {pending ? enviando : texto}
    </Button>
  );
}

export function FlujoCancelar() {
  const [estado, accion] = useActionState(accionCancelar, ESTADO_INICIAL_CANCELAR);
  useEffect(() => {
    if (estado.paso === "codigo" && estado.error) document.getElementById("codigo")?.focus();
  }, [estado]);
  return (
    <VistaCancelar
      estado={estado}
      accion={accion}
      botonBuscar={<Boton texto="Buscar mi cita" enviando="Buscando…" />}
      botonCancelar={<Boton texto="Sí, cancelar mi cita" enviando="Cancelando…" peligro />}
    />
  );
}
