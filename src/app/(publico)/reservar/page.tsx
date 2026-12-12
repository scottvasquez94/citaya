// P-03 · Datos para reservar (09, T-040). Llega desde P-02 con ?medico=&fecha=&hora=.
import { redirect } from "next/navigation";
import { accionReservar } from "./acciones";
import { espacioDeLaDireccion } from "./espacio";
import { FormularioReserva } from "./formulario";

export const dynamic = "force-dynamic";

export default async function Reservar({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const datos = await espacioDeLaDireccion(await searchParams);
  if (!datos) redirect("/");
  return <FormularioReserva accionServidor={accionReservar} {...datos} />;
}
