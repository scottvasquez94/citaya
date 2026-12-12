// T-040 · P-03 · Datos para reservar (09, US-002). Solo dibuja: el estado
// viene de la Server Action. Sin campos de salud (RN-019).
import type { ReactNode } from "react";
import type { CampoPaciente } from "../../../citas/reglas";
import { TriangleAlert } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import type { EstadoReserva } from "./estado";

/** T-055 (versión demo de Q-002). */
export const AVISO_DEMO = "Esta es una demostración. No ingrese datos reales.";

type Espacio = { medico: string; fecha: string; hora: string };

export function VistaReserva({
  resumen,
  espacio,
  estado,
  accion,
  alCambiarTipo,
  boton,
  titulo = "Datos para reservar",
  volver,
}: {
  titulo?: string;
  volver?: { href: string; texto: string }; // P-10: "Volver a la agenda", sin enviar el formulario
  resumen: string;
  espacio: Espacio;
  estado: EstadoReserva;
  accion?: (formulario: FormData) => void;
  alCambiarTipo?: (tipo: string) => void;
  boton?: ReactNode; // el formulario del navegador pone uno que dice "Reservando…"
}) {
  const { valores, errores, general } = estado;
  const errorDe = (campo: CampoPaciente) => errores.find((e) => e.campo === campo)?.mensaje;
  const hayErrores = errores.length > 0 || Boolean(general);

  /** Atributos de un campo, con su error si lo tiene. */
  const campo = (nombre: CampoPaciente) => ({
    id: nombre,
    name: nombre,
    defaultValue: valores[nombre],
    "aria-invalid": errorDe(nombre) ? true : undefined,
    "aria-describedby": errorDe(nombre) ? `error-${nombre}` : undefined,
  });
  const mensaje = (nombre: CampoPaciente) =>
    errorDe(nombre) && (
      <p id={`error-${nombre}`} className="error">
        {errorDe(nombre)}
      </p>
    );

  return (
    <>
      <h1>{titulo}</h1>
      <p className="resumen-cita">{resumen}</p>

      {hayErrores && (
        <div id="resumen-errores" tabIndex={-1} role="alert" className="resumen-errores">
          {general && <p>{general}</p>}
          {errores.length > 0 && (
            <>
              <h2>Revise estos datos:</h2>
              <ul>
                {errores.map((e) => (
                  <li key={e.campo}>
                    <a href={`#${e.campo}`}>{e.mensaje}</a>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}

      <p className="ayuda">
        Escriba los datos de la persona que recibirá la atención. Si la cita es para un menor, use su documento.
      </p>

      <form action={accion} method="post" noValidate>
        <input type="hidden" name="medico" value={espacio.medico} />
        <input type="hidden" name="fecha" value={espacio.fecha} />
        <input type="hidden" name="hora" value={espacio.hora} />

        <label htmlFor="nombre">Nombre completo (obligatorio)</label>
        {mensaje("nombre")}
        <input type="text" autoComplete="name" maxLength={200} {...campo("nombre")} />

        <fieldset aria-describedby={errorDe("tipo_documento") ? "error-tipo_documento" : undefined}>
          <legend>Tipo de documento (obligatorio)</legend>
          {mensaje("tipo_documento")}
          {[
            ["DNI", "DNI"],
            ["CE", "Carné de extranjería"],
          ].map(([valor, etiqueta]) => (
            <div key={valor} className="opcion">
              <input
                type="radio"
                id={`tipo-${valor}`}
                name="tipo_documento"
                value={valor}
                defaultChecked={valores.tipo_documento === valor}
                onChange={alCambiarTipo ? () => alCambiarTipo(valor) : undefined}
              />
              <label htmlFor={`tipo-${valor}`}>{etiqueta}</label>
            </div>
          ))}
        </fieldset>

        <label htmlFor="numero_documento">Número de documento (obligatorio)</label>
        {mensaje("numero_documento")}
        <input
          type="text"
          autoComplete="off"
          inputMode={valores.tipo_documento === "CE" ? "text" : "numeric"}
          maxLength={20}
          {...campo("numero_documento")}
        />

        <label htmlFor="telefono">Teléfono (obligatorio)</label>
        {mensaje("telefono")}
        <input type="tel" autoComplete="tel" maxLength={30} {...campo("telefono")} />

        <label htmlFor="correo">Correo (obligatorio)</label>
        {mensaje("correo")}
        <input type="email" autoComplete="email" maxLength={254} {...campo("correo")} />
        {/* T-055 · Q-002: el proyecto solo usa datos ficticios, así que se
            avisa que no se usen datos reales. Con pacientes reales, antes se
            revisa con legal la Ley 29733 (aviso de privacidad o consentimiento). */}
        <p className="aviso-privacidad aviso mt-6 border-alerta/30 bg-alerta-fondo text-sm text-alerta">
          <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          {AVISO_DEMO}
        </p>

        <div className="acciones">
          {boton ?? (
            <Button type="submit" size="lg">
              Reservar cita
            </Button>
          )}
        </div>
      </form>
      {volver && (
        <p>
          <a href={volver.href} className={buttonVariants({ variant: "outline" })}>
            {volver.texto}
          </a>
        </p>
      )}
    </>
  );
}
