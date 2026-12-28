import { SUBJECT, SUBJECTS, isSubject } from './bank/subjects.js';
import { OUTLINE } from './lessons/outline.js';
import { lessonsDone } from './progress.js';
import { bestStreak, count, ofSubject, percent, sum, type Study } from './data.js';

export type Tier = 'bronze' | 'prata' | 'ouro';
export type Group = 'Questões' | 'Constância' | 'Matérias' | 'Código' | 'Simulados' | 'Robótica';
export interface Medal {
  id: string;
  name: string;
  group: Group;
  tier: Tier;
  how: string;
  have: number;
  need: number;
}

/** Aulas para o certificado da matéria; o banco confere o mesmo número. */
export const LESSONS_FOR_CERTIFICATE = 10;
const ALL_LESSONS = SUBJECTS.reduce((s, { id }) => s + OUTLINE[id].length, 0);
/** Dominar uma matéria: 20 questões com 80% de acerto. */
export const mastered = (study: Study, id: string) => {
  const s = ofSubject(study, id);
  return s.total >= 20 && s.hits / s.total >= 0.8;
};

const solvedIn = (study: Study, lang?: string) => study.done.filter((d) => d.kind === 'codigo' && (!lang || d.item.endsWith(`:${lang}`))).length;

export function medals(study: Study): Medal[] {
  const all = sum(study.answers);
  const hard = sum(study.answers.filter((a) => a.level === 3)).hits;
  const run = bestStreak(study.days);
  const lessons = count(study, 'aula');
  const full = SUBJECTS.filter((s) => mastered(study, s.id)).length;
  const areasSeen = SUBJECTS.filter((s) => ofSubject(study, s.id).total > 0).length;
  const languages = ['python', 'javascript', 'c', 'java', 'sql'].filter((l) => solvedIn(study, l) > 0).length;
  const good = study.exams.filter((e) => e.total >= 10);
  const modules = study.done.filter((d) => d.kind === 'modulo' && (d.score ?? 0) >= 4).length;
  const list: Array<[string, string, Group, Tier, string, number, number]> = [
    ['q1', 'Primeira resposta', 'Questões', 'bronze', 'Responda 1 questão', all.total, 1],
    ['q100', 'Cem questões', 'Questões', 'bronze', 'Responda 100 questões', all.total, 100],
    ['q500', 'Quinhentas questões', 'Questões', 'prata', 'Responda 500 questões', all.total, 500],
    ['q2000', 'Duas mil questões', 'Questões', 'ouro', 'Responda 2.000 questões', all.total, 2000],
    ['d25', 'Sem medo do difícil', 'Questões', 'prata', 'Acerte 25 questões difíceis', hard, 25],
    ['d200', 'Casca grossa', 'Questões', 'ouro', 'Acerte 200 questões difíceis', hard, 200],
    ['s3', 'Três dias seguidos', 'Constância', 'bronze', 'Estude 3 dias seguidos', run, 3],
    ['s7', 'Semana completa', 'Constância', 'prata', 'Estude 7 dias seguidos', run, 7],
    ['s30', 'Mês inteiro', 'Constância', 'ouro', 'Estude 30 dias seguidos', run, 30],
    ['a50', 'Cinquenta dias de estudo', 'Constância', 'ouro', 'Estude em 50 dias, seguidos ou não', study.days.filter((d) => d.total > 0).length, 50],
    ['l1', 'Primeira aula', 'Matérias', 'bronze', 'Termine 1 aula', lessons, 1],
    ['l20', 'Vinte aulas', 'Matérias', 'prata', 'Termine 20 aulas', lessons, 20],
    ['l78', 'Todas as aulas', 'Matérias', 'ouro', `Termine as ${ALL_LESSONS} aulas`, lessons, ALL_LESSONS],
    ['v13', 'Curioso', 'Matérias', 'bronze', 'Responda questões de 13 matérias', areasSeen, 13],
    ['m1', 'Matéria dominada', 'Matérias', 'bronze', '80% de acerto em 20 questões de uma matéria', full, 1],
    ['m8', 'Oito matérias dominadas', 'Matérias', 'prata', '80% de acerto em 8 matérias', full, 8],
    ['m26', 'Grade completa', 'Matérias', 'ouro', '80% de acerto em 26 matérias', full, 26],
    ['c1', 'Funcionou', 'Código', 'bronze', 'Resolva 1 exercício de código', solvedIn(study), 1],
    ['c20', 'Mão na massa', 'Código', 'prata', 'Resolva 20 exercícios de código', solvedIn(study), 20],
    ['c60', 'Fluente', 'Código', 'ouro', 'Resolva 60 exercícios de código', solvedIn(study), 60],
    ['p3', 'Poliglota', 'Código', 'prata', 'Resolva exercícios em 3 linguagens', languages, 3],
    ['p5', 'Cinco linguagens', 'Código', 'ouro', 'Resolva exercícios nas 5 linguagens', languages, 5],
    ['e1', 'Primeiro simulado', 'Simulados', 'bronze', 'Termine 1 simulado', study.exams.length, 1],
    ['e15', 'Ritmo de prova', 'Simulados', 'prata', 'Termine 15 simulados', study.exams.length, 15],
    ['e80', 'Acima de 80%', 'Simulados', 'prata', 'Faça 80% em um simulado de 10 questões ou mais', good.filter((e) => e.hits / e.total >= 0.8).length, 1],
    ['e100', 'Gabaritou', 'Simulados', 'ouro', 'Acerte tudo em um simulado de 10 questões ou mais', good.filter((e) => e.hits === e.total).length, 1],
    ['r1', 'Primeiro projeto real', 'Robótica', 'bronze', 'Faça 1 projeto real funcionar no laboratório', count(study, 'projeto'), 1],
    ['r25', 'Vinte e cinco projetos', 'Robótica', 'prata', 'Faça 25 projetos reais funcionarem', count(study, 'projeto'), 25],
    ['r100', 'Cem projetos', 'Robótica', 'ouro', 'Faça 100 projetos reais funcionarem', count(study, 'projeto'), 100],
    ['i5', 'Missão cumprida', 'Robótica', 'bronze', 'Conclua 5 missões do laboratório', count(study, 'missao'), 5],
    ['o14', 'Curso de robótica', 'Robótica', 'ouro', 'Passe no quiz dos 14 módulos de Aprender', modules, 14],
  ];
  return list.map(([id, name, group, tier, how, have, need]) => ({ id, name, group, tier, how, have: Math.min(have, need), need }));
}

export interface Track {
  id: string;
  name: string;
  how: string;
  /** De 0 a 1. */
  progress: number;
  parts: Array<{ text: string; ok: boolean }>;
}

const CODE_TRACKS = { python: 'Python', javascript: 'JavaScript', c: 'C', java: 'Java', sql: 'SQL' };

export function trackName(id: string): string {
  const [kind, item] = id.split(':');
  if (kind === 'materia' && isSubject(item)) return SUBJECT[item].name;
  if (kind === 'codigo') return `Programação em ${CODE_TRACKS[item as 'python'] ?? item}`;
  if (id === 'computacao') return 'Simulado completo de Computação';
  if (id === 'robotica') return 'Robótica, dos circuitos à competição';
  return `${id.replace('projetos-', '')} projetos reais de automação`;
}

/** As mesmas regras do banco, que é quem emite de verdade (issue_certificate). */
export function tracks(study: Study): Track[] {
  const make = (id: string, how: string, parts: Array<[string, number, number]>): Track => ({
    id,
    name: trackName(id),
    how,
    progress: parts.reduce((s, [, have, need]) => s + Math.min(1, have / need), 0) / parts.length,
    parts: parts.map(([text, have, need]) => ({ text: need > 1 ? `${text} (${Math.min(have, need)} de ${need})` : text, ok: have >= need })),
  });
  const modules = study.done.filter((d) => d.kind === 'modulo' && (d.score ?? 0) >= 4).length;
  const passed = (kind: string, min: number, subject?: string) => Number(study.exams.some((e) => e.kind === kind && e.total >= min && e.hits * 10 >= e.total * 7 && (!subject || e.subject === subject)));
  return [
    make('computacao', 'Prova com 40 questões das matérias do seu curso', [['Fazer 70% no simulado completo', passed('completo', 35), 1]]),
    ...Object.keys(CODE_TRACKS).map((l) => make(`codigo:${l}`, 'Exercícios que passam em todos os testes', [['Exercícios resolvidos', solvedIn(study, l), l === 'sql' ? 10 : 15]])),
    make('robotica', 'Módulos da aba Aprender do laboratório', [['Módulos com 4 acertos ou mais no quiz', modules, 14]]),
    ...[25, 60, 100].map((n) => make(`projetos-${n}`, 'Projetos reais do laboratório funcionando', [['Projetos feitos', count(study, 'projeto'), n]])),
    ...SUBJECTS.map((s) =>
      make(`materia:${s.id}`, `${LESSONS_FOR_CERTIFICATE} aulas e a prova da matéria`, [
        ['Aulas terminadas', lessonsDone(study, s.id), LESSONS_FOR_CERTIFICATE],
        ['Fazer 70% na prova da matéria', passed('materia', 10, s.id), 1],
      ]),
    ),
  ];
}

export { percent };
