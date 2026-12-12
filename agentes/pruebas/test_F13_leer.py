"""T-066 (F-13, D-016): herramienta leer_archivo de citaya-archivos."""

import os
import tempfile
import unittest
from pathlib import Path

from citaya_agentes.archivos.herramientas import (
    ARCHIVO_BINARIO,
    ARCHIVO_GRANDE,
    LIMITE_BYTES,
    NO_ES_ARCHIVO,
    NO_EXISTE,
    ErrorArchivos,
    leer_archivo,
)
from citaya_agentes.comun.rutas import FUERA_DEL_REPOSITORIO, RUTA_BLOQUEADA

PNG = b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01"


class TestF13LeerRepositorio(unittest.TestCase):
    def test_F13_lee_las_reglas(self):
        self.assertIn("RN-011", leer_archivo("speckit/docs/03-reglas-de-negocio.md"))


class TestF13LeerTemporal(unittest.TestCase):
    def setUp(self):
        self._temporal = tempfile.TemporaryDirectory()
        self.raiz = Path(self._temporal.name)

    def tearDown(self):
        env = self.raiz / ".env.local"
        if env.exists():
            env.chmod(0o600)
        self._temporal.cleanup()

    def assertCodigo(self, ruta: str, codigo: str) -> None:
        with self.assertRaises(ErrorArchivos) as error:
            leer_archivo(ruta, self.raiz)
        self.assertEqual(error.exception.codigo, codigo)

    def test_F13_env_local_bloqueado_sin_abrirlo(self):
        env = self.raiz / ".env.local"
        env.write_text("CLAVE=clave-ficticia\n", encoding="utf-8")
        env.chmod(0o000)  # si se intentara abrir, daría PermissionError
        self.assertCodigo(".env.local", RUTA_BLOQUEADA)

    def test_F13_enlace_a_env_local(self):
        (self.raiz / ".env.local").write_text("CLAVE=clave-ficticia\n", encoding="utf-8")
        (self.raiz / "notas.md").symlink_to(".env.local")
        self.assertCodigo("notas.md", RUTA_BLOQUEADA)

    def test_F13_fuera_del_repositorio(self):
        self.assertCodigo("../x.md", FUERA_DEL_REPOSITORIO)
        self.assertCodigo("/etc/hosts", FUERA_DEL_REPOSITORIO)

    def test_F13_archivo_grande(self):
        (self.raiz / "grande.md").write_bytes(b"a" * 300 * 1024)
        self.assertCodigo("grande.md", ARCHIVO_GRANDE)

    def test_F13_limite_de_200_kb(self):
        self.assertEqual(LIMITE_BYTES, 200 * 1024)
        (self.raiz / "justo.md").write_bytes(b"a" * LIMITE_BYTES)
        (self.raiz / "uno-mas.md").write_bytes(b"a" * (LIMITE_BYTES + 1))
        self.assertEqual(len(leer_archivo("justo.md", self.raiz)), LIMITE_BYTES)
        self.assertCodigo("uno-mas.md", ARCHIVO_GRANDE)

    def test_F13_png_es_binario(self):
        (self.raiz / "logo.png").write_bytes(PNG)
        self.assertCodigo("logo.png", ARCHIVO_BINARIO)

    def test_F13_binario_con_nombre_de_texto(self):
        (self.raiz / "raro.md").write_bytes(PNG)
        self.assertCodigo("raro.md", ARCHIVO_BINARIO)

    def test_F13_no_existe(self):
        self.assertCodigo("no-hay.md", NO_EXISTE)

    def test_F13_carpeta_no_es_archivo(self):
        (self.raiz / "src").mkdir()
        self.assertCodigo("src", NO_ES_ARCHIVO)

    def test_F13_lee_texto_utf8(self):
        (self.raiz / "leeme.md").write_text("Atención: médico\n", encoding="utf-8")
        self.assertEqual(leer_archivo("leeme.md", self.raiz), "Atención: médico\n")

    def test_F13_no_cambia_el_archivo(self):
        archivo = self.raiz / "leeme.md"
        archivo.write_text("texto\n", encoding="utf-8")
        antes = os.stat(archivo).st_mtime_ns
        leer_archivo("leeme.md", self.raiz)
        self.assertEqual(os.stat(archivo).st_mtime_ns, antes)
        self.assertEqual(archivo.read_text(encoding="utf-8"), "texto\n")


if __name__ == "__main__":
    unittest.main()
