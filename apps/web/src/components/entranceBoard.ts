/** O desenho em volta do robô na entrada: o anel e as trilhas de circuito, no traço do logo. */
export interface Board {
  width: number;
  height: number;
  ring: { x: number; y: number; r: number };
  traces: {
    d: string;
    end: [number, number];
    pulse: { every: number; after: number } | null;
  }[];
}
interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

/** Mesma tela, mesmo desenho: o sorteio tem semente fixa. */
export function drawBoard(width: number, height: number, robot: Box): Board {
  let seed = 11;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const ring = {
    x: robot.left + robot.width * 0.49,
    y: robot.top + robot.height * 0.5,
    r: robot.height * 0.555,
  };
  const tall = width <= height;
  const lowest = ring.y + ring.r;
  const textEnds = width * 0.52;
  const traces: Board["traces"] = [];
  const count = tall ? 22 : 30;
  for (let i = 0; i < count; i++) {
    const angle = ((i + 0.5) / count) * Math.PI * 2;
    const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
    const [sx, sy] = [Math.sign(cos), Math.sign(sin)];
    const sideways = Math.abs(cos) > Math.abs(sin);
    const out = ([x, y]: [number, number], by: number): [number, number] =>
      sideways ? [x + sx * by, y] : [x, y + sy * by];
    const start: [number, number] = [
      ring.x + cos * ring.r,
      ring.y + sin * ring.r,
    ];
    const first = out(start, 30 + random() * ring.r * 0.35);
    const slope = 20 + random() * ring.r * 0.3;
    const second: [number, number] = [
      first[0] + sx * slope,
      first[1] + sy * slope,
    ];
    const end = out(second, 20 + random() * ring.r * 0.9);
    const pulse =
      i % 2 ? { every: 1.7 + random() * 0.9, after: random() * 4 } : null;
    // Nenhuma trilha passa por trás do texto
    if (tall && sy > 0 && (!sideways || second[1] > lowest)) continue;
    if (
      !tall &&
      end[0] < textEnds &&
      end[1] > height * 0.1 &&
      end[1] < height * 0.9
    ) {
      if (second[0] < textEnds) continue;
      end[0] = textEnds;
    }
    traces.push({
      d: `M${[start, first, second, end].map((p) => p.map((n) => n.toFixed(1)).join(" ")).join("L")}`,
      end,
      pulse,
    });
  }
  return { width, height, ring, traces };
}
