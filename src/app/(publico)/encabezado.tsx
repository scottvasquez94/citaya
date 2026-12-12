// Encabezado público (09, navegación): "CitaYa", "Reservar cita" (P-01) y
// "Cancelar mi cita" (P-05).
import Link from "next/link";
import { Marca } from "../marca";

export function EncabezadoPublico() {
  return (
    <header className="encabezado">
      <div className="encabezado-interior">
        <Marca href="/" />
        <nav aria-label="Principal" className="navegacion">
          <Link href="/">Reservar cita</Link>
          <Link href="/cancelar">Cancelar mi cita</Link>
        </nav>
      </div>
    </header>
  );
}
