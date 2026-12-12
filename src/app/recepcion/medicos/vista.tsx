// T-049 · P-12 · Médicos (09, US-009).
import type { ReactNode } from "react";
import type { MedicoConHorarios } from "../../../medicos/servicios";
import type { EstadoMedico } from "./estado";
import { Button, buttonVariants } from "@/components/ui/button";
import { resumenHorarios } from "./formato-horarios";

export function VistaMedicos({
  medicos,
  estado,
  accion,
  boton,
}: {
  medicos: MedicoConHorarios[];
  estado: EstadoMedico;
  accion?: (formulario: FormData) => void;
  boton?: ReactNode;
}) {
  const { valores, error, registrado } = estado;
  const campo = (nombre: "nombre" | "especialidad") => ({
    id: nombre,
    name: nombre,
    defaultValue: valores[nombre],
    "aria-invalid": error?.campo === nombre ? true : undefined,
    "aria-describedby": error?.campo === nombre ? `error-${nombre}` : undefined,
  });
  const mensaje = (nombre: "nombre" | "especialidad") =>
    error?.campo === nombre && (
      <p id={`error-${nombre}`} className="error">
        {error.mensaje}
      </p>
    );

  return (
    <>
      <h1>Médicos</h1>
      {registrado && (
        <p role="status" className="aviso exito">
          Médico registrado. Ahora registre sus horarios.{" "}
          <a href={`/recepcion/medicos/${registrado.id}`}>Horarios de {registrado.nombre}</a>
        </p>
      )}

      {medicos.length === 0 ? (
        <p>Todavía no hay médicos registrados.</p>
      ) : (
        <div className="tarjeta-tabla">
          <table className="lista">
            <caption>Médicos registrados</caption>
            <thead>
              <tr>
                <th scope="col">Nombre</th>
                <th scope="col">Especialidad</th>
                <th scope="col">Horarios semanales</th>
                <th scope="col">
                  <span className="solo-lector">Acciones</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {medicos.map((m) => (
                <tr key={m.id}>
                  <th scope="row">{m.nombre}</th>
                  <td>{m.especialidad ?? "—"}</td>
                  <td className={m.horarios.length > 0 ? undefined : "text-alerta"}>
                    {m.horarios.length > 0
                      ? resumenHorarios(m.horarios)
                      : "Sin horarios: no aparece para los pacientes"}
                  </td>
                  <td>
                    <a
                      href={`/recepcion/medicos/${m.id}`}
                      aria-label={`Horarios de ${m.nombre}`}
                      className={buttonVariants({
                        variant: "outline",
                        size: "sm",
                      })}
                    >
                      Horarios
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <section className="tarjeta mt-8 max-w-lg">
        <h2>Registrar médico</h2>
        <form action={accion} method="post" noValidate>
          <label htmlFor="nombre">Nombre completo (obligatorio)</label>
          {mensaje("nombre")}
          <input type="text" maxLength={200} autoComplete="off" {...campo("nombre")} />
          <label htmlFor="especialidad">Especialidad (opcional)</label>
          {mensaje("especialidad")}
          <input type="text" maxLength={200} autoComplete="off" {...campo("especialidad")} />
          <div className="acciones">{boton ?? <Button type="submit">Registrar médico</Button>}</div>
        </form>
      </section>
    </>
  );
}
