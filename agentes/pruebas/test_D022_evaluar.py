"""T-079 (D-022): preguntas de prueba del RAG y comando evaluar."""

import contextlib
import io
import json
import unittest
from importlib.metadata import entry_points

from citaya_agentes.comun.rutas import RAIZ
from citaya_agentes.contexto.evaluar import (
    ARCHIVO_CONTROL,
    ARCHIVO_PREGUNTAS,
    META,
    evaluar,
    informe,
    main,
)
from citaya_agentes.contexto.fragmentos import fragmentar_todo
from citaya_agentes.contexto.indice import CARPETA_INDICE


def preguntas(archivo):
    return [json.loads(l) for l in archivo.read_text(encoding="utf-8").splitlines() if l.strip()]


class TestD022Preguntas(unittest.TestCase):
    def test_D022_diez_preguntas_en_espanol(self):
        lista = preguntas(ARCHIVO_PREGUNTAS)
        self.assertEqual(len(lista), 10)
        for p in lista:
            with self.subTest(pregunta=p["pregunta"]):
                self.assertEqual(set(p), {"pregunta", "fuente"})
                self.assertTrue(p["pregunta"].startswith("¿") and p["pregunta"].endswith("?"))
        self.assertIn(
            {"pregunta": "¿Cuántas citas activas puede tener un paciente el mismo día?", "fuente": "RN-011"}, lista
        )

    def test_D022_cada_fuente_existe(self):
        fuentes = {f.id for f in fragmentar_todo() if f.id} | {f.archivo for f in fragmentar_todo()}
        for archivo in (ARCHIVO_PREGUNTAS, ARCHIVO_CONTROL):
            for p in preguntas(archivo):
                with self.subTest(fuente=p["fuente"]):
                    self.assertIn(p["fuente"], fuentes)


class TestD022Evaluar(unittest.TestCase):
    def test_D022_buscador_falso_7_de_10(self):
        lista = preguntas(ARCHIVO_PREGUNTAS)
        aciertan = {p["pregunta"] for p in lista[:7]}

        def buscador(pregunta):
            fuente = next(p["fuente"] for p in lista if p["pregunta"] == pregunta)
            encontrada = fuente if pregunta in aciertan else "RN-999"
            return [{"id": encontrada, "archivo": "speckit/docs/x.md"}] + [{"id": "", "archivo": "otro"}] * 4

        resultado = evaluar(buscador)
        self.assertEqual((resultado["aciertos"], resultado["total"]), (7, 10))
        texto = informe(resultado)
        self.assertIn("7/10", texto)
        self.assertIn("no llega a la meta", texto)

    def test_D022_fuente_por_archivo(self):
        resultado = evaluar(
            lambda pregunta: [{"id": "", "archivo": "supabase/migrations/20261211185725_funcion_reservar_cita.sql"}],
        )
        self.assertEqual(resultado["aciertos"], 1)

    def test_D022_meta(self):
        self.assertEqual(META, 8)
        lista = preguntas(ARCHIVO_PREGUNTAS)
        fuente_de = {p["pregunta"]: p["fuente"] for p in lista}
        resultado = evaluar(lambda pregunta: [{"id": fuente_de[pregunta], "archivo": ""}])
        self.assertIn("llega a la meta", informe(resultado))
        self.assertNotIn("no llega", informe(resultado))

    def test_D022_comando(self):
        comandos = {e.name: e.value for e in entry_points(group="console_scripts")}
        self.assertEqual(comandos["evaluar"], "citaya_agentes.contexto.evaluar:main")


@unittest.skipUnless((CARPETA_INDICE / "chroma.sqlite3").is_file(), "Sin índice: corre `poetry -C agentes run indexar`.")
class TestD022IndiceReal(unittest.TestCase):
    def test_D022_al_menos_8_de_10(self):
        salida = io.StringIO()
        with contextlib.redirect_stdout(salida):
            codigo = main()
        self.assertEqual(codigo, 0, salida.getvalue())
        self.assertIn("llega a la meta", salida.getvalue())


if __name__ == "__main__":
    unittest.main()
