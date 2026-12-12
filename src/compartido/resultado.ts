// Resultado de una regla o un servicio: el valor, o un código de error del
// catálogo de 09-ui-spec. La pantalla traduce el código al texto del usuario.
export type Resultado<T, E extends string> = { ok: true; valor: T } | { ok: false; error: E };

export const exito = <T>(valor: T) => ({ ok: true, valor }) as const;
export const fallo = <E extends string>(error: E) => ({ ok: false, error }) as const;
