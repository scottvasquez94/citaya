// T-043 · P-05 y P-06; T-044 · P-07 (09, US-004). Solo dibuja.
import type { ReactNode } from "react";
import { formatearFecha, formatearHora, medicoConArticulo } from "../../../correos/formato";
import { LlameAlConsultorio } from "../../telefono";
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
          <p>{botonBuscar ?? <button type="submit">Buscar mi cita</button>}</p>
        </form>
        <p>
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
        <div role="status">
          <h1>Su cita fue cancelada</h1>
          <p>
            Su cita del {fecha} a las {hora} con {medicoConArticulo(cita.medico)} fue cancelada.
            {estado.correoEnviado && " Le enviamos un correo de confirmación."}
          </p>
        </div>
        <p>
          <a href="/">Reservar otra cita</a>
        </p>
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
        <p role="alert" className="error">
          Faltan menos de 2 horas para su cita. Para cancelarla, <LlameAlConsultorio />.
        </p>
      ) : (
        <form action={accion} method="post">
          <input type="hidden" name="paso" value="confirmar" />
          <input type="hidden" name="codigo" value={estado.codigo} />
          <p>{botonCancelar ?? <button type="submit">Sí, cancelar mi cita</button>}</p>
        </form>
      )}
      <p>
        <a href="/cancelar" className="boton boton-secundario">
          No, volver
        </a>
      </p>
    </>
  );
}
