"""T-067 (principio 7, H-08): segunda barrera de "los MCP no escriben archivos".

Revisa el código de agentes/citaya_agentes/ y falla si alguna función escribe,
borra o mueve archivos. Solo comun/auditoria.py puede escribir (D-020).
"""

import ast
import unittest
from pathlib import Path

PAQUETE = Path(__file__).resolve().parents[1] / "citaya_agentes"
PERMITIDOS = {PAQUETE / "comun" / "auditoria.py"}

METODOS_PROHIBIDOS = {
    "write_text", "write_bytes", "unlink", "rename", "replace", "rmdir",
    "remove", "removedirs", "rmtree", "truncate", "symlink_to", "hardlink_to",
    "touch", "chmod",
}
MODULOS_PROHIBIDOS = {"shutil", "tempfile"}
# os.open(archivo, os.O_WRONLY | ...) escribe sin pasar por open().
BANDERAS_DE_ESCRITURA = {"O_WRONLY", "O_RDWR", "O_CREAT", "O_APPEND", "O_TRUNC"}


def _modo_de_open(llamada: ast.Call) -> str | None:
    """Devuelve el modo de un open(...) o Path.open(...), o "r" si no se da."""
    funcion = llamada.func
    # open(archivo, modo) e io.open(archivo, modo); en Path.open(modo) va primero.
    es_metodo = isinstance(funcion, ast.Attribute) and not (
        isinstance(funcion.value, ast.Name) and funcion.value.id in ("io", "codecs")
    )
    posicion = 0 if es_metodo else 1
    if llamada.args[posicion : posicion + 1]:
        modo = llamada.args[posicion]
    else:
        modo = next((k.value for k in llamada.keywords if k.arg == "mode"), None)
    if modo is None:
        return "r"
    if isinstance(modo, ast.Constant) and isinstance(modo.value, str):
        return modo.value
    return None  # modo calculado: no se puede revisar


def problemas(codigo: str) -> list[str]:
    encontrados = []
    for nodo in ast.walk(ast.parse(codigo)):
        if isinstance(nodo, ast.Import):
            for alias in nodo.names:
                if alias.name.split(".")[0] in MODULOS_PROHIBIDOS:
                    encontrados.append(f"import {alias.name}")
        elif isinstance(nodo, ast.ImportFrom) and nodo.module:
            if nodo.module.split(".")[0] in MODULOS_PROHIBIDOS:
                encontrados.append(f"from {nodo.module}")
        elif isinstance(nodo, ast.Attribute) and nodo.attr in BANDERAS_DE_ESCRITURA:
            encontrados.append(f"os.{nodo.attr} en la línea {nodo.lineno}")
        elif isinstance(nodo, ast.Call):
            funcion = nodo.func
            nombre = funcion.attr if isinstance(funcion, ast.Attribute) else getattr(funcion, "id", None)
            if nombre in METODOS_PROHIBIDOS:
                encontrados.append(f"{nombre}() en la línea {nodo.lineno}")
            if nombre == "open":
                modo = _modo_de_open(nodo)
                if modo is None or set(modo) & set("wax+"):
                    encontrados.append(f"open(modo={modo!r}) en la línea {nodo.lineno}")
    return encontrados


class TestPrincipio7SinEscritura(unittest.TestCase):
    def test_principio7_sin_escritura(self):
        archivos = sorted(PAQUETE.rglob("*.py"))
        self.assertGreater(len(archivos), 3)
        for archivo in archivos:
            if archivo in PERMITIDOS:
                continue
            with self.subTest(archivo=archivo.relative_to(PAQUETE).as_posix()):
                self.assertEqual(problemas(archivo.read_text(encoding="utf-8")), [])

    def test_principio7_detecta_escrituras(self):
        """La revisión de verdad encuentra cada forma de escribir."""
        for codigo in (
            "Path('x').write_text('a')",
            "Path('x').write_bytes(b'a')",
            "open('x', 'w')",
            "open('x', mode='a')",
            "open('x', 'r+')",
            "Path('x').open('xb')",
            "Path('x').open(mode='w')",
            "io.open('x', 'w')",
            "os.open('x', os.O_WRONLY | os.O_CREAT)",
            "open('x', modo)",
            "os.remove('x')",
            "Path('x').unlink()",
            "os.rename('x', 'y')",
            "Path('x').replace('y')",
            "Path('x').rmdir()",
            "import shutil",
            "from shutil import rmtree",
        ):
            with self.subTest(codigo=codigo):
                self.assertNotEqual(problemas(codigo), [])

    def test_principio7_lectura_permitida(self):
        for codigo in (
            "open('x')",
            "open('x', 'rb')",
            "Path('x').open()",
            "Path('x').open('rb')",
            "Path('x').read_text()",
            "sorted(p.iterdir())",
        ):
            with self.subTest(codigo=codigo):
                self.assertEqual(problemas(codigo), [])

    def test_principio7_la_auditoria_si_escribe(self):
        # Si deja de escribir, la excepción sobra y hay que quitarla.
        self.assertNotEqual(problemas((PAQUETE / "comun" / "auditoria.py").read_text(encoding="utf-8")), [])


if __name__ == "__main__":
    unittest.main()
