// T-038 · P-01 · Elegir médico y fecha (09, US-001).
// El formulario se envía por GET a la misma página ("/"): funciona sin
// JavaScript. Si la elección es válida, la página lleva a P-02.
import { dentroDelPlazo } from "../../citas/reglas";
import { esFechaValida } from "../../compartido/hora-lima";
import { formatearFecha } from "../../correos/formato";
import type { Medico } from "../../medicos/servicios";
import { Button } from "@/components/ui/button";
import { LlameAlConsultorio } from "../telefono";

export type Eleccion = { medico?: string; fecha?: string };
type Errores = { medico?: string; fecha?: string };

const MENSAJE_FUERA_DE_PLAZO = "Ese horario ya no está disponible. Elija otro."; // ESPACIO_NO_DISPONIBLE (09)

/** Revisa la elección del paciente. El médico debe estar en la lista (con horario). */
export function validarEleccion(
  eleccion: Eleccion,
  medicos: Pick<Medico, "id">[],
  ahora: Date,
): { ok: true; valor: { medico: string; fecha: string } } | { ok: false; errores: Errores } {
  const errores: Errores = {};
  const medico = eleccion.medico?.trim() ?? "";
  const fecha = eleccion.fecha?.trim() ?? "";

  if (!medicos.some((m) => m.id === medico)) errores.medico = "Elija un médico.";
  if (!fecha || !esFechaValida(fecha)) errores.fecha = "Elija una fecha.";
  else if (!dentroDelPlazo(fecha, ahora)) errores.fecha = MENSAJE_FUERA_DE_PLAZO;

  if (errores.medico || errores.fecha) return { ok: false, errores };
  return { ok: true, valor: { medico, fecha } };
}

export function ElegirMedico({
  medicos,
  hoy,
  ultimoDia,
  valores,
  errores,
}: {
  medicos: Medico[];
  hoy: string;
  ultimoDia: string;
  valores: Eleccion;
  errores: Errores;
}) {
  if (medicos.length === 0) {
    return (
      <>
        <h1>Reservar cita</h1>
        <p>
          Todavía no hay horarios para reservar. <LlameAlConsultorio mayuscula />.
        </p>
      </>
    );
  }

  return (
    <>
      <h1>Reservar cita</h1>
      <p className="ayuda">Elija el médico y el día. Después verá las horas libres.</p>
      <form method="get" action="/" noValidate>
        <fieldset aria-describedby={errores.medico ? "error-medico" : undefined}>
          <legend>Médico (obligatorio)</legend>
          {errores.medico && (
            <p id="error-medico" className="error">
              {errores.medico}
            </p>
          )}
          {medicos.map((m) => (
            <div key={m.id} className="opcion">
              <input
                type="radio"
                id={`medico-${m.id}`}
                name="medico"
                value={m.id}
                defaultChecked={valores.medico === m.id}
                aria-invalid={errores.medico ? true : undefined}
              />
              <label htmlFor={`medico-${m.id}`}>
                {m.nombre}
                {m.especialidad && <span className="ayuda block"> {m.especialidad}</span>}
              </label>
            </div>
          ))}
        </fieldset>

        <label htmlFor="fecha">Fecha (obligatorio)</label>
        <p id="rango-fecha" className="ayuda">
          Puede reservar hasta el {formatearFecha(ultimoDia)}
        </p>
        {errores.fecha && (
          <p id="error-fecha" className="error">
            {errores.fecha}
          </p>
        )}
        <input
          type="date"
          id="fecha"
          name="fecha"
          min={hoy}
          max={ultimoDia}
          defaultValue={valores.fecha ?? hoy}
          aria-invalid={errores.fecha ? true : undefined}
          aria-describedby={errores.fecha ? "error-fecha rango-fecha" : "rango-fecha"}
        />

        <div className="acciones">
          <Button type="submit" size="lg">
            Ver horarios libres
          </Button>
        </div>
      </form>
    </>
  );
}
