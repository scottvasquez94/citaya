"use client";
// 09 · Error inesperado (500). No muestra detalles técnicos ni datos del
// paciente (07, seguridad): el error no se escribe en la página.
import { LlameAlConsultorio } from "./telefono";

export default function PaginaError(_props: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main id="contenido" tabIndex={-1} className="contenido-publico">
      <div className="tarjeta">
        <h1>Algo salió mal</h1>
        <p>
          Algo salió mal. Intente de nuevo en unos minutos. Si sigue pasando, <LlameAlConsultorio />.
        </p>
      </div>
    </main>
  );
}
