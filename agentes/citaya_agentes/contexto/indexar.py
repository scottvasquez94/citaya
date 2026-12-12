"""Comando `poetry run indexar` (T-077): arma el índice del RAG en agentes/chroma/."""

import sys
from collections import Counter

from citaya_agentes.contexto.fragmentos import fragmentar_todo
from citaya_agentes.contexto.indice import CARPETA_INDICE, indexar


def main() -> int:
    total = indexar()
    por_tipo = Counter(f.tipo for f in fragmentar_todo())
    detalle = ", ".join(f"{tipo}: {n}" for tipo, n in sorted(por_tipo.items()))
    print(f"Índice listo en {CARPETA_INDICE.parent.name}/{CARPETA_INDICE.name}/: {total} fragmentos ({detalle}).")
    return 0


if __name__ == "__main__":
    sys.exit(main())
