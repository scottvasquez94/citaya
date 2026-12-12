// T-022 · generarCodigo (RN-013, RN-015, D-009).
import { describe, expect, it } from "vitest";
import { generarCodigo } from "./codigo";

describe("generarCodigo (T-022)", () => {
  it("RN-013 · 1000 códigos cumplen ^[A-HJKMNP-Z2-9]{8}$ (sin 0, O, 1, I, L)", () => {
    for (let i = 0; i < 1000; i++) expect(generarCodigo()).toMatch(/^[A-HJKMNP-Z2-9]{8}$/);
  });

  it("RN-015 · los códigos no se repiten en la práctica (1000 de 1000 distintos)", () => {
    const codigos = new Set(Array.from({ length: 1000 }, generarCodigo));
    expect(codigos.size).toBe(1000);
  });

  it("D-009 · usa todas las letras y números permitidos (31 símbolos)", () => {
    const vistos = new Set(Array.from({ length: 2000 }, generarCodigo).join(""));
    expect(vistos.size).toBe(31);
  });
});
