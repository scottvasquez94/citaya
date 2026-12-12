"""T-071 (D-018): validar_sql, primera barrera de "los MCP no escriben en la base"."""

import unittest

from citaya_agentes.db.validar import (
    SOLO_SELECT,
    SQL_INCOMPLETO,
    VALIDA,
    VARIAS_SENTENCIAS,
    validar_sql,
)


class TestD018ValidarSql(unittest.TestCase):
    def assertCodigo(self, sql: str, codigo: str) -> None:
        self.assertEqual(validar_sql(sql), codigo, sql)

    def test_D018_casos_del_backlog(self):
        self.assertCodigo("delete from agente.citas", SOLO_SELECT)
        self.assertCodigo("-- nota\ndelete from agente.citas", SOLO_SELECT)
        self.assertCodigo("select 1; drop table agente.citas", VARIAS_SENTENCIAS)
        self.assertCodigo("select * from agente.citas;", VALIDA)

    def test_D018_select_y_with(self):
        for sql in (
            "select count(*) from agente.citas",
            "  SELECT 1",
            "\n\tSelect 1",
            "/* resumen */ select 1",
            "/* a /* anidado */ b */ select 1",
            "-- una\n-- dos\nselect 1",
            "with c as (select * from agente.citas) select count(*) from c",
            "select * from agente.citas ;  \n",
            "select 1; -- fin",
            "select 'a;b' as texto",
            'select 1 as "col;umna"',
            "select $$a;b$$",
            "select $t$a;b$t$",
            "select 'it''s'",
            "select E'a\\';b'",
        ):
            with self.subTest(sql=sql):
                self.assertCodigo(sql, VALIDA)

    def test_D018_solo_select(self):
        for sql in (
            "",
            "   ",
            "-- solo un comentario",
            "insert into agente.medicos (nombre) values ('x')",
            "update agente.citas set estado = 'cancelada'",
            "drop table agente.citas",
            "truncate agente.citas",
            "alter role agente_lectura password 'x'",
            "set default_transaction_read_only = off",
            "begin",
            "copy agente.citas to stdout",
            "call algo()",
            "explain select 1",
            "table agente.citas",
            "values (1)",
            "(select 1)",
            "selectx 1",
            "withx as (select 1) select 1",
        ):
            with self.subTest(sql=sql):
                self.assertCodigo(sql, SOLO_SELECT)

    def test_D018_varias_sentencias(self):
        for sql in (
            "select 1; select 2",
            "select 1;; ",
            "select 1;\ndelete from agente.citas",
            "select 1 /* x */ ; set role postgres",
            "select 'a'; commit",
            "select $$a$$; begin",
        ):
            with self.subTest(sql=sql):
                self.assertCodigo(sql, VARIAS_SENTENCIAS)

    def test_D018_sql_incompleto(self):
        for sql in (
            "select 'sin cerrar; delete from agente.citas",
            'select 1 as "sin cerrar',
            "select /* sin cerrar",
            "select $$sin cerrar",
            "select $t$ a $u$",
        ):
            with self.subTest(sql=sql):
                self.assertCodigo(sql, SQL_INCOMPLETO)

    def test_D018_cte_que_borra_pasa_la_primera_barrera(self):
        # La rechaza la base (transacción de solo lectura, T-073): segunda barrera.
        self.assertCodigo("with b as (delete from agente.citas returning id) select * from b", VALIDA)


if __name__ == "__main__":
    unittest.main()
