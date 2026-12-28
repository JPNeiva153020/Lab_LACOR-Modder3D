import { Suspense, lazy, useState } from 'react';
import { Award, Check, Circle, LoaderCircle } from 'lucide-react';
import { medals, trackName, tracks, type Group, type Medal, type Track } from '../awards.js';
import type { Certificate as Data, Study } from '../data.js';
import { explain } from '../remote.js';
import { api, issue, useStudyStore } from '../store.js';
import { Bar, CARD, FIELD, PLAIN, PRIMARY, Title } from '../ui.js';
import { cloudAvailable } from '../../cloud/config.js';
import { Certificate } from './Certificate.js';

const Medal3D = lazy(() => import('../viz/Medal3D.js'));
const COLORS = { bronze: '#c47a3d', prata: '#aab4c1', ouro: '#e6b32e' };
const TIER = { bronze: 'Bronze', prata: 'Prata', ouro: 'Ouro' };
const engraved = (m: Medal) => (m.need > 1 ? m.need.toLocaleString('pt-BR') : m.id === 'e80' ? '80%' : m.id === 'e100' ? '100%' : '1');

export function MedalIcon({ medal, size = 44 }: { medal: Medal; size?: number }) {
  const won = medal.have >= medal.need;
  const text = engraved(medal);
  return (
    <svg width={size} height={size} viewBox="0 0 44 44" aria-hidden className={won ? '' : 'opacity-45'}>
      <circle cx="22" cy="22" r="19" fill={won ? COLORS[medal.tier] : 'none'} stroke={won ? COLORS[medal.tier] : 'currentColor'} strokeWidth="2.5" />
      <circle cx="22" cy="22" r="15" fill="none" stroke={won ? '#ffffff' : 'currentColor'} strokeOpacity=".5" />
      <text x="22" y="22.5" textAnchor="middle" dominantBaseline="middle" fontSize={text.length > 3 ? 9 : text.length > 2 ? 11 : 14} fontWeight="700" fill={won ? '#2b1d0b' : 'currentColor'}>
        {text}
      </text>
    </svg>
  );
}

/** As medalhas ganhas, para o painel do professor. */
export function WonMedals({ study }: { study: Study }) {
  const won = medals(study).filter((m) => m.have >= m.need);
  if (!won.length) return <p className="text-[14px] text-ink-2">Nenhuma medalha ainda.</p>;
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-3">
      {won.map((m) => (
        <li key={m.id} className="flex items-center gap-2 text-[14px]">
          <MedalIcon medal={m} size={32} />
          {m.name}
        </li>
      ))}
    </ul>
  );
}

function TrackRow({ track, certificate, onOpen }: { track: Track; certificate?: Data; onOpen: (c: Data) => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ready = track.parts.every((p) => p.ok);
  const get = async () => {
    setBusy(true);
    setError(null);
    try {
      onOpen(await issue(track.id));
    } catch (e) {
      setError(explain(e));
    }
    setBusy(false);
  };
  return (
    <li className="py-4 grid md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)_auto] gap-x-6 gap-y-3 items-center" data-testid={`track-${track.id}`}>
      <div>
        <p className="text-[16px] font-medium">{track.name}</p>
        <p className="text-[13px] text-ink-2">{track.how}</p>
      </div>
      <div className="space-y-1.5">
        {track.parts.map((p) => (
          <p key={p.text} className="flex items-center gap-2 text-[14px]">
            {p.ok ? <Check aria-label="Feito" className="w-4 h-4 text-ok-ink shrink-0" /> : <Circle aria-hidden className="w-4 h-4 text-ink-3 shrink-0" />}
            {p.text}
          </p>
        ))}
        <Bar label={`Avanço em ${track.name}`} value={track.progress} />
      </div>
      <div className="md:w-40">
        {certificate ? (
          <button type="button" className={PLAIN} onClick={() => onOpen(certificate)}>
            Ver certificado
          </button>
        ) : (
          ready &&
          cloudAvailable && (
            <button type="button" className={PRIMARY} disabled={busy} onClick={() => void get()}>
              {busy ? <LoaderCircle className="w-4 h-4 animate-spin" /> : <Award className="w-4 h-4" />}
              Emitir
            </button>
          )
        )}
        {error && <p className="mt-2 text-[13px] text-danger-ink">{error}</p>}
      </div>
    </li>
  );
}

function Verify({ onOpen }: { onOpen: (c: Data) => void }) {
  const [code, setCode] = useState('');
  const [message, setMessage] = useState('');
  return (
    <form
      className={`${CARD} mt-8`}
      onSubmit={(e) => {
        e.preventDefault();
        setMessage('Procurando…');
        api()
          .call<Data | null>('check_certificate', { p_code: code })
          .then(
            (c) => {
              setMessage(c ? '' : 'Nenhum certificado com esse código.');
              if (c) onOpen(c);
            },
            (x: unknown) => setMessage(explain(x)),
          );
      }}
    >
      <h2 className="text-[17px] font-medium">Conferir um certificado</h2>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <input aria-label="Código do certificado" value={code} maxLength={16} onChange={(e) => setCode(e.target.value)} placeholder="Código de 10 letras e números" className={`${FIELD} w-72 uppercase placeholder:normal-case`} />
        <button type="submit" className={PLAIN} disabled={code.replace(/[^A-Za-z0-9]/g, '').length !== 10}>
          Conferir
        </button>
        <p role="status" className="text-[14px] text-ink-2">
          {message}
        </p>
      </div>
    </form>
  );
}

export function MedalsPage() {
  const study = useStudyStore((s) => s.study);
  const all = medals(study);
  const won = all.filter((m) => m.have >= m.need);
  const [picked, setPicked] = useState(() => won.at(-1)?.id ?? all[0].id);
  const [open, setOpen] = useState<Data | null>(null);
  const medal = all.find((m) => m.id === picked)!;
  const list = tracks(study);
  const main = list.filter((t) => !t.id.startsWith('materia:'));
  // Matérias já começadas vêm antes; as outras 20 e poucas ficam recolhidas
  const subjects = list.filter((t) => t.id.startsWith('materia:')).sort((a, b) => b.progress - a.progress);
  const row = (t: Track) => <TrackRow key={t.id} track={t} certificate={study.certificates.find((c) => c.track === t.id)} onOpen={setOpen} />;
  return (
    <>
      <Title lead={`${won.length} de ${all.length} medalhas. Elas contam o estudo daqui e o que você faz no laboratório.`}>Medalhas e certificados</Title>
      <div className="grid lg:grid-cols-[320px_minmax(0,1fr)] gap-6 items-start">
        <section className={`${CARD} lg:sticky lg:top-6 text-center`} aria-live="polite">
          <Suspense fallback={<div className="h-[260px]" />}>
            <Medal3D id={medal.id} tier={medal.tier} text={engraved(medal)} won={medal.have >= medal.need} />
          </Suspense>
          <h2 className="mt-2 text-[19px] font-medium">{medal.name}</h2>
          <p className="text-[14px] text-ink-2">
            {TIER[medal.tier]}. {medal.how}.
          </p>
          <div className="mt-4 text-left">
            <Bar label={medal.name} value={medal.have / medal.need} color={COLORS[medal.tier]} />
            <p className="mt-2 text-[13px] text-ink-2 tabular-nums">{medal.have >= medal.need ? 'Conquistada' : `${medal.have.toLocaleString('pt-BR')} de ${medal.need.toLocaleString('pt-BR')}`}</p>
          </div>
        </section>
        <div className="space-y-7">
          {[...new Set(all.map((m) => m.group))].map((group: Group) => (
            <section key={group}>
              <h2 className="text-[16px] font-medium mb-2">{group}</h2>
              <ul className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-2">
                {all
                  .filter((m) => m.group === group)
                  .map((m) => (
                    <li key={m.id}>
                      <button type="button" aria-pressed={m.id === picked} data-testid={`medal-${m.id}`} onClick={() => setPicked(m.id)} className={`w-full h-full p-3 rounded-lg flex items-center gap-3 text-left text-[14px] ${m.id === picked ? 'bg-raised' : 'hover:bg-panel'}`}>
                        <span className="shrink-0">
                          <MedalIcon medal={m} />
                        </span>
                        <span>
                          {m.name}
                          <span className="block text-[12px] text-ink-2 tabular-nums">{m.have >= m.need ? 'Conquistada' : `${m.have.toLocaleString('pt-BR')} de ${m.need.toLocaleString('pt-BR')}`}</span>
                        </span>
                      </button>
                    </li>
                  ))}
              </ul>
            </section>
          ))}
        </div>
      </div>
      <section className="mt-12" aria-labelledby="certificados">
        <h2 id="certificados" className="text-[20px] font-medium">
          Certificados
        </h2>
        <p className="mt-1 text-[15px] text-ink-2 max-w-[70ch]">Terminou uma trilha, emita o certificado com o seu nome e um código para conferência. Ele é interno do laboratório, não é diploma.</p>
        <ul className={`${CARD} py-1! mt-4 divide-y divide-line`}>{main.map(row)}</ul>
        <h3 className="mt-7 mb-3 text-[17px] font-medium">Por matéria</h3>
        <ul className={`${CARD} py-1! divide-y divide-line`}>{subjects.slice(0, 5).map(row)}</ul>
        <details className="mt-3">
          <summary className="cursor-pointer text-[15px] text-accent-ink py-2">Ver as outras {subjects.length - 5} matérias</summary>
          <ul className={`${CARD} py-1! mt-2 divide-y divide-line`}>{subjects.slice(5).map(row)}</ul>
        </details>
      </section>
      {cloudAvailable && <Verify onOpen={setOpen} />}
      {open && <Certificate data={open} onClose={() => setOpen(null)} />}
    </>
  );
}

export { trackName };
