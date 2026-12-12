"""Herramientas de citaya-archivos (F-13, D-016). Solo leen: ninguna escribe.

Las rutas que reciben se toman desde la raíz del repositorio y pasan por
ruta_permitida (T-061) antes de tocar el disco. Las que devuelven también
van desde la raíz, para pasarlas tal cual a leer_archivo.

Si algo no se puede hacer, lanzan ErrorArchivos con un código; el servidor
(T-067) se lo entrega al agente como error de la herramienta (**provisional**).
"""

from pathlib import Path

from citaya_agentes.comun.rutas import PERMITIDA, RAIZ, ruta_permitida

NO_EXISTE = "NO_EXISTE"
NO_ES_CARPETA = "NO_ES_CARPETA"
NO_ES_ARCHIVO = "NO_ES_ARCHIVO"
ARCHIVO_GRANDE = "ARCHIVO_GRANDE"
ARCHIVO_BINARIO = "ARCHIVO_BINARIO"

# Límite de lectura (D-016, **provisional**).
LIMITE_BYTES = 200 * 1024


class ErrorArchivos(Exception):
    """Error de una herramienta. El mensaje es solo el código."""

    def __init__(self, codigo: str):
        super().__init__(codigo)
        self.codigo = codigo


def _revisar(ruta: str, raiz: Path) -> Path:
    """Devuelve la ruta resuelta si está permitida; si no, lanza ErrorArchivos."""
    codigo = ruta_permitida(ruta, raiz)
    if codigo != PERMITIDA:
        raise ErrorArchivos(codigo)
    return (raiz.resolve() / ruta).resolve()


def _desde_raiz(ruta: Path, raiz: Path) -> str:
    return ruta.relative_to(raiz.resolve()).as_posix()


def listar_archivos(carpeta: str = ".", raiz: Path = RAIZ) -> list[str]:
    """Lista una carpeta del repositorio, sin mostrar lo bloqueado (D-016).

    Devuelve rutas desde la raíz, ordenadas; las carpetas terminan en "/".
    """
    resuelta = _revisar(carpeta, raiz)
    if not resuelta.exists():
        raise ErrorArchivos(NO_EXISTE)
    if not resuelta.is_dir():
        raise ErrorArchivos(NO_ES_CARPETA)

    base = _desde_raiz(resuelta, raiz)
    entradas = []
    for entrada in sorted(resuelta.iterdir(), key=lambda e: e.name):
        ruta = f"{base}/{entrada.name}" if base != "." else entrada.name
        # Cada entrada se revisa sola: un enlace puede apuntar a algo bloqueado.
        if ruta_permitida(ruta, raiz) != PERMITIDA:
            continue
        entradas.append(ruta + "/" if entrada.is_dir() else ruta)
    return entradas


def leer_archivo(ruta: str, raiz: Path = RAIZ) -> str:
    """Devuelve el texto de un archivo del repositorio (UTF-8).

    Primero revisa la ruta (D-016): si está bloqueada, no la abre. Rechaza los
    archivos de más de 200 KB (ARCHIVO_GRANDE) y los binarios o que no son
    UTF-8 (ARCHIVO_BINARIO), los dos **provisionales**.
    """
    resuelta = _revisar(ruta, raiz)
    if not resuelta.exists():
        raise ErrorArchivos(NO_EXISTE)
    if not resuelta.is_file():
        raise ErrorArchivos(NO_ES_ARCHIVO)

    # Se lee la ruta ya resuelta, la misma que se revisó.
    with open(resuelta, "rb") as entrada:  # "rb": solo lectura
        contenido = entrada.read(LIMITE_BYTES + 1)
    if len(contenido) > LIMITE_BYTES:
        raise ErrorArchivos(ARCHIVO_GRANDE)
    if b"\x00" in contenido:
        raise ErrorArchivos(ARCHIVO_BINARIO)
    try:
        return contenido.decode("utf-8")
    except UnicodeDecodeError:
        raise ErrorArchivos(ARCHIVO_BINARIO) from None
