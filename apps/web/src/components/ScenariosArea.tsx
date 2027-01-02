import { AreaBanner } from './AreaBanner.js';
import { useState } from 'react';
import { Check, ListChecks } from 'lucide-react';
import { useOf } from '../challenges/parts.js';
import { lastLevel, lastScene, rememberLevel, rememberScene } from '../challenges/lastScene.js';
import type { SceneId } from '../challenges/places.js';
import { useChallengeProgress } from '../challenges/progress.js';
import { ALL_CHALLENGES, findChallenge, SCENE_IDS, sceneOf, SCENES } from '../challenges/scenes.js';
import { LEVELS, type Level } from '../challenges/types.js';
import { useUiStore } from '../store/useUiStore.js';
import { LANGUAGE_NAMES } from './ChallengeStage.js';
import { HousePhoto } from './HousePhoto.js';

const plain = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const LEVEL_IDS = Object.keys(LEVELS) as Level[];

function Bar({ value, total }: { value: number; total: number }) {
  return (
    <span aria-hidden className="block h-1.5 rounded-full bg-raised overflow-hidden">
      <span className={`block h-full rounded-full ${value === total ? 'bg-ok' : 'bg-accent-solid'}`} style={{ width: `${(value / total) * 100}%` }} />
    </span>
  );
}

/** Vitrine dos projetos: escolher o cenário, ver os objetivos dele e entrar em um projeto. */
export function ScenariosArea() {
  const done = useChallengeProgress((s) => s.done);
  const [scene, setScene] = useState<SceneId>(() => {
    const recent = findChallenge(done[done.length - 1]);
    return lastScene() ?? (recent ? sceneOf(recent) : 'casa');
  });
  const [level, pickLevel] = useState<Level | null>(lastLevel);
  const setLevel = (id: Level | null) => {
    rememberLevel(id);
    pickLevel(id);
  };
  const [search, setSearch] = useState('');
  const { setStage } = useUiStore.getState();
  const info = SCENES[scene];
  const words = plain(search).split(/\s+/).filter(Boolean);
  // A busca olha em todos os cenários
  const shown = (words.length ? ALL_CHALLENGES : info.challenges).filter((c) => {
    if (level && c.level !== level) return false;
    const text = plain([c.title, c.summary, c.brief, SCENES[sceneOf(c)].name, ...c.sensors.map((s) => useOf(s.part).label), ...c.outputs.map((o) => useOf(o.part).label)].join(' '));
    return words.every((w) => text.includes(w));
  });
  const next = info.challenges.find((c) => !done.includes(c.id));
  const progress = (id: SceneId, of?: Level) => {
    const all = SCENES[id].challenges.filter((c) => !of || c.level === of);
    return { value: all.filter((c) => done.includes(c.id)).length, total: all.length };
  };
  const count = progress(scene).value;
  const choose = (id: SceneId) => {
    rememberScene(id);
    setScene(id);
    setLevel(null);
    setSearch('');
  };

  return (
    <>
      <AreaBanner title="Projetos reais">
        Escolha um cenário e ouça o problema de quem vive ali. Você decide a peça e o lugar, monta, programa e volta para ver se funcionou.
      </AreaBanner>

      <ul aria-label="Cenários" className="mt-6 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {SCENE_IDS.map((id) => {
          const { value, total } = progress(id);
          return (
            <li key={id} className="max-sm:first:col-span-2">
              <button type="button" data-testid={`scene-${id}`} aria-pressed={scene === id} onClick={() => choose(id)} className={`w-full h-full rounded-lg overflow-hidden text-left border-2 ${scene === id ? 'border-accent bg-accent/10' : 'border-transparent bg-panel hover:bg-raised'}`}>
                <HousePhoto id={SCENES[id].challenges[1].id} className="w-full aspect-[2/1]" />
                <span className="block p-3">
                  <span className="flex items-baseline gap-2">
                    <span className="flex-1 text-[15px] font-medium">{SCENES[id].name}</span>
                    <span className="text-[12px] text-ink-2 tabular-nums">
                      {value} de {total}
                    </span>
                  </span>
                  <span className="block mt-2">
                    <Bar value={value} total={total} />
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      <div className="mt-9 flex items-center gap-3">
        <h2 className="text-[18px] font-semibold mr-auto">{info.name}</h2>
        <button type="button" data-testid="scenario-kit" onClick={() => useUiStore.getState().setInventory({ kit: scene })} className="h-9 px-3.5 rounded-md bg-panel hover:bg-raised text-[13px] inline-flex items-center gap-2">
          <ListChecks className="w-4 h-4" /> Kit de peças
        </button>
      </div>
      <p className="mt-0.5 max-w-[62ch] text-[14px] text-ink-2">{info.intro}</p>

      {next && (
        <button type="button" data-testid="scenario-next" onClick={() => setStage({ challengeId: next.id, mode: 'plan' })} className="mt-4 w-full rounded-lg overflow-hidden bg-panel hover:bg-raised text-left flex flex-col md:flex-row">
          <HousePhoto key={next.id} id={next.id} className="md:w-[46%] aspect-[2/1] shrink-0" />
          <span className="flex-1 p-5 flex flex-col justify-center">
            <span className="block text-[13px] text-ink-2">{count === 0 ? 'Comece por este' : `${count} de ${info.challenges.length} concluídos. Agora:`}</span>
            <span className="block mt-0.5 text-[18px] font-semibold">{next.title}</span>
            <span className="block mt-1 max-w-[56ch] text-[14px] leading-snug text-ink-2">“{next.brief}”</span>
            <span className="mt-4 self-start h-10 px-5 rounded-md bg-accent-solid text-white text-[14px] font-medium grid place-items-center">Entrar {info.at}</span>
          </span>
        </button>
      )}

      <h3 className="mt-8 text-[15px] font-medium">Objetivos {info.of}</h3>
      <div className="mt-2 grid sm:grid-cols-3 gap-3">
        {LEVEL_IDS.map((id) => {
          const { value, total } = progress(scene, id);
          return (
            <button key={id} type="button" data-testid={`level-${id}`} aria-pressed={level === id} onClick={() => setLevel(level === id ? null : id)} className={`p-3.5 rounded-lg text-left border-2 ${level === id ? 'border-accent bg-accent/10' : 'border-transparent bg-panel hover:bg-raised'}`}>
              <span className="flex items-center gap-2 text-[12px] text-ink-2 tabular-nums">
                <span className="flex-1">{LEVELS[id]}</span>
                {value === total ? (
                  <span className="flex items-center gap-1 text-ok-ink">
                    <Check className="w-3.5 h-3.5" />
                    Conquistado
                  </span>
                ) : (
                  `${value} de ${total}`
                )}
              </span>
              <span className="block mt-0.5 mb-2.5 text-[14px] font-medium">{info.goals[id]}</span>
              <Bar value={value} total={total} />
            </button>
          );
        })}
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-2">
        <button type="button" data-testid="level-todos" aria-pressed={level === null} onClick={() => setLevel(null)} className={`h-9 px-3.5 rounded-full text-[13px] ${level === null ? 'bg-accent-solid text-white' : 'bg-panel text-ink-2 hover:bg-raised hover:text-ink'}`}>
          Todos os níveis
        </button>
        <input type="search" value={search} onChange={(e) => {
            // Busca nova começa em todos os níveis
            if (!search) setLevel(null);
            setSearch(e.target.value);
          }} aria-label="Procurar projeto" placeholder="Procurar em todos: trem, servo…" className="h-9 w-full sm:w-64 sm:ml-auto px-3 rounded-md bg-input border border-line text-[13px]" />
      </div>

      <ul className="mt-4 grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {shown.map((c) => (
          <li key={c.id}>
            <button type="button" data-testid={c.id} onClick={() => setStage({ challengeId: c.id, mode: 'plan' })} className="w-full h-full rounded-lg overflow-hidden bg-panel hover:bg-raised text-left flex flex-col">
              <HousePhoto id={c.id} className="w-full aspect-[2/1]" />
              <span className="flex-1 p-4 flex flex-col">
                <span className="text-[15px] font-medium">{c.title}</span>
                <span className="mt-0.5 text-[13px] leading-snug text-ink-2">{c.summary}</span>
                <span className="mt-auto pt-3 text-[12px] text-ink-2 flex items-center gap-1.5">
                  {words.length > 0 && `${SCENES[sceneOf(c)].name}, `}
                  {LEVELS[c.level]}, {LANGUAGE_NAMES[c.language.best]}
                  {done.includes(c.id) && (
                    <span className="ml-auto flex items-center gap-1 text-ok-ink">
                      <Check className="w-3.5 h-3.5" />
                      Concluído
                    </span>
                  )}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      {shown.length === 0 && <p className="mt-4 text-[13px] text-ink-2">Nenhum projeto com essa busca. Tente outra palavra ou outro nível.</p>}
      <p className="mt-6 text-[13px] text-ink-2">Alarmes, máquinas, equipamentos de saúde e rede elétrica de verdade precisam de peças certificadas e de um profissional. Aqui você aprende como eles pensam.</p>
    </>
  );
}
