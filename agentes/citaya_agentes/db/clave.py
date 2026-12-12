"""Comando `poetry run clave-agente` (T-070, D-019): pone la contraseña de agente_lectura.

Lo corre solo el dueño del proyecto (00 v2). Se conecta a Supabase LOCAL con
la conexión de administrador de `npx supabase status -o env` (**provisional**)
y pide la contraseña por la terminal, sin mostrarla.

La contraseña no viaja al servidor: se convierte aquí en un verificador
SCRAM-SHA-256 (libpq, PQencryptPasswordConn) y solo ese verificador va en el
`alter role`. Así no aparece ni en los registros de PostgreSQL.
No escribe agentes/.env: eso lo hace el dueño.
"""

import subprocess
import sys
from getpass import getpass
from pathlib import Path

import psycopg
from psycopg import sql

from citaya_agentes.db.conexion import BaseNoLocal, exigir_local

RAIZ = Path(__file__).resolve().parents[3]
ROL = "agente_lectura"
LARGO_MINIMO = 12  # **provisional**


def url_admin_local() -> str | None:
    """DB_URL de `npx supabase status -o env`, o None si Supabase local no responde."""
    try:
        salida = subprocess.run(
            ["npx", "supabase", "status", "-o", "env"],
            cwd=RAIZ,
            capture_output=True,
            text=True,
            timeout=60,
        ).stdout
    except (OSError, subprocess.TimeoutExpired):
        return None
    for linea in salida.splitlines():
        if linea.startswith("DB_URL="):
            return linea.split("=", 1)[1].strip().strip('"')
    return None


def sentencia_alter_role(conexion: psycopg.Connection, clave: str) -> sql.Composed:
    verificador = conexion.pgconn.encrypt_password(clave.encode(), ROL.encode(), b"scram-sha-256")
    return sql.SQL("alter role {} password {}").format(sql.Identifier(ROL), sql.Literal(verificador.decode()))


def poner_clave(conexion: psycopg.Connection, clave: str) -> None:
    conexion.execute(sentencia_alter_role(conexion, clave))


def confirmar(conexion: psycopg.Connection) -> None:
    conexion.commit()


def main() -> int:
    url = url_admin_local()
    if url is None:
        print("Supabase local no responde. Enciéndelo con: npx supabase start", file=sys.stderr)
        return 1
    try:
        exigir_local(url)
    except BaseNoLocal as error:
        print(error, file=sys.stderr)
        return 1

    clave = getpass(f"Contraseña nueva para {ROL} (no se muestra): ")
    repetida = getpass("Repítela: ")
    if clave != repetida:
        print("Las contraseñas no coinciden. No se cambió nada.", file=sys.stderr)
        return 1
    if len(clave) < LARGO_MINIMO:
        print(f"La contraseña debe tener al menos {LARGO_MINIMO} caracteres. No se cambió nada.", file=sys.stderr)
        return 1

    conexion = psycopg.connect(url)
    try:
        poner_clave(conexion, clave)
        confirmar(conexion)
    finally:
        conexion.close()  # sin confirmar, close() deshace

    print(f"Listo: {ROL} ya tiene contraseña en Supabase local.")
    print("Ahora escribe tú, en agentes/.env (no se sube):")
    print(f"CITAYA_AGENTE_DB_URL=postgresql://{ROL}:<tu-contraseña>@127.0.0.1:54322/postgres")
    return 0


if __name__ == "__main__":
    sys.exit(main())
