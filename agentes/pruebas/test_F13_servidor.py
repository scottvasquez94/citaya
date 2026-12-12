"""T-067 (F-13, D-015, principio 7): servidor citaya-archivos por stdio."""

import unittest
from importlib.metadata import entry_points

from ayuda_mcp import llamar_por_stdio, puertos_abiertos, texto

MODULO = "citaya_agentes.archivos.servidor"


class TestF13Servidor(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.nombres, cls.resultados = llamar_por_stdio(
            MODULO,
            [
                ("listar_archivos", {"carpeta": "speckit"}),
                ("leer_archivo", {"ruta": "speckit/docs/03-reglas-de-negocio.md"}),
                ("leer_archivo", {"ruta": ".env.local"}),
                ("listar_archivos", {"carpeta": ".."}),
            ],
        )

    def test_F13_solo_herramientas_de_lectura(self):
        self.assertEqual(self.nombres, {"listar_archivos", "leer_archivo"})

    def test_F13_listar_por_stdio(self):
        resultado = self.resultados[0]
        self.assertFalse(resultado.is_error)
        self.assertIn("speckit/docs/", texto(resultado))

    def test_F13_leer_por_stdio(self):
        resultado = self.resultados[1]
        self.assertFalse(resultado.is_error)
        self.assertIn("RN-011", texto(resultado))

    def test_F13_el_agente_recibe_el_codigo(self):
        bloqueado, fuera = self.resultados[2], self.resultados[3]
        self.assertTrue(bloqueado.is_error)
        self.assertTrue(texto(bloqueado).endswith("RUTA_BLOQUEADA"), texto(bloqueado))
        self.assertTrue(fuera.is_error)
        self.assertTrue(texto(fuera).endswith("FUERA_DEL_REPOSITORIO"), texto(fuera))

    def test_D015_stdio_sin_puertos(self):
        self.assertEqual(puertos_abiertos(MODULO), "")

    def test_D015_comando_citaya_archivos(self):
        (comando,) = [e for e in entry_points(group="console_scripts") if e.name == "citaya-archivos"]
        self.assertEqual(comando.value, f"{MODULO}:main")
        self.assertTrue(callable(comando.load()))


class TestF13Anotaciones(unittest.TestCase):
    def test_principio7_marcadas_de_solo_lectura(self):
        import anyio

        from citaya_agentes.archivos.servidor import servidor

        for herramienta in anyio.run(servidor.list_tools):
            with self.subTest(herramienta=herramienta.name):
                self.assertTrue(herramienta.annotations.read_only_hint)
                self.assertFalse(herramienta.annotations.destructive_hint)


if __name__ == "__main__":
    unittest.main()
