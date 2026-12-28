import { draw, hash, question, rng } from './bank/index.js';
import { ESSAYS, type Essay } from './bank/discursivas.js';
import { DEGREES, DEGREE_IDS, isDegree, subjectsOf, type CourseId } from './bank/grades.js';
import { AREAS, SUBJECT, SUBJECTS, isSubject, type AreaId } from './bank/subjects.js';
import type { Lang, Level, Question, SubjectId } from './bank/types.js';
import { CODE_LANGS, PROBLEMS, languagesOf, type CodeLang, type Problem } from './code/problems.js';
import { SQL_PROBLEMS, type SqlProblem } from './code/sql.js';
import type { ExamKind } from './data.js';

export const LANGS: Record<Lang, string> = { ...CODE_LANGS, sql: 'SQL' };
export const LEVELS: Record<Level, string> = { 1: 'Fácil', 2: 'Médio', 3: 'Difícil' };

export interface ExamConfig {
  kind: ExamKind;
  subjects: SubjectId[];
  levels: Level[];
  langs: Lang[];
  count: number;
  /** 0 = sem limite. */
  minutes: number;
  seed: number;
  /** Prova com regra própria; sem isto, é uma prova comum de marcar. */
  model?: Model;
  /** O curso, nas provas que seguem a grade dele. */
  course?: CourseId;
  /** Revisão de erros: exatamente estas questões. */
  ids?: string[];
}

/** enade e poscomp seguem a divisão das provas reais; vidas acaba no terceiro erro; escrita é só de questões discursivas. */
export type Model = 'enade' | 'poscomp' | 'vidas' | 'leitura' | 'escrita' | 'erros' | 'desafio';
export const MODELS: Record<Model, string> = {
  enade: 'No formato do ENADE',
  poscomp: 'No formato do POSCOMP',
  vidas: 'Três vidas',
  leitura: 'Leitura de código',
  escrita: 'Prova discursiva',
  erros: 'Revisão dos meus erros',
  desafio: 'Desafio do dia',
};
export const LIVES = 3;

export const ALL_SUBJECTS = SUBJECTS.map((s) => s.id);
export const ALL_LANGS = Object.keys(LANGS) as Lang[];
export const newSeed = () => crypto.getRandomValues(new Uint32Array(1))[0] >>> 1;

/** Uma questão de cada matéria do curso, até completar 40. */
export const FULL = (seed = newSeed(), course: CourseId | null = null): ExamConfig => ({ kind: 'completo', subjects: subjectsOf(course), levels: [1, 2, 3], langs: ALL_LANGS, count: 40, minutes: 180, seed, ...(course && { course }) });
export const OF_SUBJECT = (s: SubjectId, seed = newSeed()): ExamConfig => ({ kind: 'materia', subjects: [s], levels: [1, 2, 3], langs: ALL_LANGS, count: 10, minutes: 30, seed });

type Preset = Partial<ExamConfig> & Pick<ExamConfig, 'count' | 'minutes'>;
export const preset = (p: Preset, seed = newSeed()): ExamConfig => ({ kind: 'livre', subjects: ALL_SUBJECTS, levels: [1, 2, 3], langs: ALL_LANGS, seed, ...p });

/** Edital do POSCOMP 2026: 20 de Matemática, 30 de Fundamentos e 20 de Tecnologia. */
export const POSCOMP: Array<[name: string, count: number, subjects: SubjectId[]]> = [
  ['Matemática', 20, ['discreta', 'calculo', 'algebra', 'estatistica']],
  ['Fundamentos da computação', 30, ['algoritmos', 'estruturas', 'complexidade', 'grafos', 'paradigmas', 'linguagens', 'poo', 'digitais', 'arquitetura', 'so', 'automatos']],
  ['Tecnologia da computação', 20, ['banco', 'compiladores', 'grafica', 'engsoft', 'ia', 'redes', 'distribuidos']],
];
const FIXED_MODELS: Partial<Record<Model, Preset>> = {
  // Parte específica: 30 de marcar e 1 discursiva. As 4 horas da prova real incluem 15 questões de formação geral
  enade: { count: 30, minutes: 160 },
  poscomp: { count: 70, minutes: 240, subjects: POSCOMP.flatMap(([, , s]) => s) },
  vidas: { count: 60, minutes: 0 },
  desafio: { count: 5, minutes: 10 },
};
export const ofModel = (model: Model, seed?: number, p?: Partial<ExamConfig>): ExamConfig => preset({ count: 10, minutes: 30, ...FIXED_MODELS[model], ...p, model }, seed);

export const ofArea = (area: AreaId, seed?: number) => preset({ count: 20, minutes: 50, subjects: SUBJECTS.filter((s) => s.area === area).map((s) => s.id) }, seed);
export const ofYear = (year: number, seed?: number) => preset({ count: 20, minutes: 50, subjects: SUBJECTS.filter((s) => s.year === year).map((s) => s.id) }, seed);

export const ENADE = (course: CourseId | null, seed?: number) => ofModel('enade', seed, { subjects: DEGREES[course ?? 'cc'].enade, course: course ?? 'cc' });
/** As mesmas cinco questões no dia, para todo mundo do curso. */
export const DAILY = (day: string, course: CourseId | null) => ofModel('desafio', hash(`${day}${course ?? ''}`) >>> 1, { subjects: subjectsOf(course), ...(course && { course }) });
export const ofPeriod = (course: CourseId, period: number, seed?: number) => preset({ count: 20, minutes: 50, subjects: [...new Set(DEGREES[course].periods[period - 1].flatMap(([, , s]) => s))] }, seed);

const same = (a: SubjectId[], b: SubjectId[]) => a.length === b.length && a.every((x) => b.includes(x));
/** O nome da prova, a partir da própria configuração. */
export function examTitle(c: ExamConfig): string {
  if (c.kind === 'completo') return c.course ? `Simulado completo de ${DEGREES[c.course].short}` : 'Simulado completo';
  if (c.kind === 'materia') return `Prova de ${SUBJECT[c.subjects[0]].name}`;
  if (c.kind === 'pratico') return 'Simulado de código';
  if (c.model === 'leitura') return `Leitura de código em ${c.langs.map((l) => LANGS[l]).join(', ')}`;
  if (c.model === 'enade' && c.course) return `ENADE de ${DEGREES[c.course].short}`;
  if (c.model) return MODELS[c.model];
  const area = Object.entries(AREAS).find(([id]) => same(c.subjects, ofArea(id as AreaId, 1).subjects));
  if (area) return `Simulado de ${area[1].name}`;
  const year = [1, 2, 3, 4].find((y) => same(c.subjects, ofYear(y, 1).subjects));
  if (year) return `Simulado do ${year}º ano`;
  for (const id of DEGREE_IDS) {
    const p = DEGREES[id].periods.findIndex((_, i) => same(c.subjects, ofPeriod(id, i + 1, 1).subjects));
    if (p >= 0) return `Simulado do ${p + 1}º período`;
  }
  return 'Simulado montado';
}
/** Vai no campo da matéria do banco, para o histórico saber que prova foi. */
export const examTag = (c: ExamConfig): string | null => (c.kind === 'materia' ? c.subjects[0] : c.model ? `modelo-${c.model}` : null);
export const modelOf = (tag: string | null): string | null => {
  const m = tag?.startsWith('modelo-') ? tag.slice(7) : '';
  return Object.hasOwn(MODELS, m) ? MODELS[m as Model] : null;
};

const KINDS: ExamKind[] = ['livre', 'completo', 'materia', 'pratico'];

/** A prova cabe no endereço: quem abre o mesmo link recebe as mesmas questões na mesma ordem. */
export const toCode = (c: ExamConfig): string => {
  const subjects = c.subjects.length === ALL_SUBJECTS.length ? '*' : c.subjects.join('.');
  return [KINDS.indexOf(c.kind), c.count, c.minutes, c.levels.join(''), c.langs.length === ALL_LANGS.length ? '*' : c.langs.join('.'), subjects, c.seed.toString(36), ...(c.model ? [c.model] : c.course ? [c.course] : []), ...(c.model && c.course ? [c.course] : []), ...(c.ids ? [c.ids.join('~')] : [])].join('_');
};

export function fromCode(text: string): ExamConfig | null {
  const [kind, count, minutes, levels, langs, subjects, seed, model, ids] = text.split('_');
  const c = {
    kind: KINDS[Number(kind)],
    count: Number(count),
    minutes: Number(minutes),
    levels: [...new Set(levels ?? '')].map(Number).filter((l): l is Level => l === 1 || l === 2 || l === 3),
    langs: langs === '*' ? ALL_LANGS : (langs ?? '').split('.').filter((l): l is Lang => Object.hasOwn(LANGS, l)),
    subjects: subjects === '*' ? ALL_SUBJECTS : [...new Set((subjects ?? '').split('.'))].filter(isSubject),
    seed: Number.parseInt(seed ?? '-', 36),
  };
  const fine = c.kind && Number.isInteger(c.count) && c.count >= 1 && c.count <= 100 && Number.isInteger(c.minutes) && c.minutes >= 0 && c.minutes <= 600 && Number.isSafeInteger(c.seed) && c.levels.length && c.subjects.length && c.langs.length;
  if (!fine) return null;
  // A prova que vale certificado tem formato fixo: ninguém encurta mudando o endereço
  if (c.kind === 'completo') return FULL(c.seed, isDegree(model) ? model : null);
  if (c.kind === 'materia') return OF_SUBJECT(c.subjects[0], c.seed);
  if (model === undefined) return c;
  if (c.kind !== 'livre' || !Object.hasOwn(MODELS, model)) return null;
  const m = model as Model;
  if (m === 'enade') return ENADE(isDegree(ids) ? ids : null, c.seed);
  if (m === 'desafio') return ofModel(m, c.seed, { subjects: c.subjects, ...(isDegree(ids) && { course: ids }) });
  if (FIXED_MODELS[m]) return ofModel(m, c.seed);
  if (m === 'escrita' && c.count > 5) return null;
  if (m !== 'erros') return { ...c, model: m };
  const list = [...new Set((ids ?? '').split('~'))].filter((id) => question(id)).slice(0, 20);
  return list.length ? { ...c, model: m, ids: list, count: list.length } : null;
}

export function buildExam(c: ExamConfig): Question[] {
  if (c.model === 'escrita') return [];
  if (c.ids) return c.ids.map(question).filter((q): q is Question => q !== null);
  if (c.model === 'poscomp') return POSCOMP.flatMap(([, count, subjects], i) => draw({ subjects, levels: c.levels, langs: c.langs }, count, c.seed + i));
  // Fica mais difícil conforme avança
  if (c.model === 'vidas') return ([1, 2, 3] as Level[]).flatMap((level) => draw({ subjects: c.subjects, levels: [level], langs: c.langs }, 20, c.seed + level));
  if (c.model === 'leitura') return draw({ subjects: c.subjects, levels: c.levels, langs: c.langs, code: true }, c.count, c.seed).sort((a, b) => a.level - b.level);
  const list = draw({ subjects: c.subjects, levels: c.levels, langs: c.langs }, c.count, c.seed);
  return c.kind === 'completo' ? list.sort((a, b) => ALL_SUBJECTS.indexOf(a.subject) - ALL_SUBJECTS.indexOf(b.subject)) : list;
}

/** As questões de escrever da prova: uma no formato do ENADE, todas na prova discursiva. */
export function buildEssays(c: ExamConfig): Essay[] {
  const count = c.model === 'enade' ? 1 : c.model === 'escrita' ? c.count : 0;
  return count ? rng(c.seed ^ hash('escrita')).shuffle(ESSAYS.filter((e) => c.subjects.includes(e.subject))).slice(0, count) : [];
}

export type Practice = { lang: CodeLang; problem: Problem } | { lang: 'sql'; problem: SqlProblem };
export function buildPractice(c: ExamConfig): Practice[] {
  const r = rng(c.seed ^ hash('pratico'));
  const pool: Practice[] = [];
  for (const lang of c.langs) {
    if (lang === 'sql') pool.push(...SQL_PROBLEMS.filter((p) => c.levels.includes(p.level)).map((problem) => ({ lang, problem }) as Practice));
    else pool.push(...PROBLEMS.filter((p) => c.levels.includes(p.level) && c.subjects.includes(p.subject) && languagesOf(p).includes(lang)).map((problem) => ({ lang, problem }) as Practice));
  }
  const out: Practice[] = [];
  for (const p of r.shuffle(pool)) if (out.length < c.count && !out.some((o) => o.problem.id === p.problem.id)) out.push(p);
  return out.sort((a, b) => a.problem.level - b.problem.level);
}
