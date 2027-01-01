import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, ArrowLeft, ArrowRight, MessageCircleQuestionMark, Printer, RotateCcw, X } from 'lucide-react';
import type { LegoSection } from '@lacor/schema';
import { ART } from '../art/index.js';
import { circuitManual } from '../manual/circuitManual.js';
import { legoManual } from '../manual/legoManual.js';
import type { Link, Manual, PieceRow } from '../manual/types.js';
import { useProjectStore } from '../project/useProjectStore.js';
import { createManualStage, pieceSample, type ManualStage } from '../scene/manualStage.js';
import { calm } from '../store/prefs.js';
import { useLabStore } from '../store/useLabStore.js';
import { useLegoStore } from '../store/useLegoStore.js';
import { useUiStore } from '../store/useUiStore.js';

const PLACE_KEY = 'lacor.manual';
const MAX_PLACES = 40;
/** Página onde cada projeto parou. */
function readPlaces(): Array<[string, number]> {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(PLACE_KEY) ?? '[]');
    return Array.isArray(raw) ? raw.filter((r): r is [string, number] => Array.isArray(r) && typeof r[0] === 'string' && Number.isInteger(r[1])) : [];
  } catch {
    return [];
  }
}
function savePlace(id: string, page: number): void {
  try {
    localStorage.setItem(PLACE_KEY, JSON.stringify([...readPlaces().filter(([k]) => k !== id), [id, page]].slice(-MAX_PLACES)));
  } catch {
    // Sem localStorage o manual funciona igual; só não lembra a página
  }
}

const SOURCES = [
  ['kit', 'Já vem no kit'],
  ['buy', 'Comprar ou conseguir'],
  ['team', 'Feita pela equipe'],
] as const;

type Sampler = (row: PieceRow) => Promise<string | null>;

function Piece({ row, sampler, big = false }: { row: PieceRow; sampler: Sampler | null; big?: boolean }) {
  const [photo, setPhoto] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    setPhoto(null);
    void sampler?.(row).then((url) => alive && setPhoto(url), () => undefined);
    return () => void (alive = false);
  }, [row.key, sampler]);
  return (
    <li data-testid="manual-piece" title={row.name} className={`flex items-center gap-2 ${big ? 'py-1.5' : ''}`}>
      <span className="relative w-[60px] h-12 shrink-0">{photo && <img src={photo} alt="" className="w-full h-full object-contain" />}</span>
      <span className="text-[17px] font-semibold tabular-nums shrink-0">{row.count}x</span>
      <span className="text-[12.5px] leading-tight min-w-0">
        {row.name}
        {row.note && <span className="block text-[11.5px] opacity-75">{row.note}</span>}
      </span>
    </li>
  );
}

function Links({ links }: { links: Link[] }) {
  return (
    <ol className="divide-y divide-[#c9d4de]">
      {links.map((l, i) => (
        <li key={i} className="py-2 flex items-start gap-2.5 text-[13px] leading-snug">
          {l.color && <span aria-hidden="true" className="w-4 h-4 mt-0.5 shrink-0 rounded-full border border-black/25" style={{ background: l.color }} />}
          <span className="min-w-0">
            <b className="font-semibold">{l.from}</b> → <b className="font-semibold">{l.to}</b>
            {l.colorName && <span className="block text-[12px] opacity-75">Fio {l.colorName}</span>}
          </span>
        </li>
      ))}
    </ol>
  );
}

const Say = ({ children }: { children: React.ReactNode }) => (
  <div className="flex items-end gap-2">
    <img src={ART.robo} alt="" className="w-[72px] h-[72px] rounded-full object-cover shrink-0" />
    <p className="rounded-xl rounded-bl-none bg-white px-3 py-2.5 text-[13px] leading-snug">{children}</p>
  </div>
);

/** O manual no papel: uma foto por passo, para imprimir ou guardar em PDF. */
function Paper({ manual, name, photos }: { manual: Manual; name: string; photos: Array<string | null> }) {
  return createPortal(
    <div className="report-layer hidden">
      <article className="report-page manual-paper text-black">
        <header>
          <h1 className="text-[26px] font-semibold">{name}</h1>
          <p>Manual de montagem · Lab LACOR Modder3D</p>
          {manual.warnings.map((w) => <p key={w}><b>{w}</b></p>)}
          {photos[0] && <img src={photos[0]} alt="" className="w-full my-3" />}
          <h2 className="text-[17px] font-semibold mt-2">Antes de começar</h2>
          <ul className="list-disc pl-5">{manual.before.map((b) => <li key={b}>{b}</li>)}</ul>
          <h2 className="text-[17px] font-semibold mt-3">Peças</h2>
          <ul className="columns-2">{manual.pieces.map((p) => <li key={p.key}><b>{p.count}x</b> {p.name}{p.note ? ` (${p.note})` : ''}</li>)}</ul>
        </header>
        {manual.steps.map((s, i) => (
          <section key={i} className="manual-sheet">
            <h2 className="text-[19px] font-semibold">{i + 1}. {s.title}</h2>
            <p>{s.text}</p>
            {photos[i + 1] && <img src={photos[i + 1]!} alt="" className="w-full my-2" />}
            {s.rows.length > 0 && <p><b>Peças:</b> {s.rows.map((r) => `${r.count}x ${r.name}`).join('; ')}</p>}
            {s.links.length > 0 && <ul>{s.links.map((l, k) => <li key={k}>{l.from} → {l.to}{l.colorName ? ` (fio ${l.colorName})` : ''}</li>)}</ul>}
            <p className="italic">{s.say}</p>
          </section>
        ))}
        <section className="manual-sheet">
          <h2 className="text-[19px] font-semibold">Conferência final</h2>
          <ul>{manual.checks.map((c) => <li key={c}>☐ {c}</li>)}</ul>
        </section>
      </article>
    </div>,
    document.body,
  );
}

export function AssemblyManual({ kind }: { kind: 'lego' | 'circuit' }) {
  const projectId = useProjectStore((s) => s.currentId);
  const name = useProjectStore((s) => s.currentName);
  const config: LegoSection = useLegoStore((s) => s.config);
  const circuit = useLabStore((s) => s.project.circuit);
  // O programa muda a cada tecla e não muda o robô
  const look = kind === 'lego' ? JSON.stringify([config.hub, config.ports, config.build, config.camera, config.board, config.second?.ports]) : '';
  const manual = useMemo(() => (kind === 'lego' ? legoManual(config) : circuitManual(circuit.parts, circuit.wires, useLabStore.getState().ercReport.issues)), [kind, look, kind === 'circuit' && circuit]);
  const { steps } = manual;
  /** 0 é a capa; depois vêm os passos e, no fim, a conferência. */
  const end = steps.length + 1;
  const place = `${projectId}-${kind}`;
  const [page, setPage] = useState(0);
  const [resume] = useState(() => readPlaces().find(([k]) => k === place)?.[1] ?? 0);
  const at = Math.min(page, end);
  const step = steps[at - 1];
  const [ticks, setTicks] = useState<ReadonlySet<string>>(new Set());
  const [photos, setPhotos] = useState<Array<string | null> | null>(null);
  const [printing, setPrinting] = useState<number | null>(null);
  const mount = useRef<HTMLDivElement | null>(null);
  const side = useRef<HTMLDivElement | null>(null);
  const [stage, setStage] = useState<ManualStage | null>(null);
  const empty = steps.length === 0;

  useEffect(() => {
    if (!mount.current || empty) return;
    const made = createManualStage(mount.current, kind === 'lego' ? { lego: config } : circuit);
    setStage(made);
    return () => {
      made.dispose();
      setStage(null);
    };
  }, [manual]);

  const upTo = (p: number) => steps.slice(0, p === 0 ? undefined : p).flatMap((s) => s.show);
  const before = useRef(0);
  const draw = (still: boolean) => stage?.show(upTo(at), step?.show ?? [], still || calm());
  useEffect(() => {
    draw(at <= before.current);
    before.current = at;
  }, [stage, at]);
  useEffect(() => {
    side.current?.scrollTo(0, 0);
    useUiStore.setState({ manualStep: step?.title ?? null });
  }, [step?.title]);
  useEffect(() => () => useUiStore.setState({ manualStep: null }), []);

  const close = () => useUiStore.getState().setManualOpen(false);
  const go = (to: number) => {
    const next = Math.max(0, Math.min(end, to));
    setPage(next);
    savePlace(place, next);
  };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || (e.target as HTMLElement).closest('input, textarea, select, [contenteditable=true], [role=dialog]')) return;
      if (e.key === 'ArrowRight') go(at + 1);
      else if (e.key === 'ArrowLeft') go(at - 1);
      else if (e.key === 'Escape') close();
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const sampler = useMemo<Sampler | null>(
    () => stage && ((row) => (row.piece ? pieceSample(row.piece) : row.sample ? stage.sample(`${kind === 'lego' ? config.hub : 'circuit'}-${row.key}`, row.sample) : Promise.resolve(null))),
    [stage],
  );

  const print = async () => {
    if (!stage || printing !== null) return;
    const made: Array<string | null> = [];
    try {
      for (let i = 0; i <= steps.length; i++) {
        setPrinting(i);
        made.push(await stage.shoot(upTo(i), steps[i - 1]?.show ?? [], 1200, 640));
      }
      setPhotos(made);
    } finally {
      setPrinting(null);
      draw(true);
    }
  };
  useEffect(() => {
    if (!photos) return;
    let alive = true;
    const done = () => setPhotos(null);
    window.addEventListener('afterprint', done);
    void Promise.all([...document.querySelectorAll<HTMLImageElement>('.manual-paper img')].map((i) => i.decode().catch(() => undefined))).then(() => alive && window.print());
    return () => {
      alive = false;
      window.removeEventListener('afterprint', done);
      for (const url of photos) if (url) URL.revokeObjectURL(url);
    };
  }, [photos]);

  const strong = 'min-h-10 px-5 rounded-full bg-[#00b0f0] text-[#05202d] text-[14px] font-semibold flex items-center gap-2 enabled:hover:bg-[#33c2f5] disabled:opacity-40';
  const quiet = 'min-h-10 px-4 rounded-full border border-[#8b9aa8] text-[13px] font-medium flex items-center gap-2 enabled:hover:bg-white disabled:opacity-40';
  return (
    <section data-testid="manual" aria-label="Manual de montagem" className="[color-scheme:light] absolute inset-0 z-30 flex flex-col bg-[#e6edf3] text-[#16202b] select-text">
      <header className="h-11 shrink-0 flex items-center gap-2 pl-4 pr-1.5">
        <h2 className="text-[13px] font-semibold truncate mr-auto">Manual: {name}</h2>
        {!empty && (
          <button type="button" data-testid="manual-print" disabled={!stage || printing !== null} onClick={() => void print()} className="h-8 px-3 rounded-full text-[12.5px] flex items-center gap-1.5 enabled:hover:bg-white">
            <Printer className="w-4 h-4" /> {printing === null ? 'Imprimir' : `Preparando ${printing + 1} de ${steps.length + 1}`}
          </button>
        )}
        <button type="button" data-testid="manual-close" aria-label="Fechar manual" title="Fechar manual" onClick={close} className="w-9 h-9 grid place-items-center rounded-full hover:bg-white">
          <X className="w-4 h-4" />
        </button>
      </header>

      {empty ? (
        <div className="flex-1 grid place-content-center justify-items-center gap-3 p-6 text-center">
          <img src={ART.robo} alt="" className="w-32 h-32 rounded-full object-cover" />
          <p className="text-[15px] max-w-[36ch]">Ainda não há nada para montar. Ponha peças na bancada, e o manual aparece aqui.</p>
        </div>
      ) : (
        <div className="flex-1 min-h-0 flex max-[900px]:flex-col">
          <div className="relative flex-1 min-w-0 min-h-0 max-[900px]:flex-none max-[900px]:h-[42%]">
            <div ref={mount} data-testid="manual-view" aria-label="Desenho do passo. Arraste para girar." role="img" className="absolute inset-0 touch-none [&>canvas]:block" />
            {step && (
              <p aria-hidden="true" className="absolute left-5 bottom-3 max-[900px]:left-3 max-[900px]:bottom-1 text-[92px] max-[900px]:text-[56px] leading-none font-bold text-[#16202b] pointer-events-none">{at}</p>
            )}
            {step && step.rows.length > 0 && (
              <ul data-testid="manual-box" className="absolute left-4 top-2 max-h-[58%] overflow-y-auto max-[900px]:hidden rounded-lg border-2 border-[#16202b] bg-[#cfe6f5] px-2.5 py-1.5 max-w-[270px]">
                {step.rows.map((r) => <Piece key={r.key} row={r} sampler={sampler} />)}
              </ul>
            )}
          </div>

          <div ref={side} className="w-[380px] max-[1200px]:w-[330px] max-[900px]:w-full max-[900px]:flex-1 shrink-0 min-h-0 overflow-y-auto px-5 pb-5 space-y-5">
            {at === 0 && (
              <>
                <div className="space-y-2">
                  <p className="text-[34px] max-[900px]:text-[27px] leading-[1.05] font-bold text-balance">{manual.title}</p>
                  <p className="text-[14px]">{steps.length} passos, {manual.pieces.reduce((n, p) => n + p.count, 0)} peças.</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button type="button" data-testid="manual-start" onClick={() => go(1)} className={strong}>Começar</button>
                  {resume > 0 && resume <= steps.length && <button type="button" data-testid="manual-resume" onClick={() => go(resume)} className={quiet}>Continuar do passo {resume}</button>}
                </div>
                {manual.warnings.length > 0 && (
                  <ul data-testid="manual-warnings" className="rounded-lg bg-[#ffe9c2] px-3 py-2.5 space-y-1.5 text-[13px] leading-snug">
                    {manual.warnings.map((w) => <li key={w} className="flex gap-2"><AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" /> {w}</li>)}
                  </ul>
                )}
                <div>
                  <h3 className="text-[16px] font-semibold mb-1.5">Antes de começar</h3>
                  <ul className="space-y-1.5 text-[13.5px] leading-snug list-disc pl-4">{manual.before.map((b) => <li key={b}>{b}</li>)}</ul>
                </div>
                {SOURCES.map(([source, label]) => {
                  const rows = manual.pieces.filter((p) => p.source === source);
                  return rows.length > 0 && (
                    <div key={source}>
                      <h3 className="text-[16px] font-semibold">{kind === 'circuit' ? 'Separe estas peças' : label}</h3>
                      <ul className="divide-y divide-[#c9d4de]">{rows.map((r) => <Piece key={r.key} row={r} sampler={sampler} big />)}</ul>
                    </div>
                  );
                })}
                {kind === 'lego' && <p className="text-[12.5px] leading-snug">A quantidade de vigas e pinos de cada kit varia. Confira na sua caixa antes de comprar.</p>}
              </>
            )}
            {step && (
              <>
                <div className="space-y-2" aria-live="polite">
                  <p className="text-[26px] leading-tight font-bold text-balance" data-testid="manual-title">{step.title}</p>
                  <p className="text-[15px] leading-relaxed">{step.text}</p>
                </div>
                {step.rows.length > 0 && (
                  <ul className="min-[901px]:hidden rounded-lg border-2 border-[#16202b] bg-[#cfe6f5] px-2.5 py-1.5">
                    {step.rows.map((r) => <Piece key={r.key} row={r} sampler={sampler} />)}
                  </ul>
                )}
                {step.links.length > 0 && <Links links={step.links} />}
                <Say>{step.say}</Say>
                <button type="button" data-testid="manual-ask" onClick={() => useUiStore.getState().setAiOpen(true)} className={quiet}>
                  <MessageCircleQuestionMark className="w-4 h-4" /> Tirar dúvida deste passo
                </button>
              </>
            )}
            {at === end && (
              <>
                <div className="space-y-2">
                  <img src={ART.robo} alt="" className="guide-pop w-36 h-36 rounded-full object-cover" />
                  <p className="text-[34px] leading-[1.05] font-bold text-balance" data-testid="manual-done">{ticks.size >= manual.checks.length ? 'Tudo certo. Bora para a pista!' : 'Montado! Falta conferir.'}</p>
                </div>
                <ul className="space-y-1">
                  {manual.checks.map((c) => (
                    <li key={c}>
                      <label className="min-h-10 flex items-center gap-3 text-[14px] leading-snug">
                        <input
                          type="checkbox"
                          checked={ticks.has(c)}
                          onChange={() => setTicks((old) => {
                            const next = new Set(old);
                            if (!next.delete(c)) next.add(c);
                            return next;
                          })}
                          style={{ accentColor: '#00658c' }}
                          className="w-5 h-5 shrink-0"
                        />
                        {c}
                      </label>
                    </li>
                  ))}
                </ul>
                <button type="button" onClick={() => go(0)} className={quiet}><RotateCcw className="w-4 h-4" /> Ver do começo</button>
              </>
            )}
          </div>
        </div>
      )}

      {!empty && (
        <footer className="shrink-0 h-16 flex items-center gap-4 px-4">
          <button type="button" data-testid="manual-prev" disabled={at === 0} onClick={() => go(at - 1)} className={quiet}>
            <ArrowLeft className="w-4 h-4" /> <span className="max-[640px]:sr-only">Anterior</span>
          </button>
          <div className="flex-1 min-w-0">
            <input
              type="range"
              min={0}
              max={end}
              value={at}
              aria-label="Passo do manual"
              aria-valuetext={at === 0 ? 'Capa' : at === end ? 'Conferência final' : `Passo ${at} de ${steps.length}`}
              onChange={(e) => go(Number(e.target.value))}
              style={{ accentColor: '#00658c' }}
              className="w-full"
            />
            <p data-testid="manual-place" className="text-center text-[12px]">{at === 0 ? 'Capa' : at === end ? 'Conferência final' : `Passo ${at} de ${steps.length}`}</p>
          </div>
          <button type="button" data-testid="manual-next" disabled={at === end} onClick={() => go(at + 1)} className={strong}>
            <span className="max-[640px]:sr-only">Próximo</span> <ArrowRight className="w-4 h-4" />
          </button>
        </footer>
      )}
      {photos && <Paper manual={manual} name={name} photos={photos} />}
    </section>
  );
}
