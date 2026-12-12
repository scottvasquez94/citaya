"""Comando `poetry run evaluar` (T-079, D-022): mide el acierto del RAG.

Cuenta en cuántas preguntas de agentes/rag/preguntas_prueba.jsonl la fuente
esperada (un ID o un archivo) sale entre los 5 primeros resultados.
Meta: 8 de 10 (Q-037).

También corre agentes/rag/preguntas_control.jsonl: preguntas que no se usaron
para ajustar la búsqueda, para ver si el ajuste sirve con preguntas nuevas.
"""

import json
import sys
from collections.abc import Callable
from pathlib import Path

from citaya_agentes.contexto.buscar import buscar_contexto

CARPETA_RAG = Path(__file__).resolve().parents[2] / "rag"
ARCHIVO_PREGUNTAS = CARPETA_RAG / "preguntas_prueba.jsonl"
ARCHIVO_CONTROL = CARPETA_RAG / "preguntas_control.jsonl"
PRIMEROS = 5
META = 8

Buscador = Callable[[str], list[dict]]


def _buscar(pregunta: str) -> list[dict]:
    return buscar_contexto(pregunta, n=PRIMEROS)


def evaluar(buscador: Buscador | None = None, archivo: Path = ARCHIVO_PREGUNTAS) -> dict:
    buscador = buscador or _buscar
    detalle = []
    for linea in archivo.read_text(encoding="utf-8").splitlines():
        if not linea.strip():
            continue
        pregunta = json.loads(linea)
        resultados = buscador(pregunta["pregunta"])[:PRIMEROS]
        fuentes = [r["id"] or r["archivo"] for r in resultados]
        acierta = any(pregunta["fuente"] in (r["id"], r["archivo"]) for r in resultados)
        detalle.append({**pregunta, "acierta": acierta, "encontradas": fuentes})
    return {"aciertos": sum(d["acierta"] for d in detalle), "total": len(detalle), "detalle": detalle}


def informe(resultado: dict, con_meta: bool = True) -> str:
    lineas = []
    for d in resultado["detalle"]:
        marca = "sí" if d["acierta"] else "no"
        lineas.append(f"[{marca}] {d['fuente']} · {d['pregunta']}")
        if not d["acierta"]:
            lineas.append(f"      encontró: {', '.join(d['encontradas'])}")
    total = f"Acierto: {resultado['aciertos']}/{resultado['total']} (fuente entre los {PRIMEROS} primeros)."
    if con_meta:
        llega = resultado["aciertos"] >= META
        total += f" Resultado: {'llega a la meta' if llega else 'no llega a la meta'} ({META} de 10)."
    lineas.append(total)
    return "\n".join(lineas)


def main() -> int:
    resultado = evaluar()
    print("Preguntas de prueba (agentes/rag/preguntas_prueba.jsonl):")
    print(informe(resultado))
    if ARCHIVO_CONTROL.is_file():
        print("\nPreguntas de control, no usadas para ajustar (agentes/rag/preguntas_control.jsonl):")
        print(informe(evaluar(archivo=ARCHIVO_CONTROL), con_meta=False))
    return 0 if resultado["aciertos"] >= META else 1


if __name__ == "__main__":
    sys.exit(main())
