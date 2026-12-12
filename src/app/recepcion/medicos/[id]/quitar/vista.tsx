// T-051 · P-14 · Confirmar: quitar el horario de una fecha (09, US-011, RN-006).
import type { ReactNode } from "react";
import { formatearFecha, formatearHora, medicoConArticulo } from "../../../../../correos/formato";
import { Button, buttonVariants } from "@/components/ui/button";
import type { PreviaQuitarFecha } from "../../../../../medicos/servicios";

const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;
const deMedico = (nombre: string) => {
  const con = medicoConArticulo(nombre);
  return con.startsWith("el ") ? `del ${con.slice(3)}` : `de ${con}`;
};

export function VistaQuitar({
  previa,
  medicoId,
  fecha,
  accion,
  boton,
}: {
  previa: PreviaQuitarFecha;
  medicoId: string;
  fecha: string;
  accion?: (f: FormData) => void | Promise<void>;
  boton?: (texto: string) => ReactNode;
}) {
  const { medico, porCancelar, yaEmpezaron } = previa;
  const n = porCancelar.length;
  const pregunta = `¿Quitar el horario ${deMedico(medico.nombre)} el ${formatearFecha(fecha)}?`;
  const textoBoton = n > 0 ? `Quitar horario y cancelar ${plural(n, "cita", "citas")}` : "Sí, quitar horario";

  return (
    <div className="tarjeta max-w-2xl">
      <h1>Quitar horario</h1>
      {n === 0 ? (
        <p>{pregunta} No hay citas reservadas.</p>
      ) : (
        <>
          <p>{pregunta}</p>
          <p>Se cancelarán {plural(n, "cita", "citas")} y se enviará un correo a cada paciente:</p>
          <ul>
            {porCancelar.map((c) => (
              <li key={c.hora}>
                {formatearHora(c.hora)} · {c.nombre}
              </li>
            ))}
          </ul>
        </>
      )}
      {yaEmpezaron.length > 0 && (
        <>
          <p>Ya empezaron; no se cancelan:</p>
          <ul>
            {yaEmpezaron.map((c) => (
              <li key={c.hora}>
                {formatearHora(c.hora)} · {c.nombre}
              </li>
            ))}
          </ul>
        </>
      )}
      <form action={accion} method="post">
        <input type="hidden" name="medico" value={medicoId} />
        <input type="hidden" name="fecha" value={fecha} />
        <div className="acciones">
          {boton ? (
            boton(textoBoton)
          ) : (
            <Button type="submit" variant="destructive">
              {textoBoton}
            </Button>
          )}
          <a href={`/recepcion/medicos/${medicoId}`} className={buttonVariants({ variant: "outline" })}>
            No, volver
          </a>
        </div>
      </form>
    </div>
  );
}
