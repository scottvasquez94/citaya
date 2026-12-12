"use server";
// Server Action de P-12 (T-049).
import { revalidatePath } from "next/cache";
import { clienteServidor } from "../../../bd/servidor";
import { exigirSesion } from "../../../cuentas/sesion-next";
import type { EstadoMedico } from "./estado";
import { procesarRegistroMedico } from "./logica";

export async function accionRegistrarMedico(_anterior: EstadoMedico, formulario: FormData): Promise<EstadoMedico> {
  await exigirSesion();
  const estado = await procesarRegistroMedico(clienteServidor(), formulario);
  if (estado.registrado) revalidatePath("/recepcion/medicos");
  return estado;
}
