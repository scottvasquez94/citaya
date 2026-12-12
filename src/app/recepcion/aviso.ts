// Avisos de una sola vez en las pantallas de la recepcionista ("vuelve a P-09
// con el mensaje…", 09). Viajan en una cookie y no en la dirección, para que
// el código de cancelación no quede en el historial ni en los registros. El
// middleware la pasa a la página en una cabecera y la borra (se ve una vez).
import { formatearCodigo } from "../../citas/codigo-formato";

export const COOKIE_AVISO = "citaya_aviso";
export const CABECERA_AVISO = "x-citaya-aviso";

export type Aviso =
  | { tipo: "reservada"; codigo: string; correoEnviado: boolean } // P-10 → P-09
  | { tipo: "cancelada" } // P-11 → P-09
  | { tipo: "fecha_quitada"; canceladas: number; sinCorreo: number } // P-14 → P-13
  | { tipo: "error"; texto: string }; // P-11 → P-09, P-14 → P-13

export const codificarAviso = (aviso: Aviso) => encodeURIComponent(JSON.stringify(aviso));

export function decodificarAviso(valor: string | null | undefined): Aviso | null {
  if (!valor) return null;
  try {
    const a = JSON.parse(decodeURIComponent(valor)) as Aviso;
    if (a.tipo === "reservada" && typeof a.codigo === "string" && typeof a.correoEnviado === "boolean") return a;
    if (a.tipo === "cancelada") return a;
    if (a.tipo === "fecha_quitada" && Number.isInteger(a.canceladas) && Number.isInteger(a.sinCorreo)) return a;
    if (a.tipo === "error" && typeof a.texto === "string") return a;
  } catch {
    // cookie dañada: sin aviso
  }
  return null;
}

const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;

/** El texto del aviso (09: P-09, P-10, P-11, P-14). */
export function textoDeAviso(aviso: Aviso): string {
  switch (aviso.tipo) {
    case "reservada":
      return (
        `Cita reservada. Código: ${formatearCodigo(aviso.codigo)}. Díctelo al paciente.` +
        (aviso.correoEnviado ? "" : " No se pudo enviar el correo.")
      );
    case "cancelada":
      return "Cita cancelada";
    case "fecha_quitada":
      return (
        (aviso.canceladas > 0
          ? `Horario quitado. Se cancelaron ${plural(aviso.canceladas, "cita", "citas")}.`
          : "Horario quitado.") +
        (aviso.sinCorreo > 0
          ? ` No se pudo enviar el correo a ${plural(aviso.sinCorreo, "paciente", "pacientes")}; aparece marcado en la agenda.`
          : "")
      );
    case "error":
      return aviso.texto;
  }
}
