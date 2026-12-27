import { useEffect, useRef, useState } from 'react';
import type { DuelSide } from '@lacor/physics-arena';
import { cloud } from '../cloud/useCloudStore.js';
import { PHONE_BEAT_MS, phoneTopic, quantize, readNews, type PhoneNews } from '../sumo/phone.js';
import { DUEL_COLORS } from '../sumo/colors.js';
import { Joystick } from './Joystick.js';

/** Intervalo mínimo entre duas mensagens: 16 por segundo, no pior caso. */
const GAP_MS = 60;
type Status = 'opening' | 'waiting' | 'on' | 'failed' | 'closed';
const STATUS: Record<Status, string> = {
  opening: 'Ligando…',
  waiting: 'Ligado. Esperando a luta começar no computador.',
  on: '',
  failed: 'Sem conexão. Confira a internet do celular.',
  closed: 'O computador fechou o duelo. Leia o código de novo para voltar.',
};

/** Tela que o celular abre ao ler o código: só a alavanca e o placar. Não pede conta. */
export function PhonePad({ code, side }: { code: string; side: DuelSide }) {
  const [status, setStatus] = useState<Status>('opening');
  const [news, setNews] = useState<PhoneNews | null>(null);
  const [thumbs, setThumbs] = useState(false);
  const stick = useRef({ f: 0, t: 0 });
  const push = useRef<() => void>(() => undefined);

  useEffect(() => {
    let alive = true;
    let link: { send: (event: string, payload: object) => void; close: () => void } | null = null;
    let sentAt = 0;
    let sent = '';
    let later: ReturnType<typeof setTimeout> | undefined;
    const send = (force = false) => {
      const next = { side, ...stick.current };
      const text = JSON.stringify(next);
      if (!link || (!force && text === sent)) return;
      const wait = GAP_MS - (performance.now() - sentAt);
      if (wait > 0) {
        clearTimeout(later);
        later = setTimeout(() => send(force), wait);
        return;
      }
      sentAt = performance.now();
      sent = text;
      link.send('stick', next);
    };
    push.current = send;
    cloud()
      .then((api) => {
        if (!alive) return;
        link = api.live(
          phoneTopic(code),
          (event, payload) => {
            if (event === 'bye') {
              setNews(null);
              return setStatus('closed');
            }
            const next = event === 'news' ? readNews(payload) : null;
            if (!next) return;
            setStatus('on');
            setNews((before) => {
              if (before && before.a + before.b !== next.a + next.b && next.last) navigator.vibrate?.(next.last === side ? [60, 60, 60] : 300);
              return next;
            });
          },
          (ok) => {
            if (!alive) return;
            setStatus((now) => (ok ? (now === 'on' ? 'on' : 'waiting') : 'failed'));
            if (ok) send(true);
          },
        );
      })
      .catch(() => alive && setStatus('failed'));
    const beat = setInterval(() => document.visibilityState === 'visible' && send(true), PHONE_BEAT_MS);
    // Tela apagada ou outra janela: o robô não pode continuar andando sozinho
    const hide = () => {
      if (document.visibilityState === 'visible') return;
      stick.current = { f: 0, t: 0 };
      send(true);
    };
    document.addEventListener('visibilitychange', hide);
    let lock: WakeLockSentinel | undefined;
    const awake = () => void navigator.wakeLock?.request('screen').then((l) => (lock = l), () => undefined);
    awake();
    document.addEventListener('pointerdown', awake, { once: true });
    return () => {
      alive = false;
      clearInterval(beat);
      clearTimeout(later);
      document.removeEventListener('visibilitychange', hide);
      document.removeEventListener('pointerdown', awake);
      void lock?.release();
      link?.close();
    };
  }, [code, side]);

  const color = DUEL_COLORS[side];
  const set = (part: Partial<{ f: number; t: number }>) => {
    stick.current = { ...stick.current, ...part };
    push.current();
  };
  const other = side === 'a' ? 'b' : 'a';
  return (
    <main className="fixed inset-0 bg-canvas text-ink flex flex-col select-none" data-testid="phone-pad">
      <header className="px-4 pt-3 pb-2 flex items-center gap-3">
        <i className="w-4 h-4 rounded-full shrink-0" style={{ background: color }} />
        <h1 className="flex-1 min-w-0 truncate text-[16px] font-medium">{news ? news.names[side] : side === 'a' ? 'Lado azul' : 'Lado vermelho'}</h1>
        {news && (
          <strong className="text-[22px] tabular-nums" aria-label={`Placar: você ${news[side]}, adversário ${news[other]}`}>
            {news[side]} × {news[other]}
          </strong>
        )}
      </header>
      <p role="status" data-testid="phone-status" className={`px-4 min-h-6 ${status === 'failed' || status === 'closed' ? 'text-warn-ink' : 'text-ink-2'}`}>
        {status === 'on' ? news?.text : STATUS[status]}
      </p>
      <div className="flex-1 min-h-0 flex">
        {thumbs ? (
          <>
            <Joystick key="f" label="Frente e ré" axis="forward" size={190} color={color} className="relative flex-1" onMove={(f) => set({ f: quantize(f) })} />
            <Joystick key="t" label="Virar" axis="turn" size={190} color={color} className="relative flex-1" onMove={(_, t) => set({ t: quantize(t) })} />
          </>
        ) : (
          <Joystick label="Alavanca do robô" size={220} color={color} className="relative flex-1" onMove={(f, t) => set({ f: quantize(f), t: quantize(t) })} />
        )}
      </div>
      <footer className="px-4 pb-4 flex items-center justify-between gap-3">
        <p className="text-[13px] text-ink-2">{thumbs ? 'Esquerda acelera, direita vira.' : 'Encoste o dedo e arraste.'}</p>
        <button
          type="button"
          className="min-h-11 px-4 rounded bg-raised shrink-0"
          onClick={() => {
            stick.current = { f: 0, t: 0 };
            push.current();
            setThumbs(!thumbs);
          }}
        >
          {thumbs ? 'Usar uma alavanca' : 'Usar duas alavancas'}
        </button>
      </footer>
    </main>
  );
}
