"""T-075 y T-076 (D-021, D-016): fragmentos para el índice del RAG."""

import re
import tempfile
import unittest
from pathlib import Path
from unittest import mock

from citaya_agentes.comun.rutas import RAIZ
from citaya_agentes.contexto.fragmentos import (
    DEFINICION_DE_ID,
    DOCUMENTO_DE_TIPO,
    LINEAS_POR_BLOQUE,
    fragmentar_codigo,
    fragmentar_documento,
    fragmentar_documentos,
)

DOCS = RAIZ / "speckit" / "docs"


def por_id(fragmentos, id_):
    return [f for f in fragmentos if f.id == id_]


class TestD021Documentos(unittest.TestCase):
    """T-075, sobre los documentos reales de speckit/docs/."""

    @classmethod
    def setUpClass(cls):
        cls.fragmentos = fragmentar_documentos(RAIZ)

    def test_D021_rn_011_con_sus_lineas(self):
        (rn,) = por_id(self.fragmentos, "RN-011")
        self.assertEqual(rn.archivo, "speckit/docs/03-reglas-de-negocio.md")
        lineas = (DOCS / "03-reglas-de-negocio.md").read_text(encoding="utf-8").splitlines()
        self.assertTrue(lineas[rn.linea_inicio - 1].startswith("## RN-011"))
        self.assertLess(rn.linea_inicio, rn.linea_fin)
        self.assertEqual(rn.tipo, "RN")

    def test_D021_t_024_del_backlog(self):
        (t,) = [f for f in por_id(self.fragmentos, "T-024") if f.archivo.endswith("08-backlog.md")]
        lineas = (DOCS / "08-backlog.md").read_text(encoding="utf-8").splitlines()
        self.assertTrue(lineas[t.linea_inicio - 1].startswith("| T-024 |"))
        self.assertEqual(t.linea_inicio, t.linea_fin)
        self.assertIn("| ID | Tarea |", t.texto)  # lleva el encabezado de la tabla

    def test_D021_q_002_de_preguntas(self):
        self.assertTrue(any(f.archivo.endswith("05-preguntas-abiertas.md") for f in por_id(self.fragmentos, "Q-002")))

    def test_D021_todos_los_tipos(self):
        for id_ in ("RN-001", "US-001", "T-001", "Q-001", "D-001", "F-01", "P-01", "H-01"):
            with self.subTest(id=id_):
                self.assertTrue(por_id(self.fragmentos, id_))

    def test_D021_un_fragmento_por_id(self):
        ids = [(f.archivo, f.id) for f in self.fragmentos if f.id]
        self.assertEqual(len(ids), len(set(ids)))
        (rn,) = por_id(self.fragmentos, "RN-011")  # la cobertura de 08 no cuenta
        self.assertTrue(rn.archivo.endswith("03-reglas-de-negocio.md"))

    def test_D021_ningun_fragmento_mezcla_dos_id(self):
        # La línea que define cada ID está solo en su fragmento.
        definiciones: dict[str, dict[str, str]] = {}
        for f in self.fragmentos:
            if f.id:
                linea = (RAIZ / f.archivo).read_text(encoding="utf-8").splitlines()[f.linea_inicio - 1]
                definiciones.setdefault(f.archivo, {})[linea] = f.id
        for fragmento in self.fragmentos:
            propias = definiciones.get(fragmento.archivo, {})
            encontradas = {propias[l] for l in fragmento.texto.splitlines() if l in propias}
            with self.subTest(archivo=fragmento.archivo, lineas=(fragmento.linea_inicio, fragmento.linea_fin)):
                self.assertEqual(encontradas, {fragmento.id} if fragmento.id else set())

    def test_D021_patron_de_definicion(self):
        for linea in ("## RN-011 · Máximo", "## Pantalla: P-01 · Elegir", "| T-024 | Regla |"):
            with self.subTest(linea=linea):
                self.assertIsNotNone(DEFINICION_DE_ID.match(linea))
        for linea in ("| RN-012, RN-019 | Q-002 |", "| RN-012 (BORRADOR) | T-021 |", "Ver RN-011.", "| P-03, P-10 |"):
            with self.subTest(linea=linea):
                self.assertIsNone(DEFINICION_DE_ID.match(linea))

    def test_D021_el_resto_por_titulo(self):
        resto = [f for f in self.fragmentos if f.archivo.endswith("03-reglas-de-negocio.md") and not f.id]
        self.assertTrue(any("Cada regla tiene ID" in f.texto for f in resto))

    def test_D021_cada_fragmento_dice_su_documento(self):
        for fragmento in self.fragmentos[:50]:
            with self.subTest(archivo=fragmento.archivo):
                self.assertIn(Path(fragmento.archivo).stem, fragmento.texto.splitlines()[0])


class TestD021DocumentoTemporal(unittest.TestCase):
    TEXTO = (
        "# 99 · Prueba\n"           # 1
        "Introducción.\n"           # 2
        "\n"                        # 3
        "## Reglas\n"               # 4
        "Texto de la sección.\n"    # 5
        "### RN-900 · Una regla\n"  # 6
        "Cuerpo de la regla.\n"     # 7
        "### RN-901 · Otra\n"       # 8
        "Cuerpo 2.\n"               # 9
        "## Tareas\n"               # 10
        "| ID | Tarea |\n"          # 11
        "|---|---|\n"               # 12
        "| T-900 | Hacer algo |\n"  # 13
        "| T-901 | Hacer otra |\n"  # 14
        "Nota final.\n"             # 15
    )

    def setUp(self):
        with mock.patch.dict(DOCUMENTO_DE_TIPO, {"RN": "99", "T": "99"}):
            self.fragmentos = fragmentar_documento(self.TEXTO, "speckit/docs/99-prueba.md")

    def test_D021_lineas_de_cada_id(self):
        lineas = {f.id: (f.linea_inicio, f.linea_fin) for f in self.fragmentos if f.id}
        self.assertEqual(lineas, {"RN-900": (6, 7), "RN-901": (8, 9), "T-900": (13, 13), "T-901": (14, 14)})

    def test_D021_resto_sin_los_id(self):
        resto = [f for f in self.fragmentos if not f.id]
        texto = "\n".join(f.texto for f in resto)
        self.assertIn("Introducción.", texto)
        self.assertIn("Texto de la sección.", texto)
        self.assertIn("Nota final.", texto)
        self.assertNotIn("Cuerpo de la regla.", texto)
        self.assertNotIn("Hacer algo", texto)

    def test_D021_titulo_de_cada_id(self):
        titulos = {f.id: f.titulo for f in self.fragmentos if f.id}
        self.assertEqual(titulos["RN-900"], "### RN-900 · Una regla")
        self.assertEqual(titulos["T-900"], "| T-900 | Hacer algo |")
        self.assertTrue(all(f.titulo == "" for f in self.fragmentos if not f.id))

    def test_D021_fila_con_contexto(self):
        (t,) = por_id(self.fragmentos, "T-900")
        self.assertEqual(
            t.texto,
            "99-prueba · Tareas\n| ID | Tarea |\n| T-900 | Hacer algo |",
        )


class TestD021Codigo(unittest.TestCase):
    """T-076: bloques de 80 líneas y nada de lo bloqueado (D-016)."""

    def setUp(self):
        self._temporal = tempfile.TemporaryDirectory()
        self.raiz = Path(self._temporal.name)

        def escribir(ruta: str, texto: str) -> None:
            archivo = self.raiz / ruta
            archivo.parent.mkdir(parents=True, exist_ok=True)
            archivo.write_text(texto, encoding="utf-8")

        escribir("src/largo.ts", "".join(f"const linea{n} = {n};\n" for n in range(1, 201)))
        escribir("src/.env.local", "CLAVE=clave-ficticia\n")
        escribir("src/node_modules/paquete/index.js", "module.exports = 1;\n")
        escribir("supabase/migrations/0001_x.sql", "create table x (id int);\n")
        escribir("scripts/semilla.mjs", "console.log('ficticio');\n")
        escribir("otra/fuera.ts", "no se indexa\n")
        (self.raiz / "src" / "logo.png").write_bytes(b"\x89PNG\r\n\x1a\n\x00\x00")
        self.fragmentos = fragmentar_codigo(self.raiz)

    def tearDown(self):
        self._temporal.cleanup()

    def test_D021_bloques_de_80_lineas(self):
        self.assertEqual(LINEAS_POR_BLOQUE, 80)
        bloques = [(f.linea_inicio, f.linea_fin) for f in self.fragmentos if f.archivo == "src/largo.ts"]
        self.assertEqual(bloques, [(1, 80), (81, 160), (161, 200)])

    def test_D016_nada_bloqueado(self):
        archivos = {f.archivo for f in self.fragmentos}
        self.assertEqual(archivos, {"src/largo.ts", "supabase/migrations/0001_x.sql", "scripts/semilla.mjs"})
        self.assertFalse(any("clave-ficticia" in f.texto for f in self.fragmentos))

    def test_D021_cada_bloque_dice_su_archivo(self):
        for fragmento in self.fragmentos:
            with self.subTest(archivo=fragmento.archivo):
                self.assertEqual(fragmento.tipo, "codigo")
                self.assertTrue(fragmento.texto.startswith(f"{fragmento.archivo} · líneas {fragmento.linea_inicio}-"))

    def test_D021_codigo_real(self):
        archivos = {f.archivo for f in fragmentar_codigo(RAIZ)}
        self.assertIn("supabase/migrations/20261212145553_esquema_agente.sql", archivos)
        self.assertTrue(any(re.match(r"src/.*\.tsx?$", a) for a in archivos))
        self.assertFalse(any("node_modules" in a or ".env" in a for a in archivos))


if __name__ == "__main__":
    unittest.main()
