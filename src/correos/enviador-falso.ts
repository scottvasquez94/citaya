// Enviador falso en memoria para las pruebas (07): no envía nada.
import type { Correo, Enviador } from "./enviador";

export class EnviadorFalso implements Enviador {
  /** Correos "enviados" con éxito, en orden. */
  readonly enviados: Correo[] = [];
  /** Intentos de envío, con éxito o no. */
  intentos = 0;
  private readonly fallarEn: ReadonlySet<number>;

  /** fallarEnIntentos: números de intento (desde 1) que deben fallar. */
  constructor(opciones: { fallarEnIntentos?: number[] } = {}) {
    this.fallarEn = new Set(opciones.fallarEnIntentos ?? []);
  }

  async enviar(correo: Correo): Promise<void> {
    this.intentos += 1;
    if (this.fallarEn.has(this.intentos)) {
      throw new Error(`Fallo simulado en el intento ${this.intentos}.`);
    }
    this.enviados.push(correo);
  }
}
