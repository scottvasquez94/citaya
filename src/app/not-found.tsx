// 09 · Página no encontrada (404).
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

export default function NoEncontrada() {
  return (
    <main id="contenido" tabIndex={-1} className="contenido-publico">
      <div className="tarjeta text-center">
        <p className="m-0 text-5xl font-bold text-primary" aria-hidden="true">
          404
        </p>
        <h1>No encontramos esta página.</h1>
        <p>
          <Link href="/" className={buttonVariants()}>
            Volver al inicio
          </Link>
        </p>
      </div>
    </main>
  );
}
