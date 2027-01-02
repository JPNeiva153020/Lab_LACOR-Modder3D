import { useEffect, useRef, useState } from 'react';
import { paintDeviceView } from '../scene/deviceScreens.js';
import { simController } from '../sim/simController.js';

/** A tela da peça selecionada, grande o bastante para ler. */
export function DeviceScreen({ partId }: { partId: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    let rev = -1;
    const timer = setInterval(() => {
      const view = simController.deviceViews.get(partId);
      const drawn = view !== undefined && view.kind !== 'pixels' && view.kind !== 'angle';
      setOn(drawn);
      if (!drawn || view.rev === rev || !canvas.current) return;
      rev = view.rev;
      paintDeviceView(canvas.current, view);
    }, 120);
    return () => clearInterval(timer);
  }, [partId]);
  return (
    <div hidden={!on} className="pt-2">
      <p className="text-[12px] text-ink-2 pb-1">O que a tela mostra agora</p>
      <canvas ref={canvas} data-testid="device-screen" className="w-full max-h-64 object-contain rounded border border-line" />
    </div>
  );
}
