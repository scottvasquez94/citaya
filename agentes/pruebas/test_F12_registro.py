"""T-081 y T-082 (F-12, D-014, D-015): registro de los 3 servidores MCP.

Solo el comando `poetry -C agentes run …`, por stdio, sin secretos (Q-038).
"""

import json
import re
import tomllib
import unittest

from citaya_agentes.comun.rutas import RAIZ

SERVIDORES = {"citaya-archivos", "citaya-db", "citaya-contexto"}


def leer_json(ruta: str) -> dict:
    return json.loads((RAIZ / ruta).read_text(encoding="utf-8"))


class RevisarServidores:
    def revisar(self, servidores: dict, archivo: str) -> None:
        self.assertEqual(set(servidores), SERVIDORES, archivo)
        for nombre, servidor in servidores.items():
            with self.subTest(archivo=archivo, servidor=nombre):
                self.assertEqual(servidor["command"], "poetry")
                self.assertEqual(servidor["args"], ["-C", "agentes", "run", nombre])
                # Sin variables con valores: la conexión sale de agentes/.env (D-019).
                self.assertFalse(servidor.get("env"))
                # Solo stdio: nada de URL ni puertos (D-015).
                for clave in ("url", "httpUrl", "serverUrl", "port"):
                    self.assertNotIn(clave, servidor)
                self.assertIn(servidor.get("type", "stdio"), ("stdio",))
        texto = (RAIZ / archivo).read_text(encoding="utf-8")
        self.assertIsNone(re.search(r"postgres(ql)?://|sb_secret|sb_publishable|https?://", texto), archivo)


class TestF12Registro(unittest.TestCase, RevisarServidores):
    def test_F12_mcp_json_de_claude_code(self):
        self.revisar(leer_json(".mcp.json")["mcpServers"], ".mcp.json")

    def test_D014_gemini_lee_agents(self):
        configuracion = leer_json(".gemini/settings.json")
        self.assertEqual(configuracion["contextFileName"], "AGENTS.md")
        self.revisar(configuracion["mcpServers"], ".gemini/settings.json")

    def test_F12_codex(self):
        configuracion = tomllib.loads((RAIZ / ".codex" / "config.toml").read_text(encoding="utf-8"))
        self.revisar(configuracion["mcp_servers"], ".codex/config.toml")

    def test_D014_agents_trae_el_bloque_de_codex(self):
        # Si Codex solo lee la configuración del usuario, el dueño copia este bloque.
        agents = (RAIZ / "AGENTS.md").read_text(encoding="utf-8")
        bloque = (RAIZ / ".codex" / "config.toml").read_text(encoding="utf-8").strip()
        self.assertIn(bloque, agents)


if __name__ == "__main__":
    unittest.main()
