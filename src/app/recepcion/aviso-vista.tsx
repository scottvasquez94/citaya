// El aviso de una sola vez, arriba de la pantalla (09: role="status" o "alert").
import { textoDeAviso, type Aviso } from "./aviso";

export function MostrarAviso({ aviso }: { aviso: Aviso | null }) {
  if (!aviso) return null;
  return aviso.tipo === "error" ? (
    <p role="alert" className="aviso error">
      {textoDeAviso(aviso)}
    </p>
  ) : (
    <p role="status" className="aviso exito">
      {textoDeAviso(aviso)}
    </p>
  );
}
