// T-046 · P-09 · Agenda del día (09, US-006). Solo dibuja; los datos vienen
// de agendaDelDia (T-045). El estado de cada cita se dice en texto, no solo
// con colores.
import { noEmpezo } from "../../../citas/reglas";
import type { Agenda, CeldaAgenda, CitaAgenda } from "../../../citas/servicios";
import { sumarDias } from "../../../compartido/hora-lima";
import { formatearFecha, formatearHora } from "../../../correos/formato";
import type { Aviso } from "../aviso";
import { MostrarAviso } from "../aviso-vista";

const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;
const enlaceFecha = (fecha: string) => `/recepcion/agenda?fecha=${fecha}`;

function MarcaCorreo({ cita }: { cita: CitaAgenda }) {
  return cita.correo_no_enviado ? <p className="marca-correo">⚠ Correo no enviado: llamar al paciente</p> : null;
}

function DatosPaciente({ cita }: { cita: CitaAgenda }) {
  return (
    <>
      <p className="nombre">{cita.nombre}</p>
      <p>
        {cita.tipo_documento} {cita.numero_documento}
      </p>
      <p>{cita.telefono}</p>
      <p>{cita.correo}</p>
    </>
  );
}

function Celda({
  celda,
  medicoId,
  fecha,
  hora,
  ahora,
}: {
  celda: CeldaAgenda;
  medicoId: string;
  fecha: string;
  hora: string;
  ahora: Date;
}) {
  const aTiempo = noEmpezo(fecha, hora, ahora);
  return (
    <td className={`celda ${celda.estado}`}>
      {celda.estado === "reservada" && celda.reservada && (
        <div className="cita reservada">
          <DatosPaciente cita={celda.reservada} />
          <MarcaCorreo cita={celda.reservada} />
          {aTiempo && (
            <a className="boton boton-secundario" href={`/recepcion/cancelar?cita=${celda.reservada.id}`}>
              Cancelar
            </a>
          )}
        </div>
      )}
      {celda.estado === "libre" && (
        <div className="libre">
          <p>Libre</p>
          {aTiempo && (
            <a href={`/recepcion/reservar?${new URLSearchParams({ medico: medicoId, fecha, hora })}`}>Reservar</a>
          )}
        </div>
      )}
      {celda.estado === "sin_horario" && celda.canceladas.length === 0 && <p className="sin-horario">Sin horario</p>}
      {celda.estado === "horario_quitado" && celda.canceladas.length === 0 && <p className="sin-horario">Horario quitado este día</p>}
      {celda.canceladas.map((c) => (
        <div key={c.id} className="cita cancelada">
          <p className="nombre">{c.nombre}</p>
          <p>Cancelada por: {c.cancelada_por}</p>
          <MarcaCorreo cita={c} />
        </div>
      ))}
    </td>
  );
}

export function VistaAgenda({
  agenda,
  hoy,
  ahora,
  aviso,
}: {
  agenda: Agenda;
  hoy: string;
  ahora: Date;
  aviso: Aviso | null;
}) {
  const { fecha, medicos, filas } = agenda;
  const correos = medicos.reduce((n, m) => n + m.resumen.correosNoEnviados, 0);
  const resumen = medicos
    .map(
      (m) =>
        `${m.nombre}: ${plural(m.resumen.reservadas, "reservada", "reservadas")}` +
        (m.resumen.canceladas > 0 ? `, ${plural(m.resumen.canceladas, "cancelada", "canceladas")}` : ""),
    )
    .join(" · ");

  return (
    <>
      <h1>Agenda · {formatearFecha(fecha)}</h1>
      <MostrarAviso aviso={aviso} />

      <nav aria-label="Fechas" className="navegacion-dias">
        <a href={enlaceFecha(sumarDias(fecha, -1))}>Día anterior</a>
        <a href={enlaceFecha(hoy)}>Hoy</a>
        <a href={enlaceFecha(sumarDias(fecha, 1))}>Día siguiente</a>
        <form method="get" action="/recepcion/agenda" className="ir-a-fecha">
          <label htmlFor="fecha">Ir a la fecha</label>
          <input type="date" id="fecha" name="fecha" defaultValue={fecha} />
          <button type="submit">Ver</button>
        </form>
      </nav>

      {medicos.length === 0 ? (
        <p>Ningún médico atiende el {formatearFecha(fecha)}.</p>
      ) : (
        <>
          <p className="resumen-dia">{resumen}</p>
          {correos > 0 && <p className="resumen-dia marca-correo">{correos} con correo no enviado</p>}
          <div className="tabla-desplazable">
            <table className="agenda">
              <caption>Agenda del {formatearFecha(fecha)}</caption>
              <thead>
                <tr>
                  <th scope="col">Hora</th>
                  {medicos.map((m) => (
                    <th scope="col" key={m.id}>
                      {m.nombre}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filas.map((f) => (
                  <tr key={f.hora}>
                    <th scope="row">{formatearHora(f.hora)}</th>
                    {f.celdas.map((c, i) => (
                      <Celda key={medicos[i].id} celda={c} medicoId={medicos[i].id} fecha={fecha} hora={f.hora} ahora={ahora} />
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </>
  );
}
