"""Lector propio de agentes/.env (D-019), sin python-dotenv.

Formato: una línea `NOMBRE=valor` por variable. Se ignoran las líneas vacías
y las que empiezan con `#`. El valor puede ir entre comillas.

Los errores nombran la variable o el número de línea, nunca un valor ni el
texto de una línea: agentes/.env guarda la contraseña de agente_lectura.
"""

from pathlib import Path

# agentes/citaya_agentes/comun/entorno.py -> agentes/.env
ARCHIVO_ENV = Path(__file__).resolve().parents[2] / ".env"


class FaltaVariable(LookupError):
    """La variable no está en el archivo, o está vacía."""


def _leer(archivo: Path) -> dict[str, str]:
    variables: dict[str, str] = {}
    texto = archivo.read_text(encoding="utf-8")
    for numero, linea in enumerate(texto.splitlines(), start=1):
        linea = linea.strip()
        if not linea or linea.startswith("#"):
            continue
        nombre, igual, valor = linea.partition("=")
        nombre = nombre.strip()
        if not igual or not nombre:
            # Sin mostrar la línea: podría ser una URL con contraseña.
            raise ValueError(f"{archivo.name}: la línea {numero} no tiene la forma NOMBRE=valor")
        valor = valor.strip()
        if len(valor) >= 2 and valor[0] == valor[-1] and valor[0] in "\"'":
            valor = valor[1:-1]
        variables[nombre] = valor
    return variables


def leer_variable(nombre: str, archivo: Path = ARCHIVO_ENV) -> str:
    """Devuelve el valor de `nombre` en `archivo`.

    Lanza FaltaVariable si el archivo no existe, si la variable no está o si
    está vacía. El mensaje nombra la variable, sin valores.
    """
    if not archivo.is_file():
        raise FaltaVariable(
            f"Falta {nombre}: no existe agentes/{archivo.name}. "
            "Cópialo de agentes/.env.example y completa el valor."
        )
    valor = _leer(archivo).get(nombre, "")
    if not valor:
        raise FaltaVariable(f"Falta {nombre} en agentes/{archivo.name}.")
    return valor
