"use client";
import { useFormStatus } from "react-dom";

/** El botón de P-14: dice "Quitando…" mientras se envía (09). */
export function BotonQuitar({ texto }: { texto: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending}>
      {pending ? "Quitando…" : texto}
    </button>
  );
}
