import { describe, expect, it } from "vitest";
import { drawBoard } from "./entranceBoard.js";

const numbers = (d: string) =>
  d
    .slice(1)
    .split("L")
    .map((p) => p.split(" ").map(Number));

describe("desenho da entrada", () => {
  it("deitado, nenhuma trilha passa por trás do texto", () => {
    const { ring, traces } = drawBoard(1366, 768, {
      left: 840,
      top: 92,
      width: 470,
      height: 584,
    });
    expect(ring.y).toBeCloseTo(384);
    expect(traces.length).toBeGreaterThan(15);
    for (const { d } of traces)
      for (const [x, y] of numbers(d))
        expect(x >= 1366 * 0.52 - 1 || y <= 77 || y >= 691).toBe(true);
  });
  it("em pé, nada desce abaixo do anel, onde começa o texto", () => {
    const { ring, traces } = drawBoard(390, 844, {
      left: 90,
      top: 30,
      width: 211,
      height: 262,
    });
    for (const { d } of traces)
      for (const [, y] of numbers(d))
        expect(y).toBeLessThanOrEqual(ring.y + ring.r + 0.1);
  });
  it("mesma tela, mesmo desenho", () => {
    const box = { left: 90, top: 30, width: 211, height: 262 };
    expect(drawBoard(390, 844, box)).toEqual(drawBoard(390, 844, box));
  });
});
