"""T-062 (D-016): ruta_permitida sigue los enlaces simbólicos y revisa el destino."""

import tempfile
import unittest
from pathlib import Path

from citaya_agentes.comun.rutas import (
    FUERA_DEL_REPOSITORIO,
    PERMITIDA,
    RUTA_BLOQUEADA,
    ruta_permitida,
)


class TestD016Enlaces(unittest.TestCase):
    def setUp(self):
        self._temporal = tempfile.TemporaryDirectory()
        # En macOS /var es un enlace a /private/var: se resuelve también la raíz.
        self.raiz = Path(self._temporal.name)
        (self.raiz / ".env.local").write_text("CLAVE=clave-ficticia\n", encoding="utf-8")
        (self.raiz / "leeme.md").write_text("texto\n", encoding="utf-8")
        (self.raiz / ".git").mkdir()
        (self.raiz / ".git" / "config").write_text("[core]\n", encoding="utf-8")

    def tearDown(self):
        self._temporal.cleanup()

    def enlace(self, nombre: str, destino: str | Path) -> None:
        (self.raiz / nombre).symlink_to(destino)

    def test_D016_enlace_a_env_local_bloqueado(self):
        self.enlace("notas.md", ".env.local")
        self.assertEqual(ruta_permitida("notas.md", self.raiz), RUTA_BLOQUEADA)

    def test_D016_enlace_fuera_del_repositorio(self):
        self.enlace("hosts.md", "/etc/hosts")
        self.assertEqual(ruta_permitida("hosts.md", self.raiz), FUERA_DEL_REPOSITORIO)

    def test_D016_enlace_a_carpeta_bloqueada(self):
        self.enlace("documentos", ".git")
        self.assertEqual(ruta_permitida("documentos/config", self.raiz), RUTA_BLOQUEADA)

    def test_D016_cadena_de_enlaces(self):
        self.enlace("paso1.md", "paso2.md")
        self.enlace("paso2.md", ".env.local")
        self.assertEqual(ruta_permitida("paso1.md", self.raiz), RUTA_BLOQUEADA)

    def test_D016_enlace_a_archivo_permitido(self):
        self.enlace("atajo.md", "leeme.md")
        self.assertEqual(ruta_permitida("atajo.md", self.raiz), PERMITIDA)


if __name__ == "__main__":
    unittest.main()
