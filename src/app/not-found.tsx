// 09 · Página no encontrada (404).
import Link from "next/link";

export default function NoEncontrada() {
  return (
    <main id="contenido" tabIndex={-1}>
      <h1>No encontramos esta página.</h1>
      <p>
        <Link href="/">Volver al inicio</Link>
      </p>
    </main>
  );
}
