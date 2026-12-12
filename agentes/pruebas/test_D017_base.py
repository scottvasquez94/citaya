"""T-068 y T-069 (D-017, principio 1): esquema `agente`, sus vistas y el rol agente_lectura."""

import json
import re

from ayuda_db import RAIZ, PruebaDeBase

COLUMNAS = {
    "medicos": ["id", "nombre", "especialidad"],
    "horarios_atencion": ["id", "medico_id", "dia_semana", "hora_inicio", "hora_fin"],
    "fechas_quitadas": ["id", "medico_id", "fecha"],
    "citas": [
        "id", "medico_id", "fecha", "hora_inicio", "estado",
        "cancelada_por", "correo_no_enviado", "creada_en",
    ],
}
def jsonc_a_json(texto: str) -> str:
    """Quita comentarios (// y /* */) y comas finales, fuera de las cadenas."""
    partes = re.findall(r'"(?:\\.|[^"\\])*"|//[^\n]*|/\*.*?\*/|[^"/]+|/', texto, flags=re.DOTALL)
    limpio = "".join(p for p in partes if not p.startswith(("//", "/*")))
    # Una coma seguida de } o ] se quita; las cadenas se dejan como están.
    return re.sub(
        r'"(?:\\.|[^"\\])*"|,(\s*[}\]])',
        lambda m: m.group(1) if m.group(1) is not None else m.group(0),
        limpio,
    )


DATOS_DEL_PACIENTE = {"nombre", "tipo_documento", "numero_documento", "telefono", "correo", "codigo_cancelacion"}


class TestD017Vistas(PruebaDeBase):
    """T-068: las 4 vistas, sin datos del paciente, fuera del alcance de la API."""

    def test_D017_vistas_con_sus_columnas(self):
        filas = self.conexion.execute(
            "select table_name, column_name from information_schema.columns"
            " where table_schema = 'agente' order by table_name, ordinal_position"
        ).fetchall()
        vistas: dict[str, list[str]] = {}
        for vista, columna in filas:
            vistas.setdefault(vista, []).append(columna)
        self.assertEqual(vistas, COLUMNAS)

    def test_principio1_citas_sin_datos_del_paciente(self):  # Q-036
        columnas = {
            c for (c,) in self.conexion.execute(
                "select column_name from information_schema.columns"
                " where table_schema = 'agente' and table_name = 'citas'"
            )
        }
        self.assertEqual(columnas & DATOS_DEL_PACIENTE, set())

    def test_D017_son_vistas_de_postgres(self):
        filas = self.conexion.execute(
            "select c.relname, c.relkind, pg_get_userbyid(c.relowner) from pg_class c"
            " join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'agente' order by 1"
        ).fetchall()
        self.assertEqual(filas, [(v, "v", "postgres") for v in sorted(COLUMNAS)])

    def test_H11_anon_y_authenticated_sin_permiso(self):
        for rol in ("anon", "authenticated", "public"):
            with self.subTest(rol=rol):
                self.assertFalse(self.uno("select has_schema_privilege(%s, 'agente', 'usage')", (rol,)))
                for vista in COLUMNAS:
                    self.assertFalse(
                        self.uno("select has_table_privilege(%s, %s, 'select')", (rol, f"agente.{vista}"))
                    )

    def test_H11_la_api_no_expone_agente(self):
        texto = (RAIZ / "supabase" / "config.jsonc").read_text(encoding="utf-8")
        api = json.loads(jsonc_a_json(texto))["api"]
        self.assertNotIn("agente", api["schemas"])
        self.assertNotIn("agente", api.get("extra_search_path", []))

    def test_D017_las_vistas_leen_las_tablas(self):
        # Son de postgres: leen las tablas aunque tengan RLS sin políticas.
        self.assertEqual(
            self.uno("select count(*) from agente.citas"),
            self.uno("select count(*) from public.citas"),
        )


class TestD017Rol(PruebaDeBase):
    """T-069: rol agente_lectura de solo lectura, solo sobre `agente`."""

    def test_H12_rol_con_login_y_sin_privilegios_especiales(self):
        fila = self.conexion.execute(
            "select rolcanlogin, rolsuper, rolcreaterole, rolcreatedb, rolreplication, rolbypassrls"
            " from pg_roles where rolname = 'agente_lectura'"
        ).fetchone()
        self.assertEqual(fila, (True, False, False, False, False, False))

    def test_D017_ajustes_del_rol(self):
        ajustes = dict(a.split("=", 1) for a in self.ajustes_del_rol())
        self.assertEqual(ajustes.get("default_transaction_read_only"), "on")
        self.assertEqual(ajustes.get("statement_timeout"), "5s")

    def test_D017_permisos_exactos(self):
        self.assertTrue(self.uno("select has_schema_privilege('agente_lectura', 'agente', 'usage')"))
        for vista in COLUMNAS:
            with self.subTest(vista=vista):
                self.assertTrue(self.uno("select has_table_privilege('agente_lectura', %s, 'select')", (f"agente.{vista}",)))
                for permiso in ("insert", "update", "delete", "truncate"):
                    self.assertFalse(
                        self.uno("select has_table_privilege('agente_lectura', %s, %s)", (f"agente.{vista}", permiso))
                    )
        self.assertFalse(self.uno("select has_schema_privilege('agente_lectura', 'agente', 'create')"))

    def test_D017_sin_permisos_en_public(self):
        for tabla in ("medicos", "horarios_atencion", "fechas_quitadas", "citas"):
            with self.subTest(tabla=tabla):
                self.assertFalse(self.uno("select has_table_privilege('agente_lectura', %s, 'select')", (f"public.{tabla}",)))
        funciones = self.conexion.execute(
            "select p.oid::regprocedure::text from pg_proc p join pg_namespace n on n.oid = p.pronamespace"
            " where n.nspname = 'public'"
        ).fetchall()
        self.assertGreater(len(funciones), 0)
        for (funcion,) in funciones:
            with self.subTest(funcion=funcion):
                self.assertFalse(self.uno("select has_function_privilege('agente_lectura', %s, 'execute')", (funcion,)))

    def test_D017_como_agente_lee_las_vistas(self):
        self.como_agente()
        self.assertGreaterEqual(self.uno("select count(*) from agente.citas"), 0)
        self.assertEqual(self.uno("select current_user"), "agente_lectura")

    def test_D017_como_agente_no_lee_public(self):
        self.como_agente()
        self.assertSqlstate("select * from public.citas", "42501")

    def test_D017_como_agente_no_escribe_ni_sin_solo_lectura(self):
        self.como_agente()
        self.conexion.execute("set default_transaction_read_only = off")
        self.conexion.execute("set transaction_read_only = off")
        self.assertSqlstate("insert into agente.medicos (nombre) values ('Dr. Ficticio')", "42501")
        self.assertSqlstate("delete from agente.citas", "42501")
        self.assertSqlstate("update agente.citas set estado = 'cancelada'", "42501")

    def test_D017_como_agente_solo_lectura_por_defecto(self):
        # Vale para cada transacción nueva de la sesión (la de la prueba ya empezó).
        self.como_agente()
        self.assertEqual(self.uno("show default_transaction_read_only"), "on")
        self.assertEqual(self.uno("show statement_timeout"), "5s")

    def test_D018_como_agente_se_corta_a_los_5_segundos(self):
        self.como_agente()
        self.assertSqlstate("select pg_sleep(6)", "57014")
