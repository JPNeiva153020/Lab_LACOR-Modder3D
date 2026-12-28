import { useMemo, useState } from 'react';
import { ArrowLeft, ChevronDown, ChevronUp } from 'lucide-react';
import { AREAS, SUBJECTS } from '../bank/subjects.js';
import { bestStreak, count, lastDays, ofSubject, percent, sum, today, type Study } from '../data.js';
import { trackName } from '../awards.js';
import { OUTLINE } from '../lessons/outline.js';
import { lessonsDone } from '../progress.js';
import type { Remote } from '../remote.js';
import { Bar, CARD, FIELD, PLAIN, Title } from '../ui.js';
import { DayChart } from './DayChart.js';
import { ExamList } from './ExamPage.js';
import { WonMedals } from './MedalsPage.js';

/** Uma pessoa na lista do professor ou da administração. */
export interface Line {
  id: string;
  name: string;
  email?: string;
  hits: number;
  total: number;
  week: number;
  activeDays: number;
  lastDay: string | null;
  subjects: Record<string, [number, number]>;
  lessons: number;
  codes: number;
  projects: number;
  exams: number;
  examScore: number | null;
  certificates: number;
}

export function Loading({ of }: { of: Remote<unknown> }) {
  return of.error ? (
    <div className={CARD} role="alert">
      <p className="text-[15px]">{of.error}</p>
      <button type="button" className={`${PLAIN} mt-3`} onClick={of.again}>
        Tentar de novo
      </button>
    </div>
  ) : (
    <p className="text-[15px] text-ink-2" role="status">
      Carregando…
    </p>
  );
}

const ago = (day: string | null) => {
  if (!day) return 'nunca';
  const n = Math.round((Date.parse(today()) - Date.parse(day)) / 86_400_000);
  return n <= 0 ? 'hoje' : n === 1 ? 'ontem' : `há ${n} dias`;
};
const COLUMNS: Array<[string, (l: Line) => number | string, (l: Line) => string]> = [
  ['Nome', (l) => l.name.toLowerCase(), (l) => l.name],
  ['Último estudo', (l) => l.lastDay ?? '', (l) => ago(l.lastDay)],
  ['Questões', (l) => l.total, (l) => l.total.toLocaleString('pt-BR')],
  ['Nos últimos 7 dias', (l) => l.week, (l) => String(l.week)],
  ['Acerto', (l) => (l.total ? percent(l) : -1), (l) => (l.total ? `${percent(l)}%` : '')],
  ['Aulas', (l) => l.lessons, (l) => String(l.lessons)],
  ['Códigos', (l) => l.codes, (l) => String(l.codes)],
  ['Projetos', (l) => l.projects, (l) => String(l.projects)],
  ['Simulados', (l) => l.examScore ?? -1, (l) => (l.exams ? `${l.exams} (média ${l.examScore}%)` : '0')],
  ['Certificados', (l) => l.certificates, (l) => String(l.certificates)],
];

function download(lines: Line[], name: string): void {
  // O Excel em português separa por ponto e vírgula; célula que começa com = + - @ viraria fórmula
  const cell = (v: string) => `"${(/^[=+\-@\t\r]/.test(v) ? `'${v}` : v).replaceAll('"', '""')}"`;
  const mail = lines.some((l) => l.email);
  const rows = [[...(mail ? ['E-mail'] : []), ...COLUMNS.map(([h]) => h)], ...lines.map((l) => [...(mail ? [l.email ?? ''] : []), ...COLUMNS.map(([, , show]) => show(l))])];
  const url = URL.createObjectURL(new Blob([`\ufeff${rows.map((r) => r.map(cell).join(';')).join('\r\n')}`], { type: 'text/csv' }));
  Object.assign(document.createElement('a'), { href: url, download: `${name}.csv` }).click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export function PeopleTable({ lines, file, onOpen }: { lines: Line[]; file: string; onOpen: (l: Line) => void }) {
  const [by, setBy] = useState({ col: 2, down: true });
  const [find, setFind] = useState('');
  const shown = useMemo(() => {
    const plain = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
    const key = COLUMNS[by.col][1];
    return lines
      .filter((l) => plain(`${l.name} ${l.email ?? ''}`).includes(plain(find)))
      .sort((a, b) => {
        const [x, y] = [key(a), key(b)];
        const d = typeof x === 'string' ? x.localeCompare(String(y)) : x - Number(y);
        return by.down ? -d : d;
      });
  }, [lines, by, find]);
  return (
    <div className={CARD}>
      <div className="flex flex-wrap gap-3 mb-3">
        <input type="search" value={find} onChange={(e) => setFind(e.target.value)} placeholder="Procurar pessoa" aria-label="Procurar pessoa" className={`${FIELD} flex-1 min-w-[200px]`} />
        <button type="button" className={PLAIN} onClick={() => download(shown, file)}>
          Baixar planilha
        </button>
      </div>
      <div className="overflow-x-auto max-h-[560px]">
        <table className="w-full text-left text-[14px] tabular-nums" data-testid="people">
          <thead className="sticky top-0 bg-panel">
            <tr>
              {COLUMNS.map(([h], i) => (
                <th key={h} className="font-normal pr-5 py-1 whitespace-nowrap" aria-sort={by.col === i ? (by.down ? 'descending' : 'ascending') : undefined}>
                  <button type="button" className={`min-h-9 inline-flex items-center gap-1 text-[13px] hover:text-ink ${by.col === i ? 'text-ink' : 'text-ink-2'}`} onClick={() => setBy({ col: i, down: by.col === i ? !by.down : i !== 0 })}>
                    {h}
                    {by.col === i && (by.down ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />)}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {shown.map((l) => (
              <tr key={l.id} className="border-t border-line hover:bg-raised">
                {COLUMNS.map(([h, , show], i) => (
                  <td key={h} className="pr-5 py-2.5 whitespace-nowrap">
                    {i === 0 ? (
                      <button type="button" className="text-left hover:underline" onClick={() => onOpen(l)}>
                        {l.name}
                        {l.email && <span className="block text-[13px] text-ink-2">{l.email}</span>}
                      </button>
                    ) : (
                      show(l)
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {!shown.length && <p className="py-3 text-[14px] text-ink-2">Ninguém com esse nome.</p>}
      </div>
    </div>
  );
}

/** Com menos respostas que isto, o acerto ainda não diz nada sobre o grupo. */
const ENOUGH = 10;
/** Acerto do grupo por matéria, do pior para o melhor: mostra o que retomar na aula. */
export function GroupSubjects({ lines }: { lines: Line[] }) {
  const list = SUBJECTS.map((s) => ({ s, x: sum(lines.map((l) => ({ hits: l.subjects[s.id]?.[0] ?? 0, total: l.subjects[s.id]?.[1] ?? 0 }))) }))
    .filter(({ x }) => x.total > 0)
    .sort((a, b) => Number(a.x.total < ENOUGH) - Number(b.x.total < ENOUGH) || percent(a.x) - percent(b.x));
  if (!list.length) return <p className="text-[15px] text-ink-2">Ninguém respondeu questões ainda.</p>;
  return (
    <ul className="grid sm:grid-cols-2 gap-x-8 gap-y-3.5">
      {list.map(({ s, x }) => (
        <li key={s.id} className="text-[14px]">
          <div className="flex justify-between gap-3 mb-1.5">
            {s.name}
            <span className="text-ink-2 tabular-nums whitespace-nowrap">
              {x.total < ENOUGH ? `poucas respostas (${x.hits} de ${x.total})` : `${percent(x)}% de ${x.total.toLocaleString('pt-BR')}`}
            </span>
          </div>
          <Bar label={s.name} value={x.hits / x.total} color={AREAS[s.area].color} />
        </li>
      ))}
    </ul>
  );
}

export function Facts({ items }: { items: Array<[string | number, string]> }) {
  return (
    <ul className="mb-7 flex flex-wrap gap-x-10 gap-y-4">
      {items.map(([n, text]) => (
        <li key={text}>
          <span className="block text-[26px] font-semibold leading-tight tabular-nums">{typeof n === 'number' ? n.toLocaleString('pt-BR') : n}</span>
          <span className="text-[14px] text-ink-2">{text}</span>
        </li>
      ))}
    </ul>
  );
}

/** O estudo de uma pessoa, para quem ensina ou administra. */
export function PersonReport({ person, onBack }: { person: Study & { name: string }; onBack: () => void }) {
  const all = sum(person.answers);
  const week = sum(lastDays(person.days, 7));
  const seen = SUBJECTS.filter((s) => ofSubject(person, s.id).total > 0 || lessonsDone(person, s.id) > 0);
  return (
    <div data-testid="person">
      <button type="button" onClick={onBack} className="inline-flex items-center gap-1.5 text-[14px] text-ink-2 hover:text-ink mb-3">
        <ArrowLeft className="w-4 h-4" />
        Voltar à lista
      </button>
      <Title>{person.name}</Title>
      <Facts
        items={[
          [all.total, 'questões respondidas'],
          [`${percent(all)}%`, 'de acerto'],
          [week.total, 'nos últimos 7 dias'],
          [bestStreak(person.days), 'dias seguidos, no melhor momento'],
          [count(person, 'aula'), 'aulas'],
          [count(person, 'codigo'), 'códigos'],
          [count(person, 'projeto'), 'projetos reais'],
        ]}
      />
      <div className="grid lg:grid-cols-2 gap-5">
        <section className={CARD}>
          <h2 className="text-[17px] font-medium mb-3">Atividade</h2>
          <DayChart days={person.days} n={30} />
        </section>
        <section className={CARD}>
          <h2 className="text-[17px] font-medium mb-3">Certificados</h2>
          {person.certificates.length ? (
            <ul className="text-[15px] space-y-2">
              {person.certificates.map((c) => (
                <li key={c.code}>
                  {trackName(c.track)} <span className="text-ink-2 text-[13px]">em {new Date(c.at).toLocaleDateString('pt-BR')}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[14px] text-ink-2">Nenhum certificado ainda.</p>
          )}
        </section>
        <section className={`${CARD} lg:col-span-2`}>
          <h2 className="text-[17px] font-medium mb-4">Por matéria</h2>
          {seen.length ? (
            <ul className="grid sm:grid-cols-2 xl:grid-cols-3 gap-x-8 gap-y-3.5">
              {seen.map((s) => {
                const x = ofSubject(person, s.id);
                const lessons = lessonsDone(person, s.id);
                return (
                  <li key={s.id} className="text-[14px]">
                    <div className="flex justify-between gap-3 mb-1.5">
                      {s.name}
                      <span className="text-ink-2 tabular-nums whitespace-nowrap">
                        {x.total ? `${x.hits} de ${x.total}` : 'sem questões'}, {lessons} de {OUTLINE[s.id].length} aulas
                      </span>
                    </div>
                    <Bar label={s.name} value={x.total ? x.hits / x.total : 0} color={AREAS[s.area].color} />
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="text-[14px] text-ink-2">Nenhuma matéria começada.</p>
          )}
        </section>
        <section className={`${CARD} lg:col-span-2`}>
          <h2 className="text-[17px] font-medium mb-3">Medalhas</h2>
          <WonMedals study={person} />
        </section>
        <section className={`${CARD} lg:col-span-2`}>
          <h2 className="text-[17px] font-medium mb-2">Simulados</h2>
          {person.exams.length ? <ExamList exams={person.exams.slice(0, 30)} /> : <p className="text-[14px] text-ink-2">Nenhum simulado feito.</p>}
        </section>
      </div>
    </div>
  );
}
