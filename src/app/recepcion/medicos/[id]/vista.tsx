// T-050 · P-13 · Horarios de un médico (09, US-010, US-011).
import type { ReactNode } from "react";
import { formatearFecha, formatearHora, medicoConArticulo } from "../../../../correos/formato";
import type { FichaDeMedico } from "../../../../medicos/servicios";
import type { Aviso } from "../../aviso";
import { MostrarAviso } from "../../aviso-vista";
import { DIAS, porDia, rango } from "../formato-horarios";
import { ChevronLeft } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import type { EstadoFicha } from "./estado";

/** "08:00", "08:30", … */
const horas = (desde: number, hasta: number) =>
  Array.from({ length: (hasta - desde) / 30 + 1 }, (_, i) => {
    const m = desde + i * 30;
    return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
  });
const INICIOS = horas(8 * 60, 17 * 60 + 30); // RN-002, RN-003
const FINES = horas(8 * 60 + 30, 18 * 60);
const mayuscula = (s: string) => s[0].toUpperCase() + s.slice(1);

export function VistaFicha({
  ficha,
  hoy,
  estado,
  aviso,
  accionHorario,
  accionFecha,
  botonHorario,
  botonFecha,
}: {
  ficha: FichaDeMedico;
  hoy: string;
  estado: EstadoFicha;
  aviso: Aviso | null;
  accionHorario?: (f: FormData) => void;
  accionFecha?: (f: FormData) => void;
  botonHorario?: ReactNode;
  botonFecha?: ReactNode;
}) {
  const { medico, horarios, fechasQuitadas } = ficha;
  return (
    <>
      <h1>Horarios de {medico.nombre}</h1>
      <MostrarAviso aviso={aviso} />
      <p>
        <a href="/recepcion/medicos" className={buttonVariants({ variant: "ghost", size: "sm" })}>
          <ChevronLeft aria-hidden="true" />
          Volver a médicos
        </a>
      </p>

      <div className="grid gap-6 lg:grid-cols-2">
        <section aria-labelledby="titulo-semanales" className="tarjeta">
          <h2 id="titulo-semanales" className="mt-0">
            Horarios semanales
          </h2>
          {horarios.length === 0 ? (
            <p>{medicoConArticulo(medico.nombre, true)} todavía no tiene horarios.</p>
          ) : (
            <ul>
              {porDia(horarios).map(([dia, hs]) => (
                <li key={dia}>
                  {mayuscula(DIAS[dia])}: {hs.map(rango).join(" · ")}
                </li>
              ))}
            </ul>
          )}

          <h3>Agregar horario</h3>
          {estado.exito && (
            <p role="status" className="aviso exito">
              {estado.exito}
            </p>
          )}
          {estado.errorHorario && (
            <p role="alert" className="aviso error">
              {estado.errorHorario}
            </p>
          )}
          <form action={accionHorario} method="post">
            <input type="hidden" name="medico" value={medico.id} />
            <label htmlFor="dia_semana">Día (obligatorio)</label>
            <select id="dia_semana" name="dia_semana" defaultValue="1">
              {[1, 2, 3, 4, 5, 6].map((d) => (
                <option key={d} value={d}>
                  {mayuscula(DIAS[d])}
                </option>
              ))}
            </select>
            <label htmlFor="hora_inicio">Hora de inicio (obligatorio)</label>
            <select id="hora_inicio" name="hora_inicio" defaultValue="08:00">
              {INICIOS.map((h) => (
                <option key={h} value={h}>
                  {formatearHora(h)}
                </option>
              ))}
            </select>
            <label htmlFor="hora_fin">Hora de fin (obligatorio)</label>
            <select id="hora_fin" name="hora_fin" defaultValue="12:00">
              {FINES.map((h) => (
                <option key={h} value={h}>
                  {formatearHora(h)}
                </option>
              ))}
            </select>
            <div className="acciones">{botonHorario ?? <Button type="submit">Agregar horario</Button>}</div>
          </form>
        </section>

        <section aria-labelledby="titulo-fechas" className="tarjeta">
          <h2 id="titulo-fechas" className="mt-0">
            Fechas sin atención
          </h2>
          {fechasQuitadas.length === 0 ? (
            <p>No hay fechas sin atención.</p>
          ) : (
            <ul>
              {fechasQuitadas.map((f) => (
                <li key={f}>{formatearFecha(f)}</li>
              ))}
            </ul>
          )}
          <h3>Quitar el horario de una fecha</h3>
          {estado.errorFecha && (
            <p role="alert" className="aviso error">
              {estado.errorFecha}
            </p>
          )}
          <form action={accionFecha} method="post">
            <input type="hidden" name="medico" value={medico.id} />
            <label htmlFor="fecha">Fecha (obligatorio)</label>
            <input type="date" id="fecha" name="fecha" min={hoy} />
            <div className="acciones">{botonFecha ?? <Button type="submit">Continuar</Button>}</div>
          </form>
        </section>
      </div>
    </>
  );
}
