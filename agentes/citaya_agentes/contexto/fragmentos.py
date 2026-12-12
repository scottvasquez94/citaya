"""Fragmentos para el índice del RAG (T-075, T-076, D-021).

- speckit/docs/: un fragmento por ID (RN, US, T, Q, D, F, P y H), tanto si el
  ID es un título (`## RN-011 · …`, `## Pantalla: P-01 · …`) como si es la
  primera celda de una fila de tabla (`| T-024 | … |`). El resto de cada
  documento va por título `##`, en partes de 40 líneas como máximo.
- Código (src/, supabase/migrations/, scripts/): bloques de hasta 80 líneas
  (**provisional**).

Todo pasa por la lista única de rutas bloqueadas (D-016) y se lee con
leer_archivo, así que tampoco entran archivos grandes ni binarios.
"""

import os
import re
from dataclasses import dataclass
from pathlib import Path

from citaya_agentes.archivos.herramientas import ErrorArchivos, leer_archivo
from citaya_agentes.comun.rutas import PERMITIDA, RAIZ, ruta_permitida

TIPOS_DE_ID = ("RN", "US", "T", "Q", "D", "F", "P", "H")
_ID = r"(?:" + "|".join(TIPOS_DE_ID) + r")-\d{2,3}"
# Un título `## RN-011 · …` o `## Pantalla: P-01 · …`, o una fila `| T-024 | …`.
DEFINICION_DE_ID = re.compile(rf"^(?:#{{1,6}} (?:Pantalla: )?({_ID}) ·|\| ({_ID}) \|)")
_TITULO = re.compile(r"^(#{1,6}) (.*)$")
# Cada tipo de ID se define en un solo documento; en los demás, una fila con
# ese ID es una referencia (cobertura, dependencias) y va al resto.
DOCUMENTO_DE_TIPO = {"F": "02", "RN": "03", "Q": "05", "US": "06", "D": "07", "T": "08", "P": "09", "H": "10"}

CARPETA_DOCS = "speckit/docs"
CARPETAS_DE_CODIGO = ("src", "supabase/migrations", "scripts")
LINEAS_POR_BLOQUE = 80  # código (**provisional**)
LINEAS_POR_RESTO = 40  # resto de los documentos (**provisional**)


@dataclass(frozen=True)
class Fragmento:
    archivo: str  # desde la raíz del repositorio
    linea_inicio: int  # desde 1
    linea_fin: int
    id: str  # "" si no es de un ID
    tipo: str  # RN, US, T, Q, D, F, P, H, "doc" o "codigo"
    texto: str
    titulo: str = ""  # la línea que define el ID (título o fila); "" si no es de un ID


def _tipo(id_: str) -> str:
    return id_.split("-")[0]


def _definicion(linea: str, documento: str, vistos: set[str]) -> str | None:
    """El ID que define la línea en este documento, o None."""
    m = DEFINICION_DE_ID.match(linea)
    if not m:
        return None
    id_ = m.group(1) or m.group(2)
    if not documento.startswith(DOCUMENTO_DE_TIPO[_tipo(id_)] + "-") or id_ in vistos:
        return None
    return id_


def _encabezado_de_tabla(lineas: list[str], i: int) -> str:
    """Primera fila de la tabla en la que está la línea i."""
    while i > 0 and lineas[i - 1].startswith("|"):
        i -= 1
    return lineas[i]


def _sin_relleno(lineas: list[str]) -> bool:
    """True si las líneas solo tienen títulos, separadores o encabezados de tabla."""
    for linea in lineas:
        limpia = linea.strip()
        if not limpia or limpia == "---" or _TITULO.match(limpia) or re.fullmatch(r"\|[-| :]*\|", limpia):
            continue
        return False
    return True


def fragmentar_documento(texto: str, archivo: str) -> list[Fragmento]:
    lineas = texto.splitlines()
    documento = Path(archivo).stem
    fragmentos: list[Fragmento] = []
    vistos: set[str] = set()

    seccion = ""  # último título sin ID, para dar contexto
    id_abierto: tuple[str, int, int, str] | None = None  # (id, nivel, inicio, sección)
    lineas_del_id: list[int] = []
    resto: dict[int, tuple[str, list[int]]] = {}  # inicio de la sección ## -> (título, líneas)
    clave_resto = 0
    resto[0] = (documento, [])

    def cerrar_id():
        nonlocal id_abierto, lineas_del_id
        if id_abierto:
            id_, _, _, contexto = id_abierto
            while lineas_del_id and not lineas[lineas_del_id[-1]].strip():
                lineas_del_id.pop()
            cuerpo = "\n".join(lineas[i] for i in lineas_del_id)
            fragmentos.append(
                Fragmento(archivo, lineas_del_id[0] + 1, lineas_del_id[-1] + 1, id_, _tipo(id_),
                          f"{documento} · {contexto}\n{cuerpo}", lineas[lineas_del_id[0]])
            )
        id_abierto, lineas_del_id = None, []

    for i, linea in enumerate(lineas):
        titulo = _TITULO.match(linea)
        if titulo:
            nivel = len(titulo.group(1))
            if id_abierto and nivel <= id_abierto[1]:
                cerrar_id()
            definicion = _definicion(linea, documento, vistos)
            if definicion:
                cerrar_id()
                vistos.add(definicion)
                id_abierto = (definicion, nivel, i, seccion or documento)
                lineas_del_id = [i]
                continue
            seccion = titulo.group(2)
            if nivel <= 2:
                clave_resto = i
                resto[i] = (seccion, [])
        id_ = None if titulo else _definicion(linea, documento, vistos)
        if id_:
            vistos.add(id_)
            contexto = seccion or documento
            fragmentos.append(
                Fragmento(archivo, i + 1, i + 1, id_, _tipo(id_),
                          f"{documento} · {contexto}\n{_encabezado_de_tabla(lineas, i)}\n{linea}", linea)
            )
            continue
        if id_abierto:
            lineas_del_id.append(i)
        else:
            resto[clave_resto][1].append(i)
    cerrar_id()

    for titulo, indices in resto.values():
        for desde in range(0, len(indices), LINEAS_POR_RESTO):
            parte = indices[desde : desde + LINEAS_POR_RESTO]
            if _sin_relleno([lineas[i] for i in parte]):
                continue
            cuerpo = "\n".join(lineas[i] for i in parte if lineas[i].strip())
            fragmentos.append(
                Fragmento(archivo, parte[0] + 1, parte[-1] + 1, "", "doc", f"{documento} · {titulo}\n{cuerpo}")
            )
    return sorted(fragmentos, key=lambda f: (f.linea_inicio, f.id))


def _leer(ruta: str, raiz: Path) -> str | None:
    try:
        return leer_archivo(ruta, raiz)
    except ErrorArchivos:
        return None  # bloqueado, grande o binario: no se indexa


def fragmentar_documentos(raiz: Path = RAIZ) -> list[Fragmento]:
    carpeta = raiz / CARPETA_DOCS
    fragmentos = []
    for archivo in sorted(carpeta.glob("*.md")):
        ruta = f"{CARPETA_DOCS}/{archivo.name}"
        texto = _leer(ruta, raiz)
        if texto is not None:
            fragmentos.extend(fragmentar_documento(texto, ruta))
    return fragmentos


def _archivos_de_codigo(raiz: Path):
    for carpeta in CARPETAS_DE_CODIGO:
        if not (raiz / carpeta).is_dir() or ruta_permitida(carpeta, raiz) != PERMITIDA:
            continue
        for actual, carpetas, archivos in os.walk(raiz / carpeta):
            relativa = Path(actual).relative_to(raiz).as_posix()
            # No se entra en las carpetas bloqueadas (node_modules, .next, …).
            carpetas[:] = sorted(c for c in carpetas if ruta_permitida(f"{relativa}/{c}", raiz) == PERMITIDA)
            for nombre in sorted(archivos):
                ruta = f"{relativa}/{nombre}"
                if ruta_permitida(ruta, raiz) == PERMITIDA:
                    yield ruta


def fragmentar_codigo(raiz: Path = RAIZ) -> list[Fragmento]:
    fragmentos = []
    for ruta in _archivos_de_codigo(raiz):
        texto = _leer(ruta, raiz)
        if not texto or not texto.strip():
            continue
        lineas = texto.splitlines()
        for desde in range(0, len(lineas), LINEAS_POR_BLOQUE):
            bloque = lineas[desde : desde + LINEAS_POR_BLOQUE]
            inicio, fin = desde + 1, desde + len(bloque)
            fragmentos.append(
                Fragmento(ruta, inicio, fin, "", "codigo", f"{ruta} · líneas {inicio}-{fin}\n" + "\n".join(bloque))
            )
    return fragmentos


def fragmentar_todo(raiz: Path = RAIZ) -> list[Fragmento]:
    return fragmentar_documentos(raiz) + fragmentar_codigo(raiz)
