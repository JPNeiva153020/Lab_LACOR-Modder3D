import { useImperativeHandle, useRef, type Ref } from 'react';
import type * as THREE from 'three';

export interface ViewCubeHandle {
  /** Acompanha a câmera; chamado a cada quadro desenhado. */
  sync: (camera: THREE.Camera) => void;
}

const HALF = 24;
const FACES: Array<{ label: string; turn: string; from: [number, number, number] }> = [
  { label: 'Frente', turn: '', from: [0, 0, 1] },
  { label: 'Trás', turn: 'rotateY(180deg)', from: [0, 0, -1] },
  { label: 'Direita', turn: 'rotateY(90deg)', from: [1, 0, 0] },
  { label: 'Esquerda', turn: 'rotateY(-90deg)', from: [-1, 0, 0] },
  { label: 'Topo', turn: 'rotateX(90deg)', from: [0, 1, 0] },
  { label: 'Base', turn: 'rotateX(-90deg)', from: [0, -1, 0] },
];

/** Cubo que mostra de que lado se está olhando. Clicar em uma face leva a câmera para lá. */
export function ViewCube({
  ref,
  onView,
  canSeeBelow = true,
}: {
  ref: Ref<ViewCubeHandle>;
  onView: (from: [number, number, number]) => void;
  canSeeBelow?: boolean;
}) {
  const cube = useRef<HTMLDivElement | null>(null);
  useImperativeHandle(ref, () => ({
    sync: ({ matrixWorldInverse: { elements: e } }) => {
      // No CSS o eixo Y aponta para baixo
      const m = [e[0], -e[1], e[2], 0, -e[4], e[5], -e[6], 0, e[8], -e[9], e[10], 0, 0, 0, 0, 1];
      if (cube.current) cube.current.style.transform = `matrix3d(${m.map((v) => v.toFixed(5)).join(',')})`;
    },
  }), []);

  return (
    <div
      role="group"
      aria-label="Lado de visão"
      data-testid="view-cube"
      className="absolute bottom-8 right-8 w-12 h-12"
    >
      <div ref={cube} className="relative w-12 h-12 [transform-style:preserve-3d]">
        {FACES.filter((face) => canSeeBelow || face.label !== 'Base').map(({ label, turn, from }) => (
          <button
            key={label}
            type="button"
            aria-label={`Ver de: ${label}`}
            onClick={() => onView(from)}
            style={{ transform: `${turn} translateZ(${HALF}px)` }}
            className="absolute inset-0 border border-ink-3 bg-raised/95 text-[11px] text-ink [backface-visibility:hidden] hover:bg-accent hover:text-white"
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}
