import { Check, ChevronRight } from 'lucide-react';
import { useOf, type PartKey } from '../challenges/parts.js';
import { useChallengeProgress } from '../challenges/progress.js';
import { nextChallenge, sceneOf, SCENES } from '../challenges/scenes.js';
import { LEVELS, type Challenge } from '../challenges/types.js';
import { findModule } from '../learn/modules.js';
import { PART_GUIDE } from '../learn/partGuide.js';
import { PROJECT_LESSONS } from '../learn/projectLessons.js';
import { useUiStore } from '../store/useUiStore.js';
import { PartThumb } from './ChallengeStage.js';
import { HousePhoto } from './HousePhoto.js';

const open = (id: string) => useUiStore.getState().openLesson(id);

function PartRow({ part, device }: { part: PartKey; device?: string }) {
  const { componentId, label } = useOf(part);
  return (
    <li>
      <button type="button" data-testid={`lesson-part-${part}`} onClick={() => open(`peca:${componentId}`)} className="w-full py-3 flex items-start gap-4 text-left border-b border-line hover:bg-panel">
        <PartThumb part={part} />
        <span className="flex-1 min-w-0">
          <span className="block text-[15px] font-medium">
            {label}
            {device && <span className="font-normal text-ink-2"> ({device.toLowerCase()})</span>}
          </span>
          <span className="block mt-0.5 text-[14px] leading-relaxed text-ink-2">{PART_GUIDE[componentId][1]}</span>
        </span>
        <ChevronRight className="mt-1 w-4 h-4 shrink-0 text-ink-2" />
      </button>
    </li>
  );
}

/** Aula de um projeto: as peças em jogo, a ideia, onde ela existe e o que experimentar. */
export function ProjectLessonPage({ challenge }: { challenge: Challenge }) {
  const done = useChallengeProgress((s) => s.done.includes(challenge.id));
  const lesson = challenge.lesson ?? PROJECT_LESSONS[challenge.id];
  const study = findModule(challenge.study)!;
  const next = nextChallenge(challenge);
  const place = SCENES[sceneOf(challenge)];
  const title = 'text-[18px] font-semibold';
  const text = 'mt-2 max-w-[68ch] text-[15px] leading-relaxed';
  const enter = () => useUiStore.getState().setStage({ challengeId: challenge.id, mode: 'plan' });
  return (
    <article data-testid="project-lesson">
      <p className="text-[13px] text-ink-2">
        {place.name}, {LEVELS[challenge.level].toLowerCase()}
        {done && (
          <span className="ml-3 text-ok-ink">
            <Check className="inline mr-1 w-3.5 h-3.5" />
            Concluído
          </span>
        )}
      </p>
      <h1 className="text-[32px] font-bold tracking-tight">{challenge.title}</h1>
      <div className="mt-4 grid md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-6 items-center">
        <HousePhoto key={challenge.id} id={challenge.id} className="w-full aspect-[2/1] rounded-lg" />
        <div>
          <p className="text-[15px] leading-relaxed">“{challenge.brief}”</p>
          <p className="mt-3 text-[14px] leading-relaxed text-ink-2">{challenge.goal}</p>
          <button type="button" data-testid="lesson-enter" onClick={enter} className="mt-4 min-h-10 px-4 rounded-md bg-accent-solid hover:bg-accent-solid/85 text-white text-[14px] font-medium">
            Entrar {place.at}
          </button>
        </div>
      </div>

      <section className="mt-10">
        <h2 className={title}>A ideia: {lesson.idea.charAt(0).toLowerCase() + lesson.idea.slice(1)}</h2>
        <p className={text}>{lesson.text}</p>
      </section>

      <section className="mt-10 max-w-[76ch]">
        <h2 className={title}>Como {place.the.toLowerCase()} sente</h2>
        <p className={`${text} text-ink-2`}>Só uma peça de cada lista resolve bem. Leia como elas funcionam e escolha a sua.</p>
        {challenge.sensors.map((s) => (
          <div key={s.ask} className="mt-5">
            <h3 className="text-[15px] font-medium">{s.ask}</h3>
            <ul className="mt-1 border-t border-line">
              {s.options.map((part) => (
                <PartRow key={part} part={part} />
              ))}
            </ul>
          </div>
        ))}
      </section>

      <section className="mt-10 max-w-[76ch]">
        <h2 className={title}>Como {place.the.toLowerCase()} responde</h2>
        <ul className="mt-2 border-t border-line">
          {challenge.outputs.map((o) => (
            <PartRow key={o.part} part={o.part} device={o.label} />
          ))}
        </ul>
      </section>

      <section className="mt-10">
        <h2 className={title}>No mundo real</h2>
        <p className={text}>{lesson.real}</p>
      </section>
      <section className="mt-10">
        <h2 className={title}>Quando funcionar, experimente</h2>
        <p className={text}>{lesson.tryIt}</p>
      </section>

      <nav aria-label="Continuar" className="mt-10 flex flex-wrap gap-2">
        <button type="button" onClick={() => open(study.id)} className="min-h-10 px-4 rounded-md bg-raised hover:bg-raised/70 text-[14px]">
          Estudar: {study.title}
        </button>
        {next && (
          <button type="button" data-testid="lesson-next" onClick={() => open(`projeto:${next.id}`)} className="min-h-10 px-4 rounded-md bg-raised hover:bg-raised/70 text-[14px]">
            Próxima aula: {next.title}
          </button>
        )}
      </nav>
    </article>
  );
}
