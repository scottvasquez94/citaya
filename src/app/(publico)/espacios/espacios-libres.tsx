// T-039 · P-02 · Espacios libres (09, US-001). Solo horas: nunca datos de
// quién reservó (RN-020).
import type { DatosEspacios } from "../../../citas/servicios";
import { sumarDias } from "../../../compartido/hora-lima";
import { formatearFecha, formatearFechaCorta, formatearHora, medicoConArticulo } from "../../../correos/formato";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { MENSAJES, type CodigoMensaje } from "../../mensajes";

const enlaceBoton = buttonVariants({ variant: "outline" });

/** Errores que P-02 muestra al volver de P-03 (09). */
export const ERRORES_P02 = ["ESPACIO_TOMADO", "ESPACIO_NO_DISPONIBLE", "ANTICIPACION_INSUFICIENTE"] as const;

const enlaceDia = (medico: string, fecha: string) => `/espacios?${new URLSearchParams({ medico, fecha })}`;

export function EspaciosLibres({ datos, error }: { datos: DatosEspacios; error?: CodigoMensaje | string }) {
  const { medico, fecha, hoy, ultimoDia, estado, espacios } = datos;
  const titulo = [medico.nombre, medico.especialidad, formatearFecha(fecha)].filter(Boolean).join(" · ");
  const anterior = sumarDias(fecha, -1);
  const siguiente = sumarDias(fecha, 1);
  const mensaje = error && (ERRORES_P02 as readonly string[]).includes(error) ? MENSAJES[error as CodigoMensaje] : null;

  return (
    <>
      <h1>{titulo}</h1>
      {mensaje && (
        <p role="alert" className="error">
          {mensaje}
        </p>
      )}

      {estado === "fuera_de_plazo" && <p>Solo se puede reservar hasta el {formatearFecha(ultimoDia)}.</p>}
      {estado === "no_atiende" && (
        <p>
          {medicoConArticulo(medico.nombre, true)} no atiende el {formatearFechaCorta(fecha)}. Pruebe con otra fecha.
        </p>
      )}
      {estado === "sin_libres" && (
        <p>No quedan horarios libres el {formatearFechaCorta(fecha)}. Pruebe con otra fecha.</p>
      )}
      {estado === "con_libres" && (
        <>
          <h2>Elija un horario</h2>
          <ul className="espacios">
            {espacios.map((hora) => (
              <li key={hora}>
                <a
                  href={`/reservar?${new URLSearchParams({ medico: medico.id, fecha, hora })}`}
                  aria-label={`Reservar ${formatearHora(hora)} con ${medico.nombre}, ${formatearFechaCorta(fecha)}`}
                >
                  {formatearHora(hora)}
                </a>
              </li>
            ))}
          </ul>
        </>
      )}

      <nav aria-label="Otras fechas" className="navegacion-dias">
        {fecha > hoy && fecha <= sumarDias(ultimoDia, 1) && (
          <a className={enlaceBoton} href={enlaceDia(medico.id, anterior)}>
            <ChevronLeft aria-hidden="true" />
            Día anterior
          </a>
        )}
        {fecha >= sumarDias(hoy, -1) && fecha < ultimoDia && (
          <a className={enlaceBoton} href={enlaceDia(medico.id, siguiente)}>
            Día siguiente
            <ChevronRight aria-hidden="true" />
          </a>
        )}
        <a className={buttonVariants({ variant: "ghost" })} href="/">
          Cambiar médico
        </a>
      </nav>
    </>
  );
}
