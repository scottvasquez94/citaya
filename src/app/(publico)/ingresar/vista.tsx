// T-036 · P-08 · Iniciar sesión (09, US-005). La contraseña nunca se
// devuelve a la página: después de un error, el campo queda vacío.
import type { ReactNode } from "react";
import { LockKeyhole } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { EstadoIngresar } from "./estado";

export function VistaIngresar({
  estado,
  siguiente,
  accion,
  boton,
}: {
  estado: EstadoIngresar;
  siguiente: string;
  accion?: (formulario: FormData) => void;
  boton?: ReactNode;
}) {
  return (
    <>
      <span
        className="mb-4 grid size-12 place-items-center rounded-xl bg-accent text-accent-foreground"
        aria-hidden="true"
      >
        <LockKeyhole className="size-6" />
      </span>
      <h1>Iniciar sesión</h1>
      <p className="ayuda">Acceso para la recepción del consultorio.</p>
      {siguiente && !estado.error && (
        <p role="status" className="aviso exito">
          Inicie sesión para continuar
        </p>
      )}
      {estado.error && (
        <p id="error-ingresar" role="alert" className="aviso error">
          Usuario o contraseña incorrectos.
        </p>
      )}
      <form action={accion} method="post" noValidate>
        <input type="hidden" name="siguiente" value={siguiente} />
        <label htmlFor="usuario">Usuario (obligatorio)</label>
        <input
          type="text"
          id="usuario"
          name="usuario"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          defaultValue={estado.usuario}
          aria-describedby={estado.error ? "error-ingresar" : undefined}
        />
        <label htmlFor="contrasena">Contraseña (obligatorio)</label>
        <input type="password" id="contrasena" name="contrasena" autoComplete="current-password" />
        <div className="acciones">
          {boton ?? (
            <Button type="submit" size="lg" className="w-full">
              Iniciar sesión
            </Button>
          )}
        </div>
      </form>
    </>
  );
}
