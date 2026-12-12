"use client";
import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";

/** El botón de P-14: dice "Quitando…" mientras se envía (09). */
export function BotonQuitar({ texto }: { texto: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant="destructive" disabled={pending}>
      {pending ? "Quitando…" : texto}
    </Button>
  );
}
