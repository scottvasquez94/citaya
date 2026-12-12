// El logo de CitaYa: un ícono y el nombre. Lleva al inicio de cada grupo.
import { CalendarCheck2 } from "lucide-react";
import Link from "next/link";

export function Marca({ href }: { href: string }) {
  return (
    <Link href={href} className="marca">
      <span className="marca-icono" aria-hidden="true">
        <CalendarCheck2 className="size-5" />
      </span>
      CitaYa
    </Link>
  );
}
