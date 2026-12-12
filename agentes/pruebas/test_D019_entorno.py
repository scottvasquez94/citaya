"""T-063 (D-019): lector propio de agentes/.env, sin python-dotenv.

Ninguna prueba usa el agentes/.env real: cada una crea un archivo temporal
con valores ficticios (reglas de la v2 en 08).
"""

import ast
import sys
import tempfile
import unittest
from pathlib import Path

from citaya_agentes.comun.entorno import ARCHIVO_ENV, FaltaVariable, leer_variable

URL = "postgresql://agente_lectura:clave-ficticia@127.0.0.1:54322/postgres"


class TestD019Entorno(unittest.TestCase):
    def setUp(self):
        self._temporal = tempfile.TemporaryDirectory()
        self.archivo = Path(self._temporal.name) / ".env"

    def tearDown(self):
        self._temporal.cleanup()

    def escribir(self, texto: str) -> None:
        self.archivo.write_text(texto, encoding="utf-8")

    def assertFaltaSinValores(self, nombre: str = "CITAYA_AGENTE_DB_URL") -> None:
        with self.assertRaises(FaltaVariable) as error:
            leer_variable(nombre, self.archivo)
        mensaje = str(error.exception)
        self.assertIn(f"Falta {nombre}", mensaje)
        self.assertNotIn("clave-ficticia", mensaje)
        self.assertNotIn("agente_lectura", mensaje)

    def test_D019_archivo_por_defecto(self):
        self.assertEqual(ARCHIVO_ENV.parent.name, "agentes")
        self.assertEqual(ARCHIVO_ENV.name, ".env")

    def test_D019_lee_la_url(self):
        self.escribir(f"CITAYA_AGENTE_DB_URL={URL}\n")
        self.assertEqual(leer_variable("CITAYA_AGENTE_DB_URL", self.archivo), URL)

    def test_D019_ignora_comentarios_y_lineas_vacias(self):
        self.escribir(
            "# Conexión local\n"
            "\n"
            "   \n"
            "# CITAYA_AGENTE_DB_URL=postgresql://otra\n"
            f"  CITAYA_AGENTE_DB_URL = {URL}  \n"
        )
        self.assertEqual(leer_variable("CITAYA_AGENTE_DB_URL", self.archivo), URL)

    def test_D019_quita_comillas(self):
        self.escribir(f'CITAYA_AGENTE_DB_URL="{URL}"\n')
        self.assertEqual(leer_variable("CITAYA_AGENTE_DB_URL", self.archivo), URL)

    def test_D019_valor_con_igual(self):
        url = URL + "?options=-c%20x=1"
        self.escribir(f"CITAYA_AGENTE_DB_URL={url}\n")
        self.assertEqual(leer_variable("CITAYA_AGENTE_DB_URL", self.archivo), url)

    def test_D019_falta_la_variable(self):
        self.escribir(f"OTRA_URL={URL}\n")
        self.assertFaltaSinValores()

    def test_D019_valor_vacio_es_falta(self):
        # Así viene agentes/.env.example: el nombre sin valor.
        self.escribir("CITAYA_AGENTE_DB_URL=\n")
        self.assertFaltaSinValores()

    def test_D019_no_existe_el_archivo(self):
        self.assertFaltaSinValores()

    def test_D019_linea_sin_igual_no_muestra_la_linea(self):
        self.escribir(f"{URL}\nCITAYA_AGENTE_DB_URL={URL}\n")
        with self.assertRaises(ValueError) as error:
            leer_variable("CITAYA_AGENTE_DB_URL", self.archivo)
        mensaje = str(error.exception)
        self.assertIn("línea 1", mensaje)
        self.assertNotIn("clave-ficticia", mensaje)

    def test_D019_no_usa_python_dotenv(self):
        # 07 v2: `comun` usa solo la biblioteca estándar.
        codigo = Path(__file__).resolve().parents[1] / "citaya_agentes" / "comun" / "entorno.py"
        arbol = ast.parse(codigo.read_text(encoding="utf-8"))
        modulos = set()
        for nodo in ast.walk(arbol):
            if isinstance(nodo, ast.Import):
                modulos.update(a.name.split(".")[0] for a in nodo.names)
            elif isinstance(nodo, ast.ImportFrom) and nodo.module:
                modulos.add(nodo.module.split(".")[0])
        self.assertNotIn("dotenv", modulos)
        self.assertTrue(modulos <= sys.stdlib_module_names, modulos - sys.stdlib_module_names)


if __name__ == "__main__":
    unittest.main()
