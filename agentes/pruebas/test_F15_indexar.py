"""T-077 (F-15, D-021): comando indexar."""

import hashlib
import tempfile
import unittest
from importlib.metadata import entry_points
from pathlib import Path

from citaya_agentes.contexto.fragmentos import fragmentar_todo
from citaya_agentes.contexto.indice import CARPETA_INDICE, COLECCION, COLECCION_TITULOS, MODELO, abrir, indexar
from citaya_agentes.comun.rutas import RUTA_BLOQUEADA, ruta_permitida


MODELO_FALSO = "prueba/vectores-falsos"


def embeber_falso(textos: list[str]) -> list[list[float]]:
    """Vectores fijos a partir del texto: rápido y sin descargar el modelo."""
    return [[b / 255 for b in hashlib.sha256(t.encode()).digest()[:16]] for t in textos]


class TestF15Indexar(unittest.TestCase):
    def setUp(self):
        self._temporal = tempfile.TemporaryDirectory()
        self.raiz = Path(self._temporal.name) / "repo"
        self.indice = Path(self._temporal.name) / "chroma"

        def escribir(ruta: str, texto: str) -> None:
            archivo = self.raiz / ruta
            archivo.parent.mkdir(parents=True, exist_ok=True)
            archivo.write_text(texto, encoding="utf-8")

        escribir(
            "speckit/docs/03-reglas.md",
            "# 03 · Reglas\nIntro.\n\n## RN-001 · Una regla\nTexto.\n\n## RN-002 · Otra\nMás texto.\n",
        )
        escribir("src/app.ts", "".join(f"const x{n} = {n};\n" for n in range(100)))
        escribir("src/.env.local", "CLAVE=clave-ficticia\n")

    def tearDown(self):
        self._temporal.cleanup()

    def test_D021_carpeta_del_indice(self):
        self.assertEqual(CARPETA_INDICE.parts[-2:], ("agentes", "chroma"))
        self.assertEqual(ruta_permitida("agentes/chroma/chroma.sqlite3"), RUTA_BLOQUEADA)

    def test_F15_tantos_como_fragmentos(self):
        esperados = fragmentar_todo(self.raiz)
        total = indexar(self.raiz, self.indice, embeber_falso, MODELO_FALSO)
        coleccion = abrir(self.indice).get_collection(COLECCION)
        self.assertEqual(total, len(esperados))
        self.assertEqual(coleccion.count(), len(esperados))
        self.assertEqual(len(esperados), 5)  # intro, RN-001, RN-002 y 2 bloques de código

    def test_Q041_modelo_multilingue(self):
        self.assertEqual(MODELO, "sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2")

    def test_Q041_el_indice_guarda_su_modelo(self):
        indexar(self.raiz, self.indice, embeber_falso, MODELO_FALSO)
        self.assertEqual(abrir(self.indice).get_collection(COLECCION).metadata["modelo"], MODELO_FALSO)

    def test_F15_titulos_aparte(self):
        indexar(self.raiz, self.indice, embeber_falso, MODELO_FALSO)
        titulos = abrir(self.indice).get_collection(COLECCION_TITULOS).get()
        self.assertEqual(sorted(titulos["documents"]), ["## RN-001 · Una regla", "## RN-002 · Otra"])
        indexar(self.raiz, self.indice, embeber_falso, MODELO_FALSO)
        self.assertEqual(abrir(self.indice).get_collection(COLECCION_TITULOS).count(), 2)

    def test_F15_indexar_dos_veces_no_duplica(self):
        indexar(self.raiz, self.indice, embeber_falso, MODELO_FALSO)
        indexar(self.raiz, self.indice, embeber_falso, MODELO_FALSO)
        self.assertEqual(abrir(self.indice).get_collection(COLECCION).count(), len(fragmentar_todo(self.raiz)))

    def test_F15_reindexar_reemplaza(self):
        indexar(self.raiz, self.indice, embeber_falso, MODELO_FALSO)
        (self.raiz / "src" / "app.ts").write_text("const solo = 1;\n", encoding="utf-8")
        indexar(self.raiz, self.indice, embeber_falso, MODELO_FALSO)
        archivos = abrir(self.indice).get_collection(COLECCION).get(where={"archivo": "src/app.ts"})
        self.assertEqual(len(archivos["ids"]), 1)

    def test_D021_cada_fragmento_con_su_fuente(self):
        indexar(self.raiz, self.indice, embeber_falso, MODELO_FALSO)
        datos = abrir(self.indice).get_collection(COLECCION).get(where={"id": "RN-002"})
        (meta,) = datos["metadatas"]
        self.assertEqual(
            meta,
            {"archivo": "speckit/docs/03-reglas.md", "linea_inicio": 7, "linea_fin": 8, "id": "RN-002", "tipo": "RN"},
        )
        self.assertIn("Más texto.", datos["documents"][0])

    def test_D016_nada_bloqueado_en_el_indice(self):
        indexar(self.raiz, self.indice, embeber_falso, MODELO_FALSO)
        datos = abrir(self.indice).get_collection(COLECCION).get()
        self.assertFalse(any("clave-ficticia" in d for d in datos["documents"]))
        self.assertFalse(any(".env" in m["archivo"] for m in datos["metadatas"]))

    def test_F15_comandos(self):
        comandos = {e.name: e.value for e in entry_points(group="console_scripts")}
        self.assertEqual(comandos["indexar"], "citaya_agentes.contexto.indexar:main")


if __name__ == "__main__":
    unittest.main()
