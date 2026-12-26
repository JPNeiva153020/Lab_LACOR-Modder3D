import type { CircuitPartInstance } from '@lacor/schema';
import type { FirmwareSensors, TrackRef } from '@lacor/physics-arena';
import type { NetlistResult } from '@lacor/circuit-core';
import type { LegoCamera } from '../lego/config.js';
import { FRAME_H, FRAME_W, findBall, findBlob, findLine, renderFrame, thresholdMask } from '../lego/vision.js';
import { unoFinder } from './benchInputs.js';

export const SERIAL_CAMERA = 'sensor.camera.serial';
/** 20 fotos por segundo, o ritmo comum dessas câmeras. */
const FRAME_SEC = 0.05;
/** Número mandado quando a câmera não encontra o que procura. */
export const NOTHING = 999;

const limit = (value: unknown, fallback: number, min: number, max: number) => {
  const n = Number(value);
  return Number.isFinite(n) && value !== undefined ? Math.max(min, Math.min(max, n)) : fallback;
};

export interface WiredCamera {
  partId: string;
  view: LegoCamera;
  /** O que impede a câmera de falar com o Arduino. */
  missing: string | null;
}

/** Câmera da bancada: só fala com o código se estiver alimentada e com o TX no D0. */
export function wiredCamera(parts: CircuitPartInstance[], netlist: NetlistResult): WiredCamera | null {
  const part = parts.find((p) => p.componentId === SERIAL_CAMERA);
  if (!part) return null;
  const { net, unoPins } = unoFinder(parts, netlist);
  const { heightMm, tiltDeg, fovDeg, threshold } = part.attrs;
  const powered = net(part, 'VCC')?.hasPower && net(part, 'GND')?.hasGround;
  return {
    partId: part.instanceId,
    view: {
      heightMm: limit(heightMm, 110, 40, 300),
      tiltDeg: limit(tiltDeg, 55, 10, 90),
      fovDeg: limit(fovDeg, 60, 30, 110),
      threshold: limit(threshold, 45, 1, 99),
    },
    missing: !powered
      ? 'Alimente a câmera: VCC no 5V e GND no GND'
      : unoPins(net(part, 'TX')).includes(0)
        ? null
        : 'Ligue o TX da câmera no D0 (RX) do Arduino',
  };
}

/** A linha de texto de cada foto: L = linha, A = ângulo, G = verde, V = vítima. */
export function describeView(track: TrackRef, { pose, objects = [] }: Pick<FirmwareSensors, 'pose' | 'objects'>, view: LegoCamera): string {
  const labels = new Uint8Array(FRAME_W * FRAME_H);
  const frame = renderFrame(track, pose, view, objects, labels);
  const line = findLine(thresholdMask(frame, view.threshold));
  const values = [line?.offset, line?.angle, findBlob(frame, 'GREEN')?.x, findBall(labels, objects)?.x];
  return values.map((v, i) => `${'LAGV'[i]}${v ?? NOTHING}`).join(' ');
}

/** Tira as fotos no ritmo certo e manda o que viu pela Serial. */
export class SerialCamera {
  private wait = 0;

  step(send: (line: string) => void, track: TrackRef, sensors: FirmwareSensors, view: LegoCamera, dtSec: number): void {
    this.wait -= dtSec;
    if (this.wait > 1e-9) return;
    this.wait = FRAME_SEC;
    send(describeView(track, sensors, view));
  }
}
