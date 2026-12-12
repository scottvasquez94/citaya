"""T-061 (D-016): lista única de rutas bloqueadas y ruta_permitida."""

import unittest
from pathlib import Path

from citaya_agentes.comun.rutas import (
    FUERA_DEL_REPOSITORIO,
    PERMITIDA,
    RAIZ,
    RUTA_BLOQUEADA,
    ruta_permitida,
)


class TestD016Rutas(unittest.TestCase):
    def test_D016_raiz_es_el_repositorio(self):
        self.assertTrue((RAIZ / "speckit" / "ESTADO.md").is_file())
        self.assertTrue((RAIZ / "agentes" / "pyproject.toml").is_file())

    def test_D016_rutas_bloqueadas(self):
        for ruta in (
            ".env.local",
            "agentes/.env",
            "agentes/.env.local",  # H-07
            "llave.pem",
            "certificado.key",
            "id_rsa",
            "id_rsa.pub",
            ".git/config",
            "node_modules/next/package.json",
            ".next/server/app.js",
            ".vercel/project.json",
            "supabase/.temp/project-ref",
            "supabase/.branches/_current_branch",
            "agentes/.venv/pyvenv.cfg",
            "agentes/chroma/x",
            "agentes/auditoria/consultas.jsonl",
            # Ajustes personales de Claude Code (no se suben; 2026-12-12).
            ".claude/settings.local.json",
            # Mayúsculas: el disco de macOS no las distingue.
            ".ENV.local",
            "LLAVE.PEM",
            # Dentro de otras carpetas también.
            "src/.env",
            "agentes/node_modules/x",
            # Rutas que entran y salen, pero terminan en algo bloqueado.
            "src/../.env.local",
        ):
            with self.subTest(ruta=ruta):
                self.assertEqual(ruta_permitida(ruta), RUTA_BLOQUEADA)

    def test_D016_fuera_del_repositorio(self):
        for ruta in ("../otra/carpeta", "..", "/etc/hosts", "src/../../x"):
            with self.subTest(ruta=ruta):
                self.assertEqual(ruta_permitida(ruta), FUERA_DEL_REPOSITORIO)

    def test_D016_rutas_permitidas(self):
        for ruta in (
            "src/citas/reglas.ts",
            ".env.example",
            "agentes/.env.example",  # H-07
            "speckit/docs/03-reglas-de-negocio.md",
            ".",
            "",
            "agentes/citaya_agentes/comun/rutas.py",
            str(RAIZ / "package.json"),  # absoluta, dentro del repositorio
        ):
            with self.subTest(ruta=ruta):
                self.assertEqual(ruta_permitida(ruta), PERMITIDA)

    def test_D016_acepta_path(self):
        self.assertEqual(ruta_permitida(Path(".env.local")), RUTA_BLOQUEADA)
        self.assertEqual(ruta_permitida(Path("src")), PERMITIDA)


if __name__ == "__main__":
    unittest.main()
