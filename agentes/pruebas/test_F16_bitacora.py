"""T-085 (F-16): la bitácora y AGENTS.md no tienen secretos ni datos personales."""

import re
import unittest

from citaya_agentes.comun.rutas import RAIZ

ARCHIVOS = ("docs/bitacora.md", "AGENTS.md")
SECRETOS = {
    "llave de Supabase": re.compile(r"sb_(secret|publishable)_[A-Za-z0-9]"),
    "JWT": re.compile(r"eyJ[A-Za-z0-9_-]{20,}\."),
    "URL con contraseña": re.compile(r"postgres(?:ql)?://[^\s:/@]+:(?!clave-ficticia@)[^\s@<*]+@"),
    "contraseña escrita": re.compile(r"(?i)(password|contraseña)\s*[=:]\s*['\"]?[^\s'\"<]{6,}"),
    "llave privada": re.compile(r"-----BEGIN [A-Z ]*PRIVATE KEY-----"),
}
CORREO = re.compile(r"[\w.+-]+@[\w-]+(?:\.[\w-]+)+")
DOCUMENTO = re.compile(r"(?<![\w.-])\d{8,12}(?![\w.-])")  # DNI (8) o un CE con números


class TestF16SinSecretos(unittest.TestCase):
    def leer(self, archivo: str) -> str:
        return (RAIZ / archivo).read_text(encoding="utf-8")

    def test_F16_la_bitacora_existe(self):
        texto = self.leer("docs/bitacora.md")
        self.assertIn("# Bitácora del módulo 2", texto)
        self.assertIn("evaluar", texto)

    def test_F16_sin_secretos(self):
        for archivo in ARCHIVOS:
            texto = self.leer(archivo)
            for nombre, patron in SECRETOS.items():
                with self.subTest(archivo=archivo, secreto=nombre):
                    self.assertIsNone(patron.search(texto))

    def test_principio5_correos_ficticios(self):
        for archivo in ARCHIVOS:
            for correo in CORREO.findall(self.leer(archivo)):
                with self.subTest(archivo=archivo, correo=correo):
                    self.assertTrue(correo.endswith("@ejemplo.com"))

    def test_principio5_documentos_ficticios(self):
        for archivo in ARCHIVOS:
            for numero in DOCUMENTO.findall(self.leer(archivo)):
                with self.subTest(archivo=archivo, numero=numero):
                    # 900000000 es el teléfono ficticio de la demo (principio 5).
                    self.assertTrue(numero.startswith("0000") or numero == "900000000")

    def test_F16_la_revision_detecta(self):
        """Los patrones de verdad encuentran cada caso."""
        self.assertIsNotNone(SECRETOS["URL con contraseña"].search("postgresql://agente_lectura:Otra1234@127.0.0.1"))
        self.assertIsNone(SECRETOS["URL con contraseña"].search("postgresql://agente_lectura:<tu-contraseña>@127.0.0.1"))
        self.assertIsNotNone(SECRETOS["contraseña escrita"].search("password = 'Secreta123'"))
        self.assertEqual(CORREO.findall("ana@gmail.com y luis@ejemplo.com"), ["ana@gmail.com", "luis@ejemplo.com"])
        self.assertEqual(DOCUMENTO.findall("DNI 45678912, CE 00001234, 20261212145553_x.sql"), ["45678912", "00001234"])


if __name__ == "__main__":
    unittest.main()
