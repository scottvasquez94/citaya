"""buscar_contexto (T-078, F-15): busca en el índice del RAG. Solo lee.

Búsqueda híbrida (ajuste por D-022, 2026-12-12). Con el modelo multilingüe
(Q-041): solo significado, 6 de 10; híbrida, 9 de 10 (control: 2 de 5 y 5 de 5).
El puntaje de cada fragmento es:

    parecido + PESO_PALABRAS × (raíces de la pregunta que están en el fragmento)

- parecido: coseno entre la pregunta y el fragmento; en los ID, el mayor entre
  el texto completo y su título (colección de títulos).
- raíces: palabras de 3 letras o más, sin tildes ni palabras vacías, cortadas a
  5 letras ("cancelar" y "cancela" cuentan igual). Los nombres de código se
  separan en palabras (reservar_cita, reservarCita).
Se calcula sobre todos los fragmentos (son unos 500). **Provisional**.
"""

import math
import re
import unicodedata
from pathlib import Path

from citaya_agentes.contexto.fragmentos import TIPOS_DE_ID
from citaya_agentes.contexto.indice import (
    CARPETA_INDICE,
    COLECCION,
    COLECCION_TITULOS,
    MODELO,
    Embeber,
    abrir,
    embeber_por_defecto,
)

N_MAXIMO = 10  # **provisional**
PESO_PALABRAS = 0.4  # **provisional**
TIPOS = TIPOS_DE_ID + ("doc", "codigo")

N_FUERA_DE_RANGO = "N_FUERA_DE_RANGO"
TIPO_DESCONOCIDO = "TIPO_DESCONOCIDO"
PREGUNTA_VACIA = "PREGUNTA_VACIA"
INDICE_NO_EXISTE = "INDICE_NO_EXISTE"
INDICE_DESACTUALIZADO = "INDICE_DESACTUALIZADO"

PALABRAS_VACIAS = set(
    "de la el los las un una unos unas y o que en se a al del por para con sin su sus es son si no "
    "cuando como qué que cuál cual cuáles cuántas cuántos cuánto dónde donde puede pueden hay mismo "
    "misma esto este esta ese esa lo le les me mi".split()
)


class ErrorContexto(Exception):
    def __init__(self, codigo: str, explicacion: str = ""):
        super().__init__(f"{codigo}: {explicacion}" if explicacion else codigo)
        self.codigo = codigo


def raices(texto: str) -> set[str]:
    # Los nombres de código se separan: reservar_cita y reservarCita -> reservar, cita.
    separado = re.sub(r"([a-z])([A-Z])", r"\1 \2", texto).lower()
    sin_tildes = "".join(c for c in unicodedata.normalize("NFKD", separado) if not unicodedata.combining(c))
    return {p[:5] for p in re.findall(r"[a-z0-9]{3,}", sin_tildes) if p not in PALABRAS_VACIAS}


def _unitario(vector) -> list[float]:
    norma = math.sqrt(sum(x * x for x in vector)) or 1.0
    return [x / norma for x in vector]


def _coseno(a: list[float], b) -> float:
    return sum(x * y for x, y in zip(a, _unitario(b), strict=True))


def buscar_contexto(
    pregunta: str,
    tipo: str | None = None,
    n: int = 5,
    carpeta: Path = CARPETA_INDICE,
    embeber: Embeber | None = None,
    modelo: str = MODELO,
) -> list[dict]:
    """Los n fragmentos con mejor puntaje, con su archivo, líneas e ID.

    `tipo` filtra: RN, US, T, Q, D, F, P, H, "doc" (resto de speckit) o "codigo".
    """
    if not pregunta or not pregunta.strip():
        raise ErrorContexto(PREGUNTA_VACIA)
    if not 1 <= n <= N_MAXIMO:
        raise ErrorContexto(N_FUERA_DE_RANGO, f"n va de 1 a {N_MAXIMO}.")
    if tipo is not None and tipo not in TIPOS:
        raise ErrorContexto(TIPO_DESCONOCIDO, "usa " + ", ".join(TIPOS) + ".")
    # Sin índice no se abre Chroma: lo crearía vacío.
    if not (carpeta / "chroma.sqlite3").is_file():
        raise ErrorContexto(INDICE_NO_EXISTE, "corre `poetry -C agentes run indexar`.")
    cliente = abrir(carpeta)
    existentes = [c.name for c in cliente.list_collections()]
    if COLECCION not in existentes or COLECCION_TITULOS not in existentes:
        raise ErrorContexto(INDICE_NO_EXISTE, "corre `poetry -C agentes run indexar`.")

    coleccion = cliente.get_collection(COLECCION)
    if (coleccion.metadata or {}).get("modelo") != modelo:
        raise ErrorContexto(INDICE_DESACTUALIZADO, "el índice es de otro modelo: corre `poetry -C agentes run indexar`.")
    datos = coleccion.get(
        where={"tipo": tipo} if tipo else None, include=["documents", "metadatas", "embeddings"]
    )
    titulos = cliente.get_collection(COLECCION_TITULOS).get(include=["embeddings"])
    vector_de_titulo = dict(zip(titulos["ids"], titulos["embeddings"], strict=True))

    consulta = _unitario((embeber or embeber_por_defecto)([pregunta])[0])
    raices_de_pregunta = raices(pregunta)
    candidatos = []
    for id_, texto, meta, vector in zip(
        datos["ids"], datos["documents"], datos["metadatas"], datos["embeddings"], strict=True
    ):
        parecido = _coseno(consulta, vector)
        if id_ in vector_de_titulo:
            parecido = max(parecido, _coseno(consulta, vector_de_titulo[id_]))
        comunes = len(raices_de_pregunta & raices(texto)) / max(len(raices_de_pregunta), 1)
        candidatos.append((parecido + PESO_PALABRAS * comunes, texto, meta))

    candidatos.sort(key=lambda c: c[0], reverse=True)
    return [
        {
            "texto": texto,
            "archivo": meta["archivo"],
            "lineas": f"{meta['linea_inicio']}-{meta['linea_fin']}",
            "id": meta["id"],
            "tipo": meta["tipo"],
            "puntaje": round(puntaje, 4),
        }
        for puntaje, texto, meta in candidatos[:n]
    ]
