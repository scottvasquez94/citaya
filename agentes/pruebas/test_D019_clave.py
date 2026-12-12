"""T-070 (D-019, principio 8): comando clave-agente.

Ninguna prueba deja una contraseña puesta: el `alter role` real se ejecuta
dentro de una transacción que se deshace (00 v2: solo el dueño la pone; H-12).
"""

import contextlib
import io
import unittest
from importlib.metadata import entry_points
from unittest import mock

import psycopg
from ayuda_db import PruebaDeBase, url_admin

from citaya_agentes.db import clave
from citaya_agentes.db.conexion import BASE_NO_LOCAL, BaseNoLocal, exigir_local

CLAVE = "clave-ficticia"
URL_NUBE = "postgresql://postgres:clave-ficticia@db.ejemplo.supabase.co:5432/postgres"


def correr_main(url: str, respuestas: list[str]) -> tuple[int, str]:
    """Corre clave.main() con la URL y las respuestas de getpass dadas."""
    salida = io.StringIO()
    with (
        mock.patch.object(clave, "url_admin_local", return_value=url),
        mock.patch.object(clave, "getpass", side_effect=respuestas),
        contextlib.redirect_stdout(salida),
        contextlib.redirect_stderr(salida),
    ):
        codigo = clave.main()
    return codigo, salida.getvalue()


class TestD019ExigirLocal(unittest.TestCase):
    def test_principio8_solo_local(self):
        for url in (
            "postgresql://agente_lectura@127.0.0.1:54322/postgres",
            "postgresql://agente_lectura@localhost:54322/postgres",
        ):
            with self.subTest(url=url):
                exigir_local(url)

    def test_principio8_rechaza_otros_hosts(self):
        for url in (
            URL_NUBE,
            "postgresql://x@127.0.0.1.ejemplo.com:5432/postgres",
            "postgresql://x@10.0.0.5:5432/postgres",
            "postgresql:///postgres",  # sin host: socket, no se sabe dónde
            "no es una url",
        ):
            with self.subTest(url=url), self.assertRaises(BaseNoLocal) as error:
                exigir_local(url)
            self.assertEqual(error.exception.codigo, BASE_NO_LOCAL)
            self.assertNotIn("clave-ficticia", str(error.exception))
            self.assertNotIn("ejemplo", str(error.exception))


class TestD019ClaveAgente(unittest.TestCase):
    def test_D019_comando_clave_agente(self):
        (comando,) = [e for e in entry_points(group="console_scripts") if e.name == "clave-agente"]
        self.assertEqual(comando.value, "citaya_agentes.db.clave:main")

    def test_principio8_nube_sin_conectarse(self):
        with mock.patch.object(psycopg, "connect", side_effect=AssertionError("no debía conectarse")):
            codigo, salida = correr_main(URL_NUBE, [CLAVE, CLAVE])
        self.assertNotEqual(codigo, 0)
        self.assertIn(BASE_NO_LOCAL, salida)
        self.assertNotIn(CLAVE, salida)

    def test_D019_sin_supabase_local(self):
        codigo, salida = correr_main(None, [])
        self.assertNotEqual(codigo, 0)
        self.assertIn("npx supabase start", salida)

    def test_D019_claves_distintas_no_cambia_nada(self):
        with mock.patch.object(psycopg, "connect", side_effect=AssertionError("no debía conectarse")):
            codigo, salida = correr_main("postgresql://postgres@127.0.0.1:54322/postgres", [CLAVE, "otra-ficticia"])
        self.assertNotEqual(codigo, 0)
        self.assertNotIn(CLAVE, salida)

    def test_D019_clave_corta_no_cambia_nada(self):
        with mock.patch.object(psycopg, "connect", side_effect=AssertionError("no debía conectarse")):
            codigo, _ = correr_main("postgresql://postgres@127.0.0.1:54322/postgres", ["corta", "corta"])
        self.assertNotEqual(codigo, 0)


class TestD019ClaveEnLaBase(PruebaDeBase):
    def test_H12_agente_no_inicia_sesion_antes(self):
        # Si entra sin contraseña o con una ficticia, se revisa D-019 antes de seguir.
        for url in (
            "postgresql://agente_lectura@127.0.0.1:54322/postgres",
            f"postgresql://agente_lectura:{CLAVE}@127.0.0.1:54322/postgres",
        ):
            with self.subTest(url=url.replace(CLAVE, "***")), self.assertRaises(psycopg.OperationalError):
                psycopg.connect(url, connect_timeout=5).close()

    def test_D019_la_clave_no_viaja_en_texto_plano(self):
        sentencia = clave.sentencia_alter_role(self.conexion, CLAVE)
        texto = sentencia.as_string(self.conexion)
        self.assertNotIn(CLAVE, texto)
        self.assertIn("SCRAM-SHA-256$", texto)
        self.assertTrue(texto.startswith('alter role "agente_lectura" password '), texto[:40])

    def test_D019_alter_role_funciona_y_se_deshace(self):
        clave.poner_clave(self.conexion, CLAVE)  # dentro de la transacción de la prueba
        # tearDown hace rollback: el rol sigue sin contraseña.

    def test_D019_main_de_punta_a_punta_sin_guardar(self):
        """main() con la base local real; commit se cambia por rollback."""
        deshacer = mock.patch.object(clave, "confirmar", side_effect=lambda conexion: conexion.rollback())
        with deshacer as confirmar:
            codigo, salida = correr_main(url_admin(), [CLAVE, CLAVE])
        confirmar.assert_called_once()
        self.assertEqual(codigo, 0, salida)
        self.assertNotIn(CLAVE, salida)
        self.assertIn("CITAYA_AGENTE_DB_URL", salida)
        # Sigue sin poder iniciar sesión con la clave ficticia.
        with self.assertRaises(psycopg.OperationalError):
            psycopg.connect(f"postgresql://agente_lectura:{CLAVE}@127.0.0.1:54322/postgres", connect_timeout=5).close()


if __name__ == "__main__":
    unittest.main()
