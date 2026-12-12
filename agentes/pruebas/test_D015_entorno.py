"""T-060 (D-015, D-020, D-021): entorno de agentes/ y lo que no se sube."""

import importlib
import subprocess
import sys
import unittest
from pathlib import Path

AGENTES = Path(__file__).resolve().parents[1]
RAIZ = AGENTES.parent


def ignorado(ruta: str) -> bool:
    """True si git ignora la ruta (no hace falta que exista)."""
    resultado = subprocess.run(
        ["git", "check-ignore", "-q", "--no-index", ruta],
        cwd=RAIZ,
        capture_output=True,
    )
    return resultado.returncode == 0


class TestD015Entorno(unittest.TestCase):
    def test_D015_python_312(self):
        self.assertEqual(sys.version_info[:2], (3, 12))

    def test_D015_dependencias_se_importan(self):
        for modulo in ("mcp", "chromadb", "psycopg", "citaya_agentes"):
            with self.subTest(modulo=modulo):
                importlib.import_module(modulo)

    def test_D019_env_example_sin_valor(self):
        lineas = (AGENTES / ".env.example").read_text(encoding="utf-8").splitlines()
        variables = [l for l in lineas if l.strip() and not l.lstrip().startswith("#")]
        self.assertIn("CITAYA_AGENTE_DB_URL=", variables)
        self.assertEqual(len(variables), 1)

    def test_D020_D021_carpetas_ignoradas(self):
        for ruta in (
            "agentes/.venv/x",
            "agentes/chroma/x",
            "agentes/auditoria/consultas.jsonl",
            "agentes/.env",
            "agentes/.env.local",
        ):
            with self.subTest(ruta=ruta):
                self.assertTrue(ignorado(ruta), f"{ruta} debería ignorarse")

    def test_D019_env_example_se_sube(self):
        self.assertFalse(ignorado("agentes/.env.example"))


if __name__ == "__main__":
    unittest.main()
