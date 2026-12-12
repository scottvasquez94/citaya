"""T-073 (D-018, principio 9): consultar(sql) en una transacción de solo lectura."""

from ayuda_db import PruebaDeBase

from citaya_agentes.db.consultar import (
    AVISO_CORTADO,
    LIMITE_FILAS,
    ConsultaRechazada,
    ErrorDeBase,
    consultar,
)
from citaya_agentes.db.validar import SOLO_SELECT, VARIAS_SENTENCIAS


class TestD018Consultar(PruebaDeBase):
    def test_D018_corta_en_50_filas(self):
        self.como_agente()
        resultado = consultar(self.conexion, "select * from generate_series(1, 60) as n")
        self.assertEqual(LIMITE_FILAS, 50)
        self.assertEqual(len(resultado["filas"]), 50)
        self.assertEqual(resultado["filas"][0], [1])
        self.assertEqual(resultado["aviso"], AVISO_CORTADO)
        self.assertEqual(AVISO_CORTADO, "Resultado cortado: hay más de 50 filas")
        self.assertEqual(resultado["columnas"], ["n"])

    def test_D018_sin_aviso_si_no_se_corta(self):
        self.como_agente()
        resultado = consultar(self.conexion, "select * from generate_series(1, 50) as n")
        self.assertEqual(len(resultado["filas"]), 50)
        self.assertIsNone(resultado["aviso"])

    def test_D018_valores_en_texto_simple(self):
        # Fechas, horas y UUID salen como texto para que el agente los lea.
        self.como_agente()
        resultado = consultar(
            self.conexion,
            "select date '2026-12-14' as fecha, time '09:30' as hora,"
            " '00000000-0000-0000-0000-000000000001'::uuid as id, true as si, null as nada",
        )
        self.assertEqual(resultado["filas"], [["2026-12-14", "09:30:00", "00000000-0000-0000-0000-000000000001", True, None]])

    def test_D018_lee_las_vistas_como_agente(self):
        self.como_agente()
        resultado = consultar(self.conexion, "select count(*) as total from agente.citas")
        self.assertEqual(resultado["columnas"], ["total"])

    def test_D018_primera_barrera_rechaza_sin_ir_a_la_base(self):
        for sql, codigo in (
            ("delete from agente.citas", SOLO_SELECT),
            ("select 1; drop table agente.citas", VARIAS_SENTENCIAS),
        ):
            with self.subTest(sql=sql), self.assertRaises(ConsultaRechazada) as error:
                consultar(None, sql)  # sin conexión: no llega a la base
            self.assertEqual(error.exception.codigo, codigo)

    def test_principio9_segunda_barrera_solo_lectura(self):
        # Como administrador, sin el rol: solo la transacción READ ONLY la frena.
        antes = self.uno("select count(*) from public.citas")
        with self.assertRaises(ErrorDeBase) as error:
            consultar(self.conexion, "with b as (delete from agente.citas returning id) select * from b")
        self.assertEqual(error.exception.codigo, "25006")
        self.assertEqual(self.uno("select count(*) from public.citas"), antes)

    def test_D018_se_corta_a_los_5_segundos_por_el_codigo(self):
        # Como administrador (sin los ajustes del rol): el corte lo pone consultar().
        with self.assertRaises(ErrorDeBase) as error:
            consultar(self.conexion, "select pg_sleep(6)")
        self.assertEqual(error.exception.codigo, "57014")

    def test_D018_sin_permiso(self):
        self.como_agente()
        with self.assertRaises(ErrorDeBase) as error:
            consultar(self.conexion, "select * from public.citas")
        self.assertEqual(error.exception.codigo, "42501")

    def test_D018_la_conexion_sigue_usable_despues_de_un_error(self):
        self.como_agente()
        with self.assertRaises(ErrorDeBase):
            consultar(self.conexion, "select * from public.citas")
        self.assertEqual(consultar(self.conexion, "select 1 as uno")["filas"], [[1]])
        # Y la transacción de la prueba sigue como agente_lectura.
        self.assertEqual(self.uno("select current_user"), "agente_lectura")

    def test_D018_nunca_confirma(self):
        # Fuera de una transacción (como en el servidor), consultar deshace al final.
        self.conexion.rollback()
        self.conexion.autocommit = False
        consultar(self.conexion, "select 1")
        self.assertEqual(self.conexion.info.transaction_status.name, "IDLE")
