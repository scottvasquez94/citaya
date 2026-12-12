"""validar_sql (T-071, D-018): primera barrera de "los MCP no escriben en la base".

Acepta una sola sentencia que empiece con SELECT o WITH, sin contar espacios
ni comentarios. Un `;` al final se acepta (**provisional**); un `;` en medio
del texto, no. El `;` dentro de un texto ('...'), un nombre ("..."), un bloque
$$...$$ o un comentario no cuenta. Si algo de eso queda sin cerrar, se
rechaza: no se adivina.

No es la única barrera: la consulta corre en una transacción de solo lectura
(T-073) con un rol sin permiso de escritura (T-069).
"""

import re

VALIDA = "VALIDA"
SOLO_SELECT = "SOLO_SELECT"
VARIAS_SENTENCIAS = "VARIAS_SENTENCIAS"
SQL_INCOMPLETO = "SQL_INCOMPLETO"

PERMITIDAS = ("select", "with")

_PALABRA = re.compile(r"[A-Za-z_][A-Za-z_0-9$]*")
_DOLAR = re.compile(r"\$([A-Za-z_][A-Za-z_0-9]*)?\$")


class _Incompleto(Exception):
    pass


def _fin_de_texto(sql: str, i: int, con_escapes: bool) -> int:
    """i apunta a la comilla de apertura; devuelve la posición después del cierre."""
    i += 1
    while i < len(sql):
        if con_escapes and sql[i] == "\\":
            i += 2
            continue
        if sql[i] == "'":
            if sql[i + 1 : i + 2] == "'":  # '' es una comilla dentro del texto
                i += 2
                continue
            return i + 1
        i += 1
    raise _Incompleto


def _fin_de_nombre(sql: str, i: int) -> int:
    i += 1
    while i < len(sql):
        if sql[i] == '"':
            if sql[i + 1 : i + 2] == '"':
                i += 2
                continue
            return i + 1
        i += 1
    raise _Incompleto


def _fin_de_comentario(sql: str, i: int) -> int:
    """Comentario /* */, que en PostgreSQL se puede anidar."""
    profundidad = 0
    while i < len(sql):
        if sql.startswith("/*", i):
            profundidad += 1
            i += 2
        elif sql.startswith("*/", i):
            profundidad -= 1
            i += 2
            if profundidad == 0:
                return i
        else:
            i += 1
    raise _Incompleto


def _tokens_significativos(sql: str):
    """Recorre el SQL y devuelve, en orden, cada palabra, símbolo o `;` fuera de textos y comentarios."""
    i, n = 0, len(sql)
    while i < n:
        c = sql[i]
        anterior = sql[i - 1] if i else " "
        if c.isspace():
            i += 1
        elif sql.startswith("--", i):
            fin = sql.find("\n", i)
            i = n if fin == -1 else fin + 1
        elif sql.startswith("/*", i):
            i = _fin_de_comentario(sql, i)
        elif c == "'":
            i = _fin_de_texto(sql, i, con_escapes=False)
            yield "'"
        elif c == '"':
            i = _fin_de_nombre(sql, i)
            yield '"'
        elif c == "$" and not (anterior.isalnum() or anterior == "_") and (m := _DOLAR.match(sql, i)):
            cierre = sql.find(m.group(0), m.end())
            if cierre == -1:
                raise _Incompleto
            i = cierre + len(m.group(0))
            yield "$$"
        elif m := _PALABRA.match(sql, i):
            palabra = m.group(0)
            i = m.end()
            if palabra in ("E", "e") and sql[i : i + 1] == "'":  # E'...' acepta \'
                i = _fin_de_texto(sql, i, con_escapes=True)
                yield "'"
            else:
                yield palabra.lower()
        else:
            i += 1
            yield c


def validar_sql(sql: str) -> str:
    """Devuelve VALIDA, SOLO_SELECT, VARIAS_SENTENCIAS o SQL_INCOMPLETO."""
    try:
        tokens = list(_tokens_significativos(sql))
    except _Incompleto:
        return SQL_INCOMPLETO
    if not tokens or tokens[0] not in PERMITIDAS:
        return SOLO_SELECT
    if ";" in tokens and tokens.index(";") != len(tokens) - 1:
        return VARIAS_SENTENCIAS
    return VALIDA
