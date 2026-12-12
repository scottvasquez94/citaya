// T-042 · P-04 · Cita reservada (09, US-002, US-012).
import { formatearFecha, formatearHora } from "../../../correos/formato";
import { formatearCodigo } from "../../../citas/codigo-formato";
import { CircleCheck } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import type { CitaDeLaSesion } from "./sesion";

export function VistaReservada({ cita }: { cita: CitaDeLaSesion }) {
  const visible = formatearCodigo(cita.codigo);
  return (
    <>
      <CircleCheck className="mb-3 size-12 text-exito" aria-hidden="true" />
      <div role="status">
        <h1>Su cita está reservada</h1>
      </div>
      <dl className="datos-cita">
        <dt>Médico</dt>
        <dd>{cita.medico}</dd>
        <dt>Fecha</dt>
        <dd>{formatearFecha(cita.fecha)}</dd>
        <dt>Hora</dt>
        <dd>{formatearHora(cita.hora_inicio)}</dd>
        <dt>Código de cancelación</dt>
        <dd className="codigo">
          <span aria-hidden="true">{visible}</span>
          <span className="solo-lector">{cita.codigo.split("").join(", ")}</span>
        </dd>
      </dl>
      <p>
        Guarde este código. Lo necesita para cancelar la cita por la web.{" "}
        {cita.correo_no_enviado
          ? "No pudimos enviarle el correo de confirmación. Anote su código; el consultorio se comunicará con usted."
          : `También se lo enviamos a ${cita.correo}.`}
      </p>
      <div className="acciones">
        <a href="/" className={buttonVariants({ variant: "outline" })}>
          Reservar otra cita
        </a>
      </div>
    </>
  );
}
