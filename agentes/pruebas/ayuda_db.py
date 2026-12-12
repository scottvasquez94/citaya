"""Ayuda para las pruebas de base de datos (fase 10 en adelante).

Reglas de la v2 (08): las pruebas corren contra Supabase LOCAL. La conexión
de administrador se toma al correr de `npx supabase status -o env` y no se
escribe en ningún archivo. Si Supabase local no está encendido, las pruebas
se saltan y lo dicen. Ninguna usa agentes/.env.
"""

import functools
import subprocess
import unittest
from pathlib import Path
from urllib.parse import urlsplit

import psycopg

RAIZ = Path(__file__).resolve().parents[2]
SIN_SUPABASE = "Supabase local no está encendido (npx supabase start): se saltan las pruebas de base de datos."


@functools.cache
def url_admin() -> str | None:
    """URL de administrador de Supabase local, o None si no está encendido."""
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
            url = linea.split("=", 1)[1].strip().strip('"')
            # Solo la base local (principio 8): nunca la de la nube.
            if urlsplit(url).hostname in ("127.0.0.1", "localhost"):
                return url
    return None


class PruebaDeBase(unittest.TestCase):
    """Cada prueba abre una conexión de administrador y la deshace al terminar."""

    @classmethod
    def setUpClass(cls):
        if url_admin() is None:
            raise unittest.SkipTest(SIN_SUPABASE)

    def setUp(self):
        self.conexion = psycopg.connect(url_admin())

    def tearDown(self):
        self.conexion.rollback()
        self.conexion.close()

    def uno(self, sql: str, parametros=None):
        return self.conexion.execute(sql, parametros).fetchone()[0]

    def como_agente(self, emular_inicio_de_sesion: bool = True) -> None:
        """Pasa a agente_lectura dentro de la transacción de la prueba.

        `postgres` no es superusuario en Supabase: para usar `set role` necesita
        ser miembro del rol. El permiso se da aquí y se deshace con la prueba.
        Los ajustes del rol (`alter role ... set`) solo se aplican al iniciar
        sesión, no con `set role`; si se pide, se aplican igual que al iniciar.
        """
        self.conexion.execute("grant agente_lectura to current_user")
        self.conexion.execute("set role agente_lectura")
        if emular_inicio_de_sesion:
            for ajuste in self.ajustes_del_rol():
                nombre, valor = ajuste.split("=", 1)
                self.conexion.execute("select set_config(%s, %s, true)", (nombre, valor))

    def ajustes_del_rol(self) -> list[str]:
        fila = self.conexion.execute(
            "select setconfig from pg_db_role_setting s join pg_roles r on r.oid = s.setrole"
            " where r.rolname = 'agente_lectura' and s.setdatabase = 0"
        ).fetchone()
        return fila[0] if fila else []

    def assertSqlstate(self, sql: str, codigo: str) -> None:
        self.conexion.execute("savepoint antes")
        with self.assertRaises(psycopg.Error) as error:
            self.conexion.execute(sql)
        self.conexion.execute("rollback to savepoint antes")
        self.assertEqual(error.exception.sqlstate, codigo, str(error.exception))
