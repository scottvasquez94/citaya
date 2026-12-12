"""T-074 (F-14, D-020, principio 7): servidor citaya-db y su auditoría."""

import json
import tempfile
import unittest
from importlib.metadata import entry_points
from pathlib import Path
from unittest import mock

import anyio
from ayuda_db import PruebaDeBase
from ayuda_mcp import llamar_por_stdio, puertos_abiertos
from mcp.server.mcpserver.exceptions import ToolError

from citaya_agentes.db import servidor
from citaya_agentes.db.conexion import ErrorConexion

MODULO = "citaya_agentes.db.servidor"
TABLAS_DE_PUBLIC = ("public.", "codigo_cancelacion", "numero_documento", "telefono", "correo\"")


class ConAuditoriaTemporal:
    def preparar_auditoria(self):
        self._temporal = tempfile.TemporaryDirectory()
        self.auditoria = Path(self._temporal.name) / "consultas.jsonl"
        self._parche = mock.patch.object(servidor, "ARCHIVO_AUDITORIA", self.auditoria)
        self._parche.start()

    def limpiar_auditoria(self):
        self._parche.stop()
        self._temporal.cleanup()

    def ultima_linea(self) -> dict:
        return json.loads(self.auditoria.read_text(encoding="utf-8").splitlines()[-1])


class TestF14Servidor(PruebaDeBase, ConAuditoriaTemporal):
    def setUp(self):
        super().setUp()
        self.preparar_auditoria()
        self.como_agente()
        self._conexion = mock.patch.object(servidor, "obtener_conexion", return_value=self.conexion)
        self._conexion.start()

    def tearDown(self):
        self._conexion.stop()
        self.limpiar_auditoria()
        super().tearDown()

    def test_F14_listar_vistas(self):
        vistas = servidor.listar_vistas()
        self.assertEqual(set(vistas), {"medicos", "horarios_atencion", "fechas_quitadas", "citas"})
        self.assertIn({"columna": "fecha", "tipo": "date"}, vistas["citas"])
        texto = json.dumps(vistas)
        for prohibido in TABLAS_DE_PUBLIC:
            self.assertNotIn(prohibido, texto)
        self.assertEqual(self.ultima_linea()["herramienta"], "listar_vistas")
        self.assertEqual(self.ultima_linea()["resultado"], "ok")

    def test_F14_consultar_ok_queda_en_la_auditoria(self):
        resultado = servidor.consultar("select count(*) as total from agente.citas")
        self.assertEqual(resultado["columnas"], ["total"])
        linea = self.ultima_linea()
        self.assertEqual(
            (linea["herramienta"], linea["resultado"], linea["filas"], linea["sql"]),
            ("consultar", "ok", 1, "select count(*) as total from agente.citas"),
        )
        self.assertNotIn("datos", linea)

    def test_D020_rechazada_por_el_codigo(self):
        with self.assertRaises(ToolError) as error:
            servidor.consultar("delete from agente.citas")
        self.assertIn("SOLO_SELECT", str(error.exception))
        linea = self.ultima_linea()
        self.assertEqual((linea["resultado"], linea["motivo"]), ("rechazada", "SOLO_SELECT"))

    def test_H13_error_de_la_base(self):
        with self.assertRaises(ToolError) as error:
            servidor.consultar("select pg_sleep(6)")
        self.assertIn("57014", str(error.exception))
        linea = self.ultima_linea()
        self.assertEqual((linea["resultado"], linea["codigo"]), ("error", "57014"))

    def test_H13_sin_permiso(self):
        with self.assertRaises(ToolError):
            servidor.consultar("select * from public.citas")
        self.assertEqual(self.ultima_linea()["codigo"], "42501")

    def test_D020_cada_llamada_una_linea(self):
        servidor.consultar("select 1")
        with self.assertRaises(ToolError):
            servidor.consultar("drop table agente.citas")
        servidor.listar_vistas()
        self.assertEqual(len(self.auditoria.read_text(encoding="utf-8").splitlines()), 3)


class TestF14SinConexion(unittest.TestCase, ConAuditoriaTemporal):
    def setUp(self):
        self.preparar_auditoria()

    def tearDown(self):
        self.limpiar_auditoria()

    def test_D020_rechazada_antes_de_conectarse(self):
        with (
            mock.patch.object(servidor, "obtener_conexion", side_effect=AssertionError("no debía conectarse")),
            self.assertRaises(ToolError),
        ):
            servidor.consultar("delete from agente.citas")
        self.assertEqual(self.ultima_linea()["motivo"], "SOLO_SELECT")

    def test_D020_sin_conexion_queda_en_la_auditoria(self):
        with (
            mock.patch.object(servidor, "obtener_conexion", side_effect=ErrorConexion("BASE_NO_LOCAL", "solo local")),
            self.assertRaises(ToolError) as error,
        ):
            servidor.consultar("select 1")
        self.assertIn("BASE_NO_LOCAL", str(error.exception))
        linea = self.ultima_linea()
        self.assertEqual((linea["resultado"], linea["motivo"]), ("rechazada", "BASE_NO_LOCAL"))


class TestF14Stdio(unittest.TestCase):
    def test_F14_solo_dos_herramientas(self):
        nombres, _ = llamar_por_stdio(MODULO)
        self.assertEqual(nombres, {"listar_vistas", "consultar"})

    def test_D015_stdio_sin_puertos(self):
        self.assertEqual(puertos_abiertos(MODULO), "")

    def test_D015_comando_citaya_db(self):
        (comando,) = [e for e in entry_points(group="console_scripts") if e.name == "citaya-db"]
        self.assertEqual(comando.value, f"{MODULO}:main")
        self.assertTrue(callable(comando.load()))

    def test_principio7_marcadas_de_solo_lectura(self):
        for herramienta in anyio.run(servidor.servidor.list_tools):
            with self.subTest(herramienta=herramienta.name):
                self.assertTrue(herramienta.annotations.read_only_hint)
                self.assertFalse(herramienta.annotations.destructive_hint)


if __name__ == "__main__":
    unittest.main()
