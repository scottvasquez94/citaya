// Encabezado y contenido de las pantallas de la recepcionista (09,
// navegación). Solo dibuja: el layout pone el correo de la sesión.
import { CalendarDays, LogOut, Stethoscope, UserRound } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Marca } from "../marca";

export function MarcoRecepcion({
  correo,
  cerrarSesion,
  children,
}: {
  correo: string;
  cerrarSesion?: () => void | Promise<void>;
  children: ReactNode;
}) {
  return (
    <>
      <header className="encabezado encabezado-recepcion">
        <div className="encabezado-interior max-w-7xl">
          <Marca href="/recepcion/agenda" />
          <nav aria-label="Principal" className="navegacion">
            <Link href="/recepcion/agenda">
              <CalendarDays className="mr-2 size-4" aria-hidden="true" />
              Agenda
            </Link>
            <Link href="/recepcion/medicos">
              <Stethoscope className="mr-2 size-4" aria-hidden="true" />
              Médicos
            </Link>
          </nav>
          <div className="ml-auto flex items-center gap-3">
            <span className="usuario inline-flex min-w-0 items-center gap-2 text-sm text-muted-foreground">
              <UserRound className="size-4" aria-hidden="true" />
              {correo}
            </span>
            <form action={cerrarSesion}>
              <Button type="submit" variant="outline" size="sm">
                <LogOut aria-hidden="true" />
                Cerrar sesión
              </Button>
            </form>
          </div>
        </div>
      </header>
      <main id="contenido" tabIndex={-1} className="contenido-recepcion">
        {children}
      </main>
    </>
  );
}
