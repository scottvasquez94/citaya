// P-10 · Reservar en nombre del paciente (09, T-047). Llega desde un espacio
// "Libre" de P-09 con ?medico=&fecha=&hora=.
import { redirect } from "next/navigation";
import { espacioDeLaDireccion } from "../../(publico)/reservar/espacio";
import { FormularioReserva } from "../../(publico)/reservar/formulario";
import { accionReservarRecepcion } from "./acciones";

export const dynamic = "force-dynamic";

export default async function ReservarRecepcion({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const datos = await espacioDeLaDireccion(await searchParams);
  if (!datos) redirect("/recepcion/agenda");
  return (
    <FormularioReserva
      accionServidor={accionReservarRecepcion}
      titulo="Reservar en nombre del paciente"
      volver={{ href: `/recepcion/agenda?fecha=${datos.espacio.fecha}`, texto: "Volver a la agenda" }}
      {...datos}
    />
  );
}
