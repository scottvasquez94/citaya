"""Registro de auditoría de citaya-db (D-020).

Cada llamada agrega una línea JSON a agentes/auditoria/consultas.jsonl.
Solo agrega: nunca reescribe ni borra lo que ya hay. No guarda los datos
que devolvió la consulta (registrar ni siquiera los recibe).

Es el único archivo de citaya_agentes que escribe en disco (T-067, principio 7).
"""

import json
import re
from datetime import datetime, timedelta, timezone
from pathlib import Path

# agentes/citaya_agentes/comun/auditoria.py -> agentes/auditoria/consultas.jsonl
ARCHIVO_AUDITORIA = Path(__file__).resolve().parents[2] / "auditoria" / "consultas.jsonl"

# Lima: UTC-5 todo el año (Perú no tiene horario de verano).
LIMA = timezone(timedelta(hours=-5), "America/Lima")

OK = "ok"
RECHAZADA = "rechazada"  # la rechaza el código (D-018), con su motivo
ERROR = "error"  # la rechaza la base, con su código SQLSTATE (H-13)

_SQLSTATE = re.compile(r"[0-9A-Z]{5}")


def registrar(
    herramienta: str,
    sql: str,
    resultado: str,
    *,
    filas: int = 0,
    motivo: str | None = None,
    codigo: str | None = None,
    archivo: Path = ARCHIVO_AUDITORIA,
) -> None:
    """Agrega una línea a la auditoría.

    - ok: `filas` es el número de filas devueltas.
    - rechazada: `motivo` es obligatorio (por ejemplo, NO_ES_SELECT).
    - error: `codigo` es obligatorio y es un SQLSTATE (por ejemplo, 57014).
    Lanza ValueError si faltan esos datos, sin escribir nada.
    """
    if resultado not in (OK, RECHAZADA, ERROR):
        raise ValueError(f"Resultado desconocido: {resultado}")
    if resultado == RECHAZADA and not motivo:
        raise ValueError("Una consulta rechazada necesita su motivo.")
    if resultado == ERROR and not (codigo and _SQLSTATE.fullmatch(codigo)):
        raise ValueError("Un error necesita su código SQLSTATE de 5 caracteres.")
    if resultado != RECHAZADA and motivo is not None:
        raise ValueError("Solo una consulta rechazada lleva motivo.")
    if resultado != ERROR and codigo is not None:
        raise ValueError("Solo un error lleva código.")
    if filas < 0 or (resultado != OK and filas != 0):
        raise ValueError("Filas debe ser 0 o más, y 0 si la consulta no se completó.")

    registro = {
        "fecha": datetime.now(LIMA).isoformat(timespec="seconds"),
        "herramienta": herramienta,
        "sql": sql,
        "filas": filas,
        "resultado": resultado,
    }
    if motivo is not None:
        registro["motivo"] = motivo
    if codigo is not None:
        registro["codigo"] = codigo

    # json.dumps escapa los saltos de línea del SQL: siempre queda una línea.
    linea = json.dumps(registro, ensure_ascii=False) + "\n"
    archivo.parent.mkdir(parents=True, exist_ok=True)
    with open(archivo, "a", encoding="utf-8") as salida:  # "a": solo agrega
        salida.write(linea)
