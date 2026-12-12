// T-040 a T-042 · Lo que hace P-03 al enviar el formulario, sin React ni
// Next.js, para poder probarlo. La Server Action (acciones.ts) solo agrega la
// cookie y la redirección.
import type { SupabaseClient } from "@supabase/supabase-js";
import { reservarCita } from "../../../citas/servicios";
import type { Canal, CampoPaciente, ErrorPaciente, TipoDocumento } from "../../../citas/reglas";
import type { EstadoReserva, ValoresReserva } from "./estado";
export { ESTADO_INICIAL, type EstadoReserva } from "./estado";
import type { Enviador } from "../../../correos/enviador";
import { MENSAJES } from "../../mensajes";
import { telefonoConsultorio } from "../../../compartido/ajustes";

export type ResultadoEnvio =
  | { tipo: "formulario"; estado: EstadoReserva }
  | { tipo: "volver"; url: string } // T-041: a P-02 con el mensaje
  | { tipo: "reservada"; id: string; codigo: string; fecha: string; correoEnviado: boolean }; // a P-04 o P-09

/** "Escriba su <campo>." (09, DATO_OBLIGATORIO). */
const OBLIGATORIO: Record<CampoPaciente, string> = {
  nombre: "Escriba su nombre completo.",
  tipo_documento: "Elija su tipo de documento.",
  numero_documento: "Escriba su número de documento.",
  telefono: "Escriba su teléfono.",
  correo: "Escriba su correo.",
};

/** Catálogo de 09 (NOMBRE_LONGITUD: Q-033). */
const MENSAJE_CAMPO: Record<Exclude<ErrorPaciente, "DATO_OBLIGATORIO">, string> = {
  NOMBRE_LONGITUD: "El nombre debe tener de 2 a 100 caracteres.",
  DNI_INVALIDO: "El DNI debe tener 8 números.",
  CE_INVALIDO: "El carné de extranjería debe tener de 9 a 12 letras o números.",
  TELEFONO_INVALIDO: "Escriba un teléfono de 7 a 15 números.",
  CORREO_INVALIDO: "Escriba un correo válido, por ejemplo nombre@ejemplo.com.",
};

const VUELVEN_A_P02 = ["ESPACIO_TOMADO", "ESPACIO_NO_DISPONIBLE", "ANTICIPACION_INSUFICIENTE"] as const;

const texto = (f: FormData, campo: string) => {
  const v = f.get(campo);
  return typeof v === "string" ? v : "";
};

export async function procesarReserva(
  bd: SupabaseClient,
  enviador: Enviador,
  formulario: FormData,
  ahora: Date,
  canal: Canal = "web",
): Promise<ResultadoEnvio> {
  const medico = texto(formulario, "medico");
  const fecha = texto(formulario, "fecha");
  const hora = texto(formulario, "hora");
  const valores: ValoresReserva = {
    nombre: texto(formulario, "nombre"),
    tipo_documento: texto(formulario, "tipo_documento"),
    numero_documento: texto(formulario, "numero_documento"),
    telefono: texto(formulario, "telefono"),
    correo: texto(formulario, "correo"),
  };

  const r = await reservarCita(
    bd,
    enviador,
    { medicoId: medico, fecha, hora, paciente: { ...valores, tipo_documento: valores.tipo_documento as TipoDocumento } },
    canal,
    ahora,
  );

  if (r.ok) {
    return {
      tipo: "reservada",
      id: r.valor.id,
      codigo: r.valor.codigo_cancelacion,
      fecha,
      correoEnviado: !r.valor.correo_no_enviado,
    };
  }
  if ("errores" in r) {
    const errores = r.errores.map(({ campo, error }) => ({
      campo,
      mensaje: error === "DATO_OBLIGATORIO" ? OBLIGATORIO[campo] : MENSAJE_CAMPO[error],
    }));
    return { tipo: "formulario", estado: { valores, errores } };
  }
  // Por la web, los errores del espacio vuelven a P-02 (T-041). En recepción
  // (P-10) se muestran en el mismo formulario (09).
  if (canal === "web" && (VUELVEN_A_P02 as readonly string[]).includes(r.error)) {
    return { tipo: "volver", url: `/espacios?${new URLSearchParams({ medico, fecha, error: r.error })}` };
  }
  // T-086 (Q-035): por la web, LIMITE_DIARIO dice a quién llamar, como
  // PLAZO_CANCELACION. En recepción no: la recepcionista está en el consultorio.
  if (canal === "web" && r.error === "LIMITE_DIARIO") {
    const telefono = telefonoConsultorio();
    const llamar = `Si necesita otra cita ese día, llame al consultorio${telefono ? ` al ${telefono}` : ""}.`;
    return { tipo: "formulario", estado: { valores, errores: [], general: `${MENSAJES.LIMITE_DIARIO} ${llamar}` } };
  }
  // En recepción, LIMITE_DIARIO y los errores del espacio.
  return { tipo: "formulario", estado: { valores, errores: [], general: MENSAJES[r.error] } };
}
