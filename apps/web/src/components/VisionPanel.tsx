import { useEffect, useRef } from 'react';
import type { ArenaObject, TrackRef } from '@lacor/physics-arena';
import type { LegoCamera } from '../lego/config.js';
import { FRAME_H, FRAME_W, findBall, findBlob, findLine, renderFrame, thresholdMask, type Pose } from '../lego/vision.js';

const SCALE = 6;
const SLIDERS = [
  ['threshold', 'Limiar', 5, 90, '%'],
  ['tiltDeg', 'Inclinação', 20, 85, '°'],
  ['heightMm', 'Altura', 90, 220, ' mm'],
  ['fovDeg', 'Abertura', 35, 100, '°'],
] as const;

/** O caminho da imagem: foto da câmera, preto e branco, e a linha encontrada. */
export function VisionPanel({
  camera,
  track,
  pose,
  objects,
  aheadMm,
  reading,
  onChange,
}: {
  camera: LegoCamera;
  track: TrackRef;
  pose: Pose;
  /** Vítimas da Sala de Resgate. */
  objects: ArenaObject[];
  /** Quanto a câmera fica à frente do centro do robô. */
  aheadMm?: number;
  /** O que a câmera responde, quando não é a biblioteca Python. */
  reading?: string;
  onChange: (camera: LegoCamera) => void;
}) {
  const photoRef = useRef<HTMLCanvasElement | null>(null);
  const resultRef = useRef<HTMLCanvasElement | null>(null);
  const labels = new Uint8Array(FRAME_W * FRAME_H);
  const frame = renderFrame(track, pose, camera, objects, labels, aheadMm);
  const ball = findBall(labels, objects);
  const mask = thresholdMask(frame, camera.threshold);
  const line = findLine(mask);
  const green = findBlob(frame, 'GREEN');

  const pythonReading =
    `camera.line() = ${line ? line.offset : 'None'} · camera.angle() = ${line ? line.angle : 'None'} · verde = ` +
    (green ? `(${green.x}, ${green.y}, ${green.area})` : 'None') +
    (objects.length > 0 ? ` · camera.ball() = ${ball ? `(${ball.x}, ${ball.y}, ${ball.area}, Color.${ball.kind === 'live' ? 'GRAY' : 'BLACK'})` : 'None'}` : '');

  useEffect(() => {
    const paint = (canvas: HTMLCanvasElement | null, color: (i: number) => [number, number, number]) => {
      const g = canvas?.getContext('2d');
      if (!g) return null;
      const small = new ImageData(FRAME_W, FRAME_H);
      for (let i = 0; i < FRAME_W * FRAME_H; i++) small.data.set([...color(i), 255], i * 4);
      const copy = document.createElement('canvas');
      copy.width = FRAME_W;
      copy.height = FRAME_H;
      copy.getContext('2d')!.putImageData(small, 0, 0);
      g.imageSmoothingEnabled = false;
      g.drawImage(copy, 0, 0, FRAME_W * SCALE, FRAME_H * SCALE);
      return g;
    };
    paint(photoRef.current, (i) => [frame[i * 3] * 255, frame[i * 3 + 1] * 255, frame[i * 3 + 2] * 255]);
    const g = paint(resultRef.current, (i) => (mask[i] ? [235, 240, 246] : [24, 28, 35]));
    if (!g) return;
    g.lineWidth = 3;
    for (const [blob, color] of [[green, '#22c55e'], [ball, '#f59e0b']] as const) {
      if (!blob) continue;
      const [x0, y0, x1, y1] = blob.box;
      g.strokeStyle = color;
      g.strokeRect(x0 * SCALE, y0 * SCALE, (x1 - x0) * SCALE, (y1 - y0) * SCALE);
    }
    if (line) {
      g.strokeStyle = g.fillStyle = '#338ced';
      g.beginPath();
      line.points.forEach(([x, y], i) => (i ? g.lineTo(x * SCALE, y * SCALE) : g.moveTo(x * SCALE, y * SCALE)));
      g.stroke();
      for (const [x, y] of line.points) g.fillRect(x * SCALE - 4, y * SCALE - 4, 8, 8);
    }
  });

  return (
    <section data-testid="vision-panel" aria-label="Câmera" className="p-2 space-y-2 text-[11px]">
      <div className="grid grid-cols-2 gap-2">
        <figure>
          <canvas ref={photoRef} width={FRAME_W * SCALE} height={FRAME_H * SCALE} className="w-full rounded" />
          <figcaption className="mt-0.5 text-ink-2">Foto: {FRAME_W} × {FRAME_H} pontos</figcaption>
        </figure>
        <figure>
          <canvas ref={resultRef} width={FRAME_W * SCALE} height={FRAME_H * SCALE} className="w-full rounded" />
          <figcaption className="mt-0.5 text-ink-2">Escuro que passou do limiar</figcaption>
        </figure>
      </div>
      <p data-testid="vision-values" className="text-ink tabular-nums">
        {reading ?? pythonReading}
      </p>
      <div className="grid grid-cols-2 gap-x-3 gap-y-1">
        {SLIDERS.map(([key, label, min, max, unit]) => (
          <label key={key} className="block text-ink-2">
            <span className="flex justify-between">
              {label}
              <span className="text-ink tabular-nums">
                {camera[key]}
                {unit}
              </span>
            </span>
            <input
              type="range"
              min={min}
              max={max}
              value={camera[key]}
              onChange={(e) => onChange({ ...camera, [key]: Number(e.target.value) })}
              className="w-full"
            />
          </label>
        ))}
      </div>
    </section>
  );
}
