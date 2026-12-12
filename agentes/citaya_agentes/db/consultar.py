"""consultar(sql) de citaya-db (T-073, D-018, principio 9).

1. validar_sql (T-071): una sola sentencia SELECT o WITH. Si no, no va a la base.
2. Corre en una transacción READ ONLY, con un corte de 5 segundos, y se deshace
   siempre al final: nunca confirma nada. Si el código de arriba fallara, la
   base sigue sin dejar escribir (segunda barrera), y el rol tampoco tiene
   permiso de escritura (tercera, T-069).
3. Trae 51 filas como máximo y devuelve 50, con un aviso si había más.
"""

from datetime import date, datetime, time
from decimal import Decimal
from uuid import UUID

import psycopg

from citaya_agentes.db.validar import VALIDA, validar_sql

LIMITE_FILAS = 50
AVISO_CORTADO = f"Resultado cortado: hay más de {LIMITE_FILAS} filas"
CORTE_SEGUNDOS = "5s"


class ConsultaRechazada(Exception):
    """La rechazó el código (validar_sql), sin ir a la base."""

    def __init__(self, codigo: str):
        super().__init__(codigo)
        self.codigo = codigo


class ErrorDeBase(Exception):
    """La rechazó la base. `codigo` es el SQLSTATE (por ejemplo, 57014)."""

    def __init__(self, codigo: str, mensaje: str):
        super().__init__(f"{codigo}: {mensaje}")
        self.codigo = codigo


def _a_json(valor):
    if valor is None or isinstance(valor, (bool, int, float, str)):
        return valor
    if isinstance(valor, (date, datetime, time)):
        return valor.isoformat()
    if isinstance(valor, (UUID, Decimal)):
        return str(valor)
    return str(valor)


def consultar(conexion: psycopg.Connection | None, sql: str) -> dict:
    """Devuelve {"columnas": [...], "filas": [[...], ...], "aviso": str | None}."""
    codigo = validar_sql(sql)
    if codigo != VALIDA:
        raise ConsultaRechazada(codigo)

    try:
        # force_rollback: se deshace siempre. Si ya hay una transacción abierta,
        # usa un savepoint y la deja como estaba.
        with conexion.transaction(force_rollback=True):
            conexion.execute("set transaction read only")
            conexion.execute(f"set local statement_timeout = '{CORTE_SEGUNDOS}'")
            with conexion.cursor() as cursor:
                cursor.execute(sql)
                columnas = [c.name for c in cursor.description or []]
                filas = cursor.fetchmany(LIMITE_FILAS + 1) if cursor.description else []
    except psycopg.Error as error:
        raise ErrorDeBase(error.sqlstate or "XX000", error.diag.message_primary or "error de la base") from None

    cortado = len(filas) > LIMITE_FILAS
    return {
        "columnas": columnas,
        "filas": [[_a_json(v) for v in fila] for fila in filas[:LIMITE_FILAS]],
        "aviso": AVISO_CORTADO if cortado else None,
    }
