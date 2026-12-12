# speckit · framework personal de especificación

## Qué hace
Te guía, documento por documento, para construir el Spec Pack del proyecto (11 archivos), usando un chat por documento. El estado se guarda en `ESTADO.md`, así que cada chat nuevo sabe en qué paso va.

## Cómo se usa
1. Copia la carpeta `speckit/` dentro de tu proyecto. Ya trae `CLAUDE.md` y `AGENTS.md` en la raíz.
2. Abre la carpeta del proyecto en VS Code y lanza tu agente (Claude Code, Codex o Antigravity).
3. Escribe: `empezamos`. El agente te hace las preguntas iniciales y escribe el primer documento.
4. Cuando termine, te dirá exactamente qué escribir en el chat nuevo. Ábrelo y escribe: `continúa el speckit`.
5. Repite hasta que `ESTADO.md` marque los 11 documentos como listos.

## Dónde va si tu proyecto tiene front y back
- Un solo repo: `speckit/` en la raíz del repo.
- Front y back en repos separados: `speckit/` va en el repo del back (ahí viven las reglas y el contrato de la API). El front tiene su propio `CLAUDE.md` que apunta a `../back/speckit/` para leer las reglas, y su `speckit/` solo con `09-ui-spec`.

## Carpetas
- `plantillas/`: la forma de cada documento. No se edita en cada proyecto.
- `docs/`: los documentos ya llenados del proyecto.
- `ESTADO.md`: en qué paso va el proyecto. Lo actualiza el agente; no lo edites a mano salvo para corregir.
- `PREGUNTAS-POR-DOCUMENTO.md`: qué preguntar en cada documento.
- `00-PROTOCOLO.md`: las reglas que sigue el agente. Es lo único que deberías ajustar a tu estilo.

## Nota sobre la raíz
`CLAUDE.md` y `AGENTS.md` deben quedar en la raíz del proyecto, no dentro de `speckit/`, porque ahí los leen automáticamente Claude Code y Codex.
