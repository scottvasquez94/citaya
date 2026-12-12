"""T-078 (F-15, principio 7): buscar_contexto y el servidor citaya-contexto."""

import tempfile
import unittest
from importlib.metadata import entry_points
from pathlib import Path

import anyio
from ayuda_mcp import llamar_por_stdio, puertos_abiertos
from test_F15_indexar import MODELO_FALSO, embeber_falso

from citaya_agentes.contexto.buscar import (
    INDICE_DESACTUALIZADO,
    INDICE_NO_EXISTE,
    N_FUERA_DE_RANGO,
    PREGUNTA_VACIA,
    TIPO_DESCONOCIDO,
    ErrorContexto,
    buscar_contexto,
)
from citaya_agentes.contexto.indice import indexar

MODULO = "citaya_agentes.contexto.servidor"
NUMEROS = "uno dos tres cuatro cinco seis siete ocho nueve diez once doce".split()


class TestF15Buscar(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls._temporal = tempfile.TemporaryDirectory()
        cls.raiz = Path(cls._temporal.name) / "repo"
        cls.indice = Path(cls._temporal.name) / "chroma"
        docs = cls.raiz / "speckit" / "docs"
        docs.mkdir(parents=True)
        (docs / "03-reglas.md").write_text(
            "# 03 · Reglas\n" + "".join(f"\n## RN-{n:03d} · Regla {n}\nTexto {n}.\n" for n in range(1, 13)),
            encoding="utf-8",
        )
        (docs / "08-backlog.md").write_text(
            "# 08 · Backlog\n## Fase\n| ID | Tarea |\n|---|---|\n" + "".join(f"| T-{n:03d} | Tarea {NUMEROS[n - 1]} |\n" for n in range(1, 13)),
            encoding="utf-8",
        )
        (cls.raiz / "src").mkdir()
        (cls.raiz / "src" / "app.ts").write_text("export const x = 1;\n", encoding="utf-8")
        indexar(cls.raiz, cls.indice, embeber_falso, MODELO_FALSO)

    @classmethod
    def tearDownClass(cls):
        cls._temporal.cleanup()

    def buscar(self, pregunta="regla", tipo=None, n=5):
        return buscar_contexto(pregunta, tipo, n, carpeta=self.indice, embeber=embeber_falso, modelo=MODELO_FALSO)

    def assertCodigo(self, codigo, **argumentos):
        with self.assertRaises(ErrorContexto) as error:
            self.buscar(**argumentos)
        self.assertEqual(error.exception.codigo, codigo)

    def test_F15_filtra_por_tipo(self):
        resultados = self.buscar(tipo="RN", n=10)
        self.assertEqual(len(resultados), 10)
        self.assertTrue(all(r["id"].startswith("RN-") for r in resultados))
        self.assertTrue(all(r["id"].startswith("T-") for r in self.buscar(tipo="T")))
        self.assertTrue(all(r["archivo"] == "src/app.ts" for r in self.buscar(tipo="codigo")))

    def test_F15_cada_resultado_con_su_fuente(self):
        (resultado,) = self.buscar(tipo="T", n=1)
        self.assertEqual(set(resultado), {"texto", "archivo", "lineas", "id", "tipo", "puntaje"})
        self.assertEqual(resultado["archivo"], "speckit/docs/08-backlog.md")
        self.assertRegex(resultado["lineas"], r"^\d+-\d+$")

    def test_F15_ordenados_por_puntaje(self):
        puntajes = [r["puntaje"] for r in self.buscar(n=10)]
        self.assertEqual(puntajes, sorted(puntajes, reverse=True))

    def test_F15_las_palabras_en_comun_suman(self):
        # Con vectores falsos, el parecido de significado es ruido: decide la palabra.
        (primero, *_) = self.buscar("la tarea siete", tipo="T")
        self.assertEqual(primero["id"], "T-007")

    def test_F15_raices(self):
        from citaya_agentes.contexto.buscar import raices

        self.assertEqual(raices("Cancelar la reserva"), raices("cancela reservas"))
        self.assertEqual(raices("reservar_cita"), {"reser", "cita"})
        self.assertEqual(raices("reservarCita"), {"reser", "cita"})
        self.assertEqual(raices("¿Dónde está la función?"), {"funci"})

    def test_F15_n_de_1_a_10(self):
        self.assertEqual(len(self.buscar(n=1)), 1)
        self.assertCodigo(N_FUERA_DE_RANGO, n=50)
        self.assertCodigo(N_FUERA_DE_RANGO, n=0)

    def test_F15_errores(self):
        self.assertCodigo(TIPO_DESCONOCIDO, tipo="XYZ")
        self.assertCodigo(PREGUNTA_VACIA, pregunta="   ")

    def test_Q041_indice_de_otro_modelo(self):
        # Mezclar vectores de dos modelos da puntajes sin sentido: se pide reindexar.
        with self.assertRaises(ErrorContexto) as error:
            buscar_contexto("regla", carpeta=self.indice, embeber=embeber_falso, modelo="otro/modelo")
        self.assertEqual(error.exception.codigo, INDICE_DESACTUALIZADO)
        self.assertIn("indexar", str(error.exception))

    def test_F15_sin_indice(self):
        with self.assertRaises(ErrorContexto) as error:
            buscar_contexto("regla", carpeta=Path(self._temporal.name) / "no-hay", embeber=embeber_falso, modelo=MODELO_FALSO)
        self.assertEqual(error.exception.codigo, INDICE_NO_EXISTE)
        self.assertFalse((Path(self._temporal.name) / "no-hay").exists())  # no lo crea


class TestF15Servidor(unittest.TestCase):
    def test_F15_solo_buscar_contexto(self):
        nombres, _ = llamar_por_stdio(MODULO)
        self.assertEqual(nombres, {"buscar_contexto"})

    def test_D015_stdio_sin_puertos(self):
        self.assertEqual(puertos_abiertos(MODULO), "")

    def test_D015_comando(self):
        comandos = {e.name: e.value for e in entry_points(group="console_scripts")}
        self.assertEqual(comandos["citaya-contexto"], f"{MODULO}:main")

    def test_principio7_solo_lectura(self):
        from citaya_agentes.contexto.servidor import servidor

        (herramienta,) = anyio.run(servidor.list_tools)
        self.assertTrue(herramienta.annotations.read_only_hint)
        self.assertFalse(herramienta.annotations.destructive_hint)


if __name__ == "__main__":
    unittest.main()
