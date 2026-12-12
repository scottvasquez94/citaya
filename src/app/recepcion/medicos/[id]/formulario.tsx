"use client";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";
import type { FichaDeMedico } from "../../../../medicos/servicios";
import type { Aviso } from "../../aviso";
import { accionAgregarHorario, accionElegirFecha } from "./acciones";
import { ESTADO_INICIAL_FICHA } from "./estado";
import { VistaFicha } from "./vista";

function Boton({ texto, enviando }: { texto: string; enviando: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending}>
      {pending ? enviando : texto}
    </Button>
  );
}

export function PantallaFicha(props: { ficha: FichaDeMedico; hoy: string; aviso: Aviso | null }) {
  const [horario, accionHorario] = useActionState(accionAgregarHorario, ESTADO_INICIAL_FICHA);
  const [fecha, accionFecha] = useActionState(accionElegirFecha, ESTADO_INICIAL_FICHA);
  return (
    <VistaFicha
      {...props}
      estado={{ ...horario, errorFecha: fecha.errorFecha }}
      accionHorario={accionHorario}
      accionFecha={accionFecha}
      botonHorario={<Boton texto="Agregar horario" enviando="Agregando…" />}
      botonFecha={<Boton texto="Continuar" enviando="Revisando…" />}
    />
  );
}
