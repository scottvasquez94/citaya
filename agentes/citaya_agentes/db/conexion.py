"""Conexión a la base para citaya-db y clave-agente (D-019, principio 8).

Solo la base LOCAL y solo como agente_lectura: si no, se niega antes de
intentar conectarse. Los mensajes nunca muestran la URL (lleva la clave).
"""

from pathlib import Path
from urllib.parse import urlsplit

import psycopg

from citaya_agentes.comun.entorno import ARCHIVO_ENV, leer_variable

BASE_NO_LOCAL = "BASE_NO_LOCAL"
ROL_INCORRECTO = "ROL_INCORRECTO"
CONEXION_FALLIDA = "CONEXION_FALLIDA"

HOSTS_LOCALES = ("localhost", "127.0.0.1")
ROL_AGENTE = "agente_lectura"
VARIABLE = "CITAYA_AGENTE_DB_URL"


class ErrorConexion(Exception):
    """Error al conectar. El mensaje es el código y una explicación, sin la URL."""

    def __init__(self, codigo: str, explicacion: str):
        super().__init__(f"{codigo}: {explicacion}")
        self.codigo = codigo


class BaseNoLocal(ErrorConexion):
    def __init__(self):
        super().__init__(BASE_NO_LOCAL, "citaya-db solo se conecta a Supabase local (localhost o 127.0.0.1).")


def _partes(url: str):
    try:
        partes = urlsplit(url)
        return partes.hostname, partes.username
    except ValueError:
        return None, None


def exigir_local(url: str) -> None:
    """Lanza BaseNoLocal si la URL no apunta a localhost o 127.0.0.1."""
    host, _ = _partes(url)
    if host not in HOSTS_LOCALES:
        raise BaseNoLocal()


def conectar(archivo: Path = ARCHIVO_ENV) -> psycopg.Connection:
    """Conexión de citaya-db: lee CITAYA_AGENTE_DB_URL de agentes/.env (T-063).

    Se niega sin conectarse si el host no es local (BASE_NO_LOCAL) o si el
    usuario no es agente_lectura (ROL_INCORRECTO: con la conexión de
    administrador el MCP tendría todos los permisos).
    """
    url = leer_variable(VARIABLE, archivo)
    exigir_local(url)
    _, usuario = _partes(url)
    if usuario != ROL_AGENTE:
        raise ErrorConexion(ROL_INCORRECTO, f"{VARIABLE} debe usar el rol {ROL_AGENTE}.")
    try:
        conexion = psycopg.connect(url, connect_timeout=5, application_name="citaya-db")
    except psycopg.Error:
        # El mensaje de psycopg puede incluir el host o el usuario: no se muestra.
        raise ErrorConexion(
            CONEXION_FALLIDA,
            f"no se pudo conectar como {ROL_AGENTE}. Revisa que Supabase local esté encendido "
            "y que el dueño haya corrido `poetry -C agentes run clave-agente`.",
        ) from None
    # Segunda revisión, ya conectado.
    if conexion.execute("select current_user").fetchone()[0] != ROL_AGENTE:
        conexion.close()
        raise ErrorConexion(ROL_INCORRECTO, f"la conexión no es del rol {ROL_AGENTE}.")
    conexion.rollback()
    return conexion
