import { useEffect, useMemo } from 'react';
import qrcode from 'qrcode-generator';
import type { DuelSide } from '@lacor/physics-arena';
import { DUEL_COLORS } from '../sumo/colors.js';
import { phoneAvailable, phoneLink, usePhone } from '../sumo/phone.js';

function QrCode({ text, label }: { text: string; label: string }) {
  const { size, path } = useMemo(() => {
    const qr = qrcode(0, 'M');
    qr.addData(text);
    qr.make();
    const n = qr.getModuleCount();
    let d = '';
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (qr.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`;
    return { size: n, path: d };
  }, [text]);
  return (
    <svg role="img" aria-label={label} viewBox={`-3 -3 ${size + 6} ${size + 6}`} className="w-40 h-40 rounded shrink-0" shapeRendering="crispEdges">
      <rect x={-3} y={-3} width={size + 6} height={size + 6} fill="#fff" />
      <path d={path} fill="#000" />
    </svg>
  );
}

/** Os códigos para os celulares que vão pilotar. */
export function PhoneLink({ sides, names }: { sides: DuelSide[]; names?: Partial<Record<DuelSide, string>> }) {
  const { code, status, on, open } = usePhone();
  const wanted = sides.length > 0;
  useEffect(() => {
    if (wanted && phoneAvailable) open();
  }, [wanted, open]);
  if (!wanted) return null;
  if (!phoneAvailable) return <p className="text-warn-ink">Este site não tem a nuvem ligada, e o celular precisa dela. Use a alavanca na tela.</p>;
  return (
    <section aria-label="Celular como controle" data-testid="phone-link" className="p-4 rounded-md bg-panel space-y-3">
      <h3 className="font-medium">Ligar o celular</h3>
      {status === 'failed' ? (
        <div className="flex flex-wrap items-center gap-3">
          <p role="alert" className="text-warn-ink">
            Não foi possível abrir a ligação. Confira a internet.
          </p>
          <button type="button" className="min-h-9 px-3 rounded bg-raised hover:bg-raised/70" onClick={open}>
            Tentar de novo
          </button>
        </div>
      ) : (
        <p className="text-ink-2">Aponte a câmera do celular para o código e abra o endereço. Não precisa de conta. O código vale enquanto esta tela estiver aberta.</p>
      )}
      <div className="flex flex-wrap gap-x-8 gap-y-4">
        {code &&
          sides.map((side) => {
            const link = phoneLink(code, side);
            return (
              <div key={side} className="flex gap-3 items-center max-w-full">
                <QrCode text={link} label={`Código do controle ${side === 'a' ? 'azul' : 'vermelho'}`} />
                <div className="space-y-1.5 min-w-0">
                  <p className="flex items-center gap-2 font-medium">
                    <i className="w-3 h-3 rounded-full shrink-0" style={{ background: DUEL_COLORS[side] }} />
                    <span className="truncate">{names?.[side] ?? (side === 'a' ? 'Azul' : 'Vermelho')}</span>
                  </p>
                  <p role="status" data-testid={`phone-on-${side}`} className={on[side] ? 'text-ok-ink' : 'text-ink-2'}>
                    {on[side] ? 'Celular ligado' : status === 'ready' ? 'Esperando o celular' : 'Abrindo…'}
                  </p>
                  <button type="button" className="min-h-9 px-3 rounded bg-raised hover:bg-raised/70" onClick={() => void navigator.clipboard?.writeText(link).catch(() => undefined)}>
                    Copiar endereço
                  </button>
                </div>
              </div>
            );
          })}
      </div>
    </section>
  );
}
