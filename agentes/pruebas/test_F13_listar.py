"""T-065 (F-13, D-016): herramienta listar_archivos de citaya-archivos."""

import tempfile
import unittest
from pathlib import Path

from citaya_agentes.archivos.herramientas import (
    NO_ES_CARPETA,
    NO_EXISTE,
    ErrorArchivos,
    listar_archivos,
)
from citaya_agentes.comun.rutas import FUERA_DEL_REPOSITORIO, RUTA_BLOQUEADA


class TestF13ListarRepositorio(unittest.TestCase):
    """Contra el repositorio real: solo lista nombres, no abre ningún archivo."""

    def test_F13_listar_raiz(self):
        entradas = listar_archivos(".")
        self.assertIn("src/", entradas)
        self.assertIn("speckit/", entradas)
        for oculto in (".env.local", ".git/", ".git", "node_modules/", "node_modules"):
            with self.subTest(oculto=oculto):
                self.assertNotIn(oculto, entradas)

    def test_F13_rutas_desde_la_raiz(self):
        self.assertIn("speckit/docs/", listar_archivos("speckit"))
        self.assertIn("speckit/docs/03-reglas-de-negocio.md", listar_archivos("speckit/docs"))

    def test_F13_fuera_del_repositorio(self):
        for carpeta in ("..", "/etc", "src/../.."):
            with self.subTest(carpeta=carpeta), self.assertRaises(ErrorArchivos) as error:
                listar_archivos(carpeta)
            self.assertEqual(error.exception.codigo, FUERA_DEL_REPOSITORIO)

    def test_F13_carpeta_bloqueada(self):
        for carpeta in (".git", "node_modules", "agentes/.venv"):
            with self.subTest(carpeta=carpeta), self.assertRaises(ErrorArchivos) as error:
                listar_archivos(carpeta)
            self.assertEqual(error.exception.codigo, RUTA_BLOQUEADA)


class TestF13ListarTemporal(unittest.TestCase):
    """En una carpeta temporal, para tener seguro cada caso."""

    def setUp(self):
        self._temporal = tempfile.TemporaryDirectory()
        self.raiz = Path(self._temporal.name)
        for archivo in (".env.local", ".env.example", "llave.pem", "leeme.md", "src/app.ts", ".git/config"):
            ruta = self.raiz / archivo
            ruta.parent.mkdir(parents=True, exist_ok=True)
            ruta.write_text("ficticio\n", encoding="utf-8")
        (self.raiz / "atajo.md").symlink_to(".env.local")
        (self.raiz / "hosts").symlink_to("/etc/hosts")

    def tearDown(self):
        self._temporal.cleanup()

    def test_F13_oculta_lo_bloqueado(self):
        self.assertEqual(
            listar_archivos(".", self.raiz),
            [".env.example", "leeme.md", "src/"],
        )

    def test_F13_listar_subcarpeta(self):
        self.assertEqual(listar_archivos("src", self.raiz), ["src/app.ts"])

    def test_F13_no_existe(self):
        with self.assertRaises(ErrorArchivos) as error:
            listar_archivos("no-hay", self.raiz)
        self.assertEqual(error.exception.codigo, NO_EXISTE)

    def test_F13_no_es_carpeta(self):
        with self.assertRaises(ErrorArchivos) as error:
            listar_archivos("leeme.md", self.raiz)
        self.assertEqual(error.exception.codigo, NO_ES_CARPETA)

    def test_F13_el_error_es_solo_el_codigo(self):
        with self.assertRaises(ErrorArchivos) as error:
            listar_archivos("..", self.raiz)
        self.assertEqual(str(error.exception), FUERA_DEL_REPOSITORIO)


if __name__ == "__main__":
    unittest.main()
