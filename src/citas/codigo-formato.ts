// Sin dependencias del servidor: lo usan también las pantallas.

/** "K7MQ2XPA" → "K7MQ 2XPA" (09: el código con un espacio para leerlo mejor). */
export const formatearCodigo = (codigo: string) => `${codigo.slice(0, 4)} ${codigo.slice(4)}`;
