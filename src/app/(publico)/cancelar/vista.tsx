// T-043 · P-05 y P-06; T-044 · P-07 (09, US-004). Solo dibuja.
import type { ReactNode } from "react";
import { formatearFecha, formatearHora, medicoConArticulo } from "../../../correos/formato";
import { LlameAlConsultorio } from "../../telefono";
import { CircleCheck } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import type { EstadoCancelar } from "./estado";

export function VistaCancelar({
  estado,
  accion,
  botonBuscar,
  botonCancelar,
}: {
  estado: EstadoCancelar;
  accion?: (formulario: FormData) => void;
  botonBuscar?: ReactNode;
  botonCancelar?: ReactNode;
}) {
  if (estado.paso === "codigo") {
    return (
      <>
        <h1>Cancelar mi cita</h1>
        <form action={accion} method="post" noValidate>
          <input type="hidden" name="paso" value="buscar" />
          <label htmlFor="codigo">Código de cancelación (obligatorio)</label>
          {estado.error && (
            <p id="error-codigo" className="error">
              {estado.error}
            </p>
          )}
          <input
            type="text"
            id="codigo"
            name="codigo"
            defaultValue={estado.codigo}
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            maxLength={20}
            aria-invalid={estado.error ? true : undefined}
            aria-describedby={estado.error ? "error-codigo" : undefined}
          />
          <div className="acciones">
            {botonBuscar ?? (
              <Button type="submit" size="lg">
                Buscar mi cita
              </Button>
            )}
          </div>
        </form>
        <p className="ayuda mt-6">
          ¿Perdió su código? <LlameAlConsultorio mayuscula />.
        </p>
      </>
    );
  }

  const { cita } = estado;
  const fecha = formatearFecha(cita.fecha);
  const hora = formatearHora(cita.hora_inicio);

  if (estado.paso === "cancelada") {
    return (
      <>
        <CircleCheck className="mb-3 size-12 text-exito" aria-hidden="true" />
        <div role="status">
          <h1>Su cita fue cancelada</h1>
          <p>
            Su cita del {fecha} a las {hora} con {medicoConArticulo(cita.medico)} fue cancelada.
            {estado.correoEnviado && " Le enviamos un correo de confirmación."}
          </p>
        </div>
        <div className="acciones">
          <a href="/" className={buttonVariants({ variant: "outline" })}>
            Reservar otra cita
          </a>
        </div>
      </>
    );
  }

  return (
    <>
      <h1>¿Cancelar esta cita?</h1>
      <dl className="datos-cita">
        <dt>Médico</dt>
        <dd>{cita.medico}</dd>
        <dt>Fecha</dt>
        <dd>{fecha}</dd>
        <dt>Hora</dt>
        <dd>{hora}</dd>
        <dt>Paciente</dt>
        <dd>{cita.nombre}</dd>
      </dl>
      {estado.plazoVencido ? (
        <p role="alert" className="aviso error">
          Faltan menos de 2 horas para su cita. Para cancelarla, <LlameAlConsultorio />.
        </p>
      ) : (
        <form action={accion} method="post">
          <input type="hidden" name="paso" value="confirmar" />
          <input type="hidden" name="codigo" value={estado.codigo} />
          <div className="acciones">
            {botonCancelar ?? (
              <Button type="submit" size="lg" variant="destructive">
                Sí, cancelar mi cita
              </Button>
            )}
            <a href="/cancelar" className={buttonVariants({ variant: "outline", size: "lg" })}>
              No, volver
            </a>
          </div>
        </form>
      )}
      {estado.plazoVencido && (
        <div className="acciones">
          <a href="/cancelar" className={buttonVariants({ variant: "outline", size: "lg" })}>
            No, volver
          </a>
        </div>
      )}
    </>
  );
}
