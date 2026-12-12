// T-048 · P-11 · Confirmar cancelación (09, US-008).
import type { CitaParaCancelar } from "../../../citas/servicios";
import { formatearFecha, formatearHora, medicoConArticulo } from "../../../correos/formato";
import { Button, buttonVariants } from "@/components/ui/button";
import { Enfocar } from "../../enfocar";

export function VistaConfirmarCancelacion({
  cita,
  accion,
}: {
  cita: CitaParaCancelar;
  accion?: (formulario: FormData) => void | Promise<void>;
}) {
  return (
    <div className="tarjeta max-w-2xl">
      <h1>Cancelar cita</h1>
      <p id="pregunta" tabIndex={-1}>
        ¿Cancelar la cita de {cita.nombre} con {medicoConArticulo(cita.medico)} el {formatearFecha(cita.fecha)} a las{" "}
        {formatearHora(cita.hora_inicio)}? Se enviará un correo de cancelación al paciente.
      </p>
      <Enfocar id="pregunta" />
      <form action={accion} method="post">
        <input type="hidden" name="cita" value={cita.id} />
        <div className="acciones">
          <Button type="submit" variant="destructive">
            Sí, cancelar cita
          </Button>
          <a href={`/recepcion/agenda?fecha=${cita.fecha}`} className={buttonVariants({ variant: "outline" })}>
            No, volver a la agenda
          </a>
        </div>
      </form>
    </div>
  );
}
