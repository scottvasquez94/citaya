"""Índice del RAG en Chroma (T-077, D-021).

Los embeddings los calcula `embeber` y se pasan a Chroma, tanto al indexar como
al buscar: así se usa siempre la misma función. Por defecto es el modelo
multilingüe `paraphrase-multilingual-MiniLM-L12-v2` con `fastembed` (ONNX, sin
PyTorch), aprobado por el dueño (Q-041); se descarga una vez en
~/.cache/fastembed. Con el modelo de Chroma, en inglés, el RAG llegaba a 7 de
10; con este, a 9 de 10. El índice guarda qué modelo lo armó. Las pruebas usan
un `embeber` falso.
"""

from collections.abc import Callable
from pathlib import Path

import chromadb
from chromadb.config import Settings

from citaya_agentes.comun.rutas import RAIZ
from citaya_agentes.contexto.fragmentos import fragmentar_todo

# agentes/citaya_agentes/contexto/indice.py -> agentes/chroma (no se sube, D-016)
CARPETA_INDICE = Path(__file__).resolve().parents[2] / "chroma"
COLECCION = "citaya"
# Un vector más por ID, solo con su título o su fila (mismos ids que en COLECCION).
# Ayuda a que una pregunta corta encuentre su regla (D-021, ajuste por D-022).
COLECCION_TITULOS = "citaya_titulos"

MODELO = "sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2"
CACHE_MODELOS = Path.home() / ".cache" / "fastembed"

Embeber = Callable[[list[str]], list[list[float]]]
_modelo = None


def embeber_por_defecto(textos: list[str]) -> list[list[float]]:
    global _modelo
    if _modelo is None:
        from fastembed import TextEmbedding

        _modelo = TextEmbedding(MODELO, cache_dir=str(CACHE_MODELOS))
    return [list(map(float, v)) for v in _modelo.embed(textos)]


def abrir(carpeta: Path = CARPETA_INDICE) -> chromadb.ClientAPI:
    # Sin telemetría: no se envía nada a terceros.
    return chromadb.PersistentClient(path=str(carpeta), settings=Settings(anonymized_telemetry=False))


def indexar(
    raiz: Path = RAIZ,
    carpeta: Path = CARPETA_INDICE,
    embeber: Embeber | None = None,
    modelo: str = MODELO,
) -> int:
    """Arma el índice de nuevo desde cero. Devuelve cuántos fragmentos guardó."""
    embeber = embeber or embeber_por_defecto
    fragmentos = fragmentar_todo(raiz)
    cliente = abrir(carpeta)
    existentes = [c.name for c in cliente.list_collections()]
    for nombre in (COLECCION, COLECCION_TITULOS):
        if nombre in existentes:
            cliente.delete_collection(nombre)  # volver a indexar reemplaza el índice
    coleccion = cliente.create_collection(COLECCION, embedding_function=None, metadata={"modelo": modelo})
    titulos = cliente.create_collection(COLECCION_TITULOS, embedding_function=None)

    lote = min(cliente.get_max_batch_size(), 256)
    for desde in range(0, len(fragmentos), lote):
        parte = fragmentos[desde : desde + lote]
        ids = [f"{desde + n:05d}·{f.archivo}·{f.linea_inicio}-{f.linea_fin}" for n, f in enumerate(parte)]
        coleccion.add(
            ids=ids,
            documents=[f.texto for f in parte],
            embeddings=embeber([f.texto for f in parte]),
            metadatas=[
                {"archivo": f.archivo, "linea_inicio": f.linea_inicio, "linea_fin": f.linea_fin, "id": f.id, "tipo": f.tipo}
                for f in parte
            ],
        )
        con_titulo = [(i, f.titulo) for i, f in zip(ids, parte, strict=True) if f.titulo]
        if con_titulo:
            titulos.add(
                ids=[i for i, _ in con_titulo],
                documents=[t for _, t in con_titulo],
                embeddings=embeber([t for _, t in con_titulo]),
            )
    return len(fragmentos)
