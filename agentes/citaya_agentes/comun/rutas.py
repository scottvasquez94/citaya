"""Lista única de rutas bloqueadas (D-016).

La usan citaya-archivos (T-065, T-066) y el índice del RAG (T-076, T-084),
para que el RAG no indexe nada que el MCP de archivos bloquea.
Solo usa la biblioteca estándar (07 v2: `comun` no usa la red).
"""

from fnmatch import fnmatchcase
from pathlib import Path, PurePosixPath

# agentes/citaya_agentes/comun/rutas.py -> raíz del repositorio
RAIZ = Path(__file__).resolve().parents[3]

PERMITIDA = "PERMITIDA"
RUTA_BLOQUEADA = "RUTA_BLOQUEADA"
FUERA_DEL_REPOSITORIO = "FUERA_DEL_REPOSITORIO"

# Nombres de archivo o carpeta bloqueados en cualquier nivel.
NOMBRES_BLOQUEADOS = (".env*", "*.pem", "*.key", "id_rsa*")
# Excepción: solo trae los nombres de las variables, sin valores (H-07).
NOMBRES_PERMITIDOS = (".env.example",)
# Carpetas bloqueadas en cualquier nivel.
CARPETAS_BLOQUEADAS = (".git", "node_modules", ".next", ".vercel")
# Carpetas bloqueadas desde la raíz del repositorio.
PREFIJOS_BLOQUEADOS = (
    "supabase/.temp",
    "supabase/.branches",
    "agentes/.venv",
    "agentes/chroma",
    "agentes/auditoria",
    # Ajustes personales de Claude Code: no se suben (2026-12-12, D-016).
    ".claude/settings.local.json",
)


def _bloqueada(relativa: PurePosixPath) -> bool:
    # En minúsculas: el disco de macOS no distingue mayúsculas, así que
    # ".ENV.local" abre el mismo archivo que ".env.local".
    partes = [p.lower() for p in relativa.parts]
    for parte in partes:
        if parte in CARPETAS_BLOQUEADAS:
            return True
        if parte in NOMBRES_PERMITIDOS:
            continue
        if any(fnmatchcase(parte, patron) for patron in NOMBRES_BLOQUEADOS):
            return True
    texto = "/".join(partes)
    return any(texto == p or texto.startswith(p + "/") for p in PREFIJOS_BLOQUEADOS)


def ruta_permitida(ruta: str | Path, raiz: Path = RAIZ) -> str:
    """Devuelve PERMITIDA, RUTA_BLOQUEADA o FUERA_DEL_REPOSITORIO.

    Las rutas relativas se toman desde la raíz del repositorio, no desde la
    carpeta actual. La ruta se resuelve con Path.resolve(), que quita los
    `..` y sigue los enlaces simbólicos, y se revisa lo que queda.
    No abre ni lee el archivo.
    """
    raiz = raiz.resolve()
    resuelta = (raiz / Path(ruta)).resolve()
    if not resuelta.is_relative_to(raiz):
        return FUERA_DEL_REPOSITORIO
    relativa = PurePosixPath(resuelta.relative_to(raiz).as_posix())
    if _bloqueada(relativa):
        return RUTA_BLOQUEADA
    return PERMITIDA
