"""Ayuda para las pruebas de los servidores MCP (T-067, T-074, T-078).

Arranca un servidor como lo haría el cliente del agente: un proceso aparte,
hablando por stdio.
"""

import json
import os
import subprocess
import sys
import time
from pathlib import Path

import anyio
from mcp import ClientSession, StdioServerParameters
from mcp.client.stdio import stdio_client
from mcp.types import LATEST_PROTOCOL_VERSION

AGENTES = Path(__file__).resolve().parents[1]


def _parametros(modulo: str, env: dict[str, str] | None) -> StdioServerParameters:
    return StdioServerParameters(command=sys.executable, args=["-m", modulo], cwd=AGENTES, env=env)


def llamar_por_stdio(
    modulo: str,
    llamadas: list[tuple[str, dict]] = (),
    env: dict[str, str] | None = None,
) -> tuple[set[str], list]:
    """Lista las herramientas y hace cada llamada. Devuelve (nombres, resultados)."""

    async def principal():
        with open(os.devnull, "w") as errores:
            async with stdio_client(_parametros(modulo, env), errlog=errores) as (r, w):
                async with ClientSession(r, w) as sesion:
                    await sesion.initialize()
                    nombres = {h.name for h in (await sesion.list_tools()).tools}
                    resultados = [await sesion.call_tool(n, a) for n, a in llamadas]
                    return nombres, resultados

    return anyio.run(principal)


def texto(resultado) -> str:
    return "\n".join(c.text for c in resultado.content if getattr(c, "text", None) is not None)


def puertos_abiertos(modulo: str, env: dict[str, str] | None = None) -> str:
    """Arranca el servidor, lo inicializa por stdio y devuelve lo que lsof ve de red."""
    proceso = subprocess.Popen(
        [sys.executable, "-m", modulo],
        cwd=AGENTES,
        env=env,
        stdin=subprocess.PIPE,
        stdout=subprocess.PIPE,
        stderr=subprocess.DEVNULL,
    )
    try:
        inicio = {
            "jsonrpc": "2.0",
            "id": 1,
            "method": "initialize",
            "params": {
                "protocolVersion": LATEST_PROTOCOL_VERSION,
                "capabilities": {},
                "clientInfo": {"name": "prueba", "version": "0"},
            },
        }
        proceso.stdin.write((json.dumps(inicio) + "\n").encode())
        proceso.stdin.flush()
        respuesta = json.loads(proceso.stdout.readline())
        assert respuesta.get("id") == 1 and "result" in respuesta, respuesta
        time.sleep(0.5)
        red = subprocess.run(
            ["/usr/sbin/lsof", "-a", "-p", str(proceso.pid), "-i", "-P", "-n"],
            capture_output=True,
            text=True,
        )
        return red.stdout.strip()
    finally:
        proceso.kill()
        proceso.wait()
