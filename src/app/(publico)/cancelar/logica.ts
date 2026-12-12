// T-043 y T-044 · Lo que hace el flujo "Cancelar mi cita" al enviar cada
// formulario, sin React ni Next.js. El código viaja en el formulario (no en
// la dirección) y se vuelve a validar al confirmar (09, P-06).
import type { SupabaseClient } from "@supabase/supabase-js";
import { puedeCancelarPaciente } from "../../../citas/reglas";
import { buscarPorCodigo, cancelarComoPaciente } from "../../../citas/servicios";
import type { Enviador } from "../../../correos/enviador";
import { MENSAJES } from "../../mensajes";
import type { EstadoCancelar } from "./estado";

export { ESTADO_INICIAL_CANCELAR, type EstadoCancelar } from "./estado";

const texto = (f: FormData, campo: string) => {
  const v = f.get(campo);
  return typeof v === "string" ? v : "";
};

async function buscar(bd: SupabaseClient, codigo: string, ahora: Date): Promise<EstadoCancelar> {
  if (codigo.trim() === "") return { paso: "codigo", codigo, error: "Escriba su código." };
  const r = await buscarPorCodigo(bd, codigo);
  if (!r.ok) return { paso: "codigo", codigo, error: MENSAJES.CODIGO_NO_VALIDO };
  const { estado, ...cita } = r.valor;
  if (estado === "cancelada") return { paso: "codigo", codigo, error: MENSAJES.CITA_YA_CANCELADA };
  return {
    paso: "confirmar",
    codigo,
    cita,
    plazoVencido: !puedeCancelarPaciente(cita.fecha, cita.hora_inicio, ahora),
  };
}

export async function procesarCancelacion(
  bd: SupabaseClient,
  enviador: Enviador,
  formulario: FormData,
  ahora: Date,
): Promise<EstadoCancelar> {
  const codigo = texto(formulario, "codigo");
  if (texto(formulario, "paso") !== "confirmar") return buscar(bd, codigo, ahora);

  const r = await cancelarComoPaciente(bd, enviador, codigo, ahora);
  if (r.ok) {
    const { estado: _e, correo_enviado, ...cita } = r.valor;
    return { paso: "cancelada", cita, correoEnviado: correo_enviado };
  }
  // PLAZO_CANCELACION: P-06 otra vez, ya sin el botón. Los demás vuelven a P-05.
  return buscar(bd, codigo, ahora);
}
