"""T-072 (D-019, principio 8): conectar() de citaya-db.

Usa archivos de entorno temporales con valores ficticios, nunca agentes/.env.
"""

import tempfile
import unittest
from pathlib import Path
from unittest import mock

import psycopg
from ayuda_db import PruebaDeBase

from citaya_agentes.comun.entorno import FaltaVariable
from citaya_agentes.db.conexion import (
    BASE_NO_LOCAL,
    CONEXION_FALLIDA,
    ROL_INCORRECTO,
    ErrorConexion,
    conectar,
)

CLAVE = "clave-ficticia"


class ConArchivo(unittest.TestCase):
    def setUp(self):
        self._temporal = tempfile.TemporaryDirectory()
        self.archivo = Path(self._temporal.name) / ".env"

    def tearDown(self):
        self._temporal.cleanup()

    def conectar_con(self, url: str):
        self.archivo.write_text(f"CITAYA_AGENTE_DB_URL={url}\n", encoding="utf-8")
        return conectar(self.archivo)

    def assertCodigoSinConectar(self, url: str, codigo: str) -> None:
        with (
            mock.patch.object(psycopg, "connect", side_effect=AssertionError("no debía conectarse")),
            self.assertRaises(ErrorConexion) as error,
        ):
            self.conectar_con(url)
        self.assertEqual(error.exception.codigo, codigo)
        mensaje = str(error.exception)
        self.assertNotIn(CLAVE, mensaje)
        self.assertNotIn("postgresql://", mensaje)
        self.assertNotIn("ejemplo", mensaje)


class TestD019Conectar(ConArchivo):
    def test_principio8_nube_sin_conectarse(self):
        self.assertCodigoSinConectar("postgresql://agente_lectura@db.ejemplo.supabase.co:5432/postgres", BASE_NO_LOCAL)
        self.assertCodigoSinConectar(f"postgresql://agente_lectura:{CLAVE}@db.ejemplo.supabase.co:5432/postgres", BASE_NO_LOCAL)

    def test_D019_solo_con_agente_lectura(self):
        # Si alguien pone la conexión de administrador, el MCP no se conecta.
        self.assertCodigoSinConectar(f"postgresql://postgres:{CLAVE}@127.0.0.1:54322/postgres", ROL_INCORRECTO)
        self.assertCodigoSinConectar("postgresql://127.0.0.1:54322/postgres", ROL_INCORRECTO)

    def test_D019_sin_archivo(self):
        with self.assertRaises(FaltaVariable):
            conectar(self.archivo)


class TestD019ConectarLocal(ConArchivo, PruebaDeBase):
    def setUp(self):
        ConArchivo.setUp(self)

    def tearDown(self):
        ConArchivo.tearDown(self)

    def test_D019_intenta_la_base_local(self):
        # Con la clave ficticia la base local responde "clave incorrecta": llegó
        # a conectarse. El error no muestra la URL ni la clave.
        with self.assertRaises(ErrorConexion) as error:
            self.conectar_con(f"postgresql://agente_lectura:{CLAVE}@127.0.0.1:54322/postgres")
        self.assertEqual(error.exception.codigo, CONEXION_FALLIDA)
        self.assertNotIn(CLAVE, str(error.exception))
        self.assertNotIn("postgresql://", str(error.exception))


if __name__ == "__main__":
    unittest.main()
