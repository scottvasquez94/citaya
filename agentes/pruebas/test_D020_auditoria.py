"""T-064 (D-020): registro de auditoría de citaya-db, solo agrega líneas JSON."""

import json
import tempfile
import unittest
from datetime import datetime
from pathlib import Path

from citaya_agentes.comun.auditoria import ARCHIVO_AUDITORIA, registrar


class TestD020Auditoria(unittest.TestCase):
    def setUp(self):
        self._temporal = tempfile.TemporaryDirectory()
        # La carpeta no existe todavía: registrar la crea.
        self.archivo = Path(self._temporal.name) / "auditoria" / "consultas.jsonl"

    def tearDown(self):
        self._temporal.cleanup()

    def lineas(self) -> list[dict]:
        return [json.loads(l) for l in self.archivo.read_text(encoding="utf-8").splitlines()]

    def test_D020_archivo_por_defecto(self):
        self.assertEqual(ARCHIVO_AUDITORIA.parts[-3:], ("agentes", "auditoria", "consultas.jsonl"))

    def test_D020_dos_registros_dos_lineas(self):
        registrar("consultar", "select count(*) from agente.citas", "ok", filas=1, archivo=self.archivo)
        registrar("listar_vistas", "select * from information_schema.columns", "ok", filas=22, archivo=self.archivo)
        lineas = self.lineas()
        self.assertEqual(len(lineas), 2)
        self.assertEqual(lineas[0]["herramienta"], "consultar")
        self.assertEqual(lineas[0]["sql"], "select count(*) from agente.citas")
        self.assertEqual(lineas[0]["filas"], 1)
        self.assertEqual(lineas[0]["resultado"], "ok")
        self.assertEqual(lineas[1]["filas"], 22)

    def test_D020_fecha_de_lima(self):
        registrar("consultar", "select 1", "ok", filas=1, archivo=self.archivo)
        fecha = self.lineas()[0]["fecha"]
        self.assertTrue(fecha.endswith("-05:00"), fecha)
        datetime.fromisoformat(fecha)  # es una fecha ISO válida

    def test_D020_sin_datos_devueltos(self):
        # registrar no recibe las filas: no hay forma de guardarlas.
        with self.assertRaises(TypeError):
            registrar("consultar", "select 1", "ok", filas=1, datos=[{"x": "valor-devuelto"}], archivo=self.archivo)
        registrar("consultar", "select nombre from agente.medicos", "ok", filas=2, archivo=self.archivo)
        texto = self.archivo.read_text(encoding="utf-8")
        for linea in self.lineas():
            self.assertNotIn("datos", linea)
        self.assertNotIn("valor-devuelto", texto)
        self.assertEqual(
            set(self.lineas()[0]),
            {"fecha", "herramienta", "sql", "filas", "resultado"},
        )

    def test_D020_rechazada_con_motivo(self):
        registrar("consultar", "delete from agente.citas", "rechazada", motivo="NO_ES_SELECT", archivo=self.archivo)
        linea = self.lineas()[0]
        self.assertEqual(linea["resultado"], "rechazada")
        self.assertEqual(linea["motivo"], "NO_ES_SELECT")
        self.assertEqual(linea["filas"], 0)

    def test_D020_error_con_sqlstate(self):  # H-13
        registrar("consultar", "select pg_sleep(6)", "error", codigo="57014", archivo=self.archivo)
        linea = self.lineas()[0]
        self.assertEqual(linea["resultado"], "error")
        self.assertEqual(linea["codigo"], "57014")
        self.assertEqual(linea["filas"], 0)

    def test_D020_datos_obligatorios_por_resultado(self):
        casos = (
            dict(resultado="aprobada"),
            dict(resultado="rechazada"),  # sin motivo
            dict(resultado="error"),  # sin código
            dict(resultado="error", codigo="tiempo agotado"),  # no es SQLSTATE
            dict(resultado="ok", motivo="NO_ES_SELECT"),
            dict(resultado="ok", filas=-1),
        )
        for caso in casos:
            with self.subTest(**caso), self.assertRaises(ValueError):
                registrar("consultar", "select 1", archivo=self.archivo, **caso)
        self.assertFalse(self.archivo.exists())

    def test_D020_solo_agrega(self):
        self.archivo.parent.mkdir(parents=True)
        self.archivo.write_text('{"previa": true}\n', encoding="utf-8")
        registrar("consultar", "select 1", "ok", filas=1, archivo=self.archivo)
        lineas = self.lineas()
        self.assertEqual(lineas[0], {"previa": True})
        self.assertEqual(len(lineas), 2)

    def test_D020_sql_de_varias_lineas_queda_en_una(self):
        sql = "select medico_id,\n  count(*)\nfrom agente.citas\ngroup by 1"
        registrar("consultar", sql, "ok", filas=2, archivo=self.archivo)
        self.assertEqual(len(self.archivo.read_text(encoding="utf-8").splitlines()), 1)
        self.assertEqual(self.lineas()[0]["sql"], sql)


if __name__ == "__main__":
    unittest.main()
