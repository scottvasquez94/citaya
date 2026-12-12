"use server";
// Server Actions de P-13 y P-14 (T-050, T-051).
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { clienteServidor } from "../../../../bd/servidor";
import { enviadorDeLaApp } from "../../../../correos/enviador-app";
import { exigirSesion } from "../../../../cuentas/sesion-next";
import { ponerAviso } from "../../aviso-servidor";
import type { EstadoFicha } from "./estado";
import { procesarAgregarHorario, procesarConfirmarQuitar, procesarElegirFecha } from "./logica";

const texto = (f: FormData, campo: string) => {
  const v = f.get(campo);
  return typeof v === "string" ? v : "";
};

export async function accionAgregarHorario(_anterior: EstadoFicha, f: FormData): Promise<EstadoFicha> {
  await exigirSesion();
  const medico = texto(f, "medico");
  const estado = await procesarAgregarHorario(clienteServidor(), medico, f);
  if (estado.exito) revalidatePath(`/recepcion/medicos/${medico}`);
  return estado;
}

export async function accionElegirFecha(_anterior: EstadoFicha, f: FormData): Promise<EstadoFicha> {
  await exigirSesion();
  const estado = await procesarElegirFecha(clienteServidor(), texto(f, "medico"), f, new Date());
  if (estado.ir) redirect(estado.ir);
  return estado;
}

export async function accionConfirmarQuitar(f: FormData): Promise<void> {
  await exigirSesion();
  const r = await procesarConfirmarQuitar(clienteServidor(), enviadorDeLaApp(), texto(f, "medico"), texto(f, "fecha"), new Date());
  await ponerAviso(r.aviso);
  redirect(r.ir);
}
