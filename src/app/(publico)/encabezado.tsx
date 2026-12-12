// Encabezado público (09, navegación): "CitaYa", "Reservar cita" (P-01) y
// "Cancelar mi cita" (P-05).
import Link from "next/link";

export function EncabezadoPublico() {
  return (
    <header className="encabezado">
      <Link href="/" className="marca">
        CitaYa
      </Link>
      <nav aria-label="Principal">
        <Link href="/">Reservar cita</Link>
        <Link href="/cancelar">Cancelar mi cita</Link>
      </nav>
    </header>
  );
}
