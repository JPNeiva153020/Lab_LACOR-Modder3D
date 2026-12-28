import type { Lang, SubjectId } from '../bank/types.js';
import type { VizId } from '../viz/index.js';
import { AVANCADO } from './avancado.js';
import { MAQUINAS } from './maquinas.js';
import { MATEMATICA } from './matematica.js';
import { PROGRAMAR } from './programar.js';
import { SISTEMAS_AULAS } from './sistemas.js';
import type { SubjectLessons } from './types.js';

export const LESSONS = { ...PROGRAMAR, ...MATEMATICA, ...MAQUINAS, ...SISTEMAS_AULAS, ...AVANCADO } as Record<SubjectId, SubjectLessons>;

export type Block =
  | { kind: 'text'; text: string }
  | { kind: 'title'; text: string }
  | { kind: 'list'; items: string[] }
  | { kind: 'code'; lang: Lang; text: string; run: boolean }
  | { kind: 'viz'; id: VizId };

export function parseLesson(body: string): Block[] {
  const out: Block[] = [];
  const lines = body.trim().split('\n');
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!line.trim()) continue;
    if (line.startsWith('```')) {
      const [lang, run] = line.slice(3).split(' ');
      const code: string[] = [];
      while (lines[++i] !== '```') {
        if (i >= lines.length) throw new Error('Código sem fim na aula');
        code.push(lines[i]);
      }
      out.push({ kind: 'code', lang: lang as Lang, text: code.join('\n'), run: run === 'rodar' });
    } else if (line.startsWith('- ')) {
      const items = [line.slice(2)];
      while (lines[i + 1]?.startsWith('- ')) items.push(lines[++i].slice(2));
      out.push({ kind: 'list', items });
    } else if (line.startsWith('## ')) out.push({ kind: 'title', text: line.slice(3) });
    else if (/^@[a-z]+$/.test(line)) out.push({ kind: 'viz', id: line.slice(1) as VizId });
    else out.push({ kind: 'text', text: line });
  }
  return out;
}
