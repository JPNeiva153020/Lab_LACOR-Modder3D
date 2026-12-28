// Lê os cursos em Markdown e gera o índice das aulas e as questões de conferência.
//   node scripts/aulas.mjs          grava os dois arquivos
//   node scripts/aulas.mjs --check  só confere se estão em dia
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const STUDIES = join(import.meta.dirname, '../apps/web/src/estudos');
const COURSES = join(STUDIES, 'lessons/cursos');
const q = (v) => JSON.stringify(v);

/** Divide nas linhas que começam com "# ", menos as que estão dentro de código. */
function split(text) {
  const parts = [''];
  let fence = false;
  for (const line of text.split('\n')) {
    if (line.startsWith('```')) fence = !fence;
    if (!fence && line.startsWith('# ')) parts.push(line.slice(2));
    else parts[parts.length - 1] += `\n${line}`;
  }
  return parts;
}

export function readCourse(id) {
  const fail = (at, why) => {
    throw new Error(`${id}.md, "${at}": ${why}`);
  };
  const text = readFileSync(join(COURSES, `${id}.md`), 'utf8').replaceAll('\r\n', '\n');
  let old = 0;
  const list = split(text).slice(1).map((part) => {
    const lines = part.split('\n');
    // "# Título @12": aula que entrou depois. O número fica com ela para sempre, porque o progresso é guardado por ele
    const [, title, own] = /^(.*?)(?: @(\d+))?$/.exec(lines[0].trim());
    const number = own ? Number(own) : ++old;
    const topics = lines[1]?.startsWith('> ') ? lines[1].slice(2).split(',').map((t) => t.trim()) : [];
    const asks = [];
    let words = 0;
    let codes = 0;
    const heads = [];
    let prose = '';
    let fence = false;
    for (let i = topics.length ? 2 : 1; i < lines.length; i++) {
      const line = lines[i];
      if (line.startsWith('```')) {
        fence = !fence;
        if (fence) codes++;
      } else if (!fence && line.startsWith('? ')) {
        const take = (sign) => {
          const next = lines[++i] ?? '';
          if (!next.startsWith(`${sign} `)) fail(title, `esperava "${sign} " em "${next}", questão "${line}"`);
          return next.slice(2).trim();
        };
        const options = [take('+'), take('-'), take('-'), take('-')];
        if (new Set(options).size !== 4) fail(title, `alternativa repetida em "${line}"`);
        asks.push([Math.min(3, asks.length + 1), title, line.slice(2).trim(), options, take('=')]);
      } else {
        words += line.split(/\s+/).length;
        if (!fence) prose += ` ${line}`;
        if (!fence && line.startsWith('## ')) heads.push(line.slice(3).trim());
        // Os termos em negrito são os que a aula define
        if (!fence) heads.push(...[...line.matchAll(/\*\*([^*]{3,40})\*\*/g)].map((m) => m[1].replace(/[.:,]$/, '')));
      }
    }
    if (fence) fail(title, 'código sem fim');
    return { id: number, title, topics, asks, words, heads: [...new Set(heads)], prose, minutes: Math.round(words / 150 + codes * 1.5 + asks.length) };
  });
  const ids = list.map((l) => l.id).sort((a, b) => a - b);
  if (ids.some((id, i) => id !== i + 1)) fail('aulas', `a numeração tem buraco ou repetição: ${ids.join(' ')}`);
  return list;
}

/** Sem acento e em minúsculas, como a busca compara. */
const fold = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** As palavras que voltam em cada aula e não estão nos subtítulos, menos as que aparecem em aulas demais. */
function wordsOf(courses) {
  const lessons = courses.flatMap(([, list]) => list);
  const seen = new Map();
  for (const l of lessons) {
    l.count = new Map();
    for (const w of fold(l.prose).match(/[a-z][a-z0-9+#-]{3,24}/g) ?? []) l.count.set(w, (l.count.get(w) ?? 0) + 1);
    for (const w of l.count.keys()) seen.set(w, (seen.get(w) ?? 0) + 1);
  }
  for (const l of lessons) {
    const known = fold(`${l.title} ${l.heads.join(' ')}`);
    l.common = [...l.count].filter(([w, n]) => n >= 2 && seen.get(w) < lessons.length / 12 && !known.includes(w)).map(([w]) => w).sort().join(' ');
  }
}

function build() {
  const ids = readdirSync(COURSES).map((f) => f.replace('.md', '')).sort();
  const courses = ids.map((id) => [id, readCourse(id)]);
  wordsOf(courses);
  const note = '// Gerado por scripts/aulas.mjs a partir de lessons/cursos/*.md. Não edite aqui.\n';
  return {
    'lessons/outline.ts': `${note}import type { SubjectId } from '../bank/types.js';\n\nexport interface LessonInfo {\n  /** Número fixo da aula, usado no progresso e no endereço. A ordem na tela é a da lista. */\n  id: number;\n  title: string;\n  minutes: number;\n  /** Assuntos do banco que a conferência também sorteia. */\n  topics: string[];\n}\n\nexport const OUTLINE: Record<SubjectId, LessonInfo[]> = {\n${courses.map(([id, list]) => `  ${id}: [\n${list.map((l) => `    { id: ${l.id}, title: ${q(l.title)}, minutes: ${l.minutes}, topics: ${q(l.topics)} },`).join('\n')}\n  ],`).join('\n')}\n};\n`,
    'bank/aulas.ts': `${note}import type { Raw, SubjectId } from './types.js';\n\nexport const AULAS: Record<SubjectId, Raw[]> = {\n${courses.map(([id, list]) => `  ${id}: [\n${list.flatMap((l) => l.asks).map((a) => `    ${q(a)},`).join('\n')}\n  ],`).join('\n')}\n};\n`,
    'lessons/busca.ts': `${note}/** Subtítulos e termos de cada aula, na ordem do índice; o último texto são as outras palavras dela. */\nexport const INDEX: Record<string, string[][]> = {\n${courses.map(([id, list]) => `  ${id}: [\n${list.map((l) => `    ${q([...l.heads, l.common])},`).join('\n')}\n  ],`).join('\n')}\n};\n`,
  };
}

if (process.argv[1]?.endsWith('aulas.mjs')) {
  const check = process.argv.includes('--check');
  for (const [name, text] of Object.entries(build())) {
    const file = join(STUDIES, name);
    if (!check) writeFileSync(file, text);
    else if (readFileSync(file, 'utf8').replaceAll('\r\n', '\n') !== text) {
      console.error(`${name} está atrasado: rode node scripts/aulas.mjs`);
      process.exitCode = 1;
    }
  }
  if (!check)
    for (const f of readdirSync(COURSES)) {
      const list = readCourse(f.replace('.md', ''));
      console.log(f.padEnd(18), String(list.length).padStart(2), 'aulas', String(list.reduce((s, l) => s + l.words, 0)).padStart(6), 'palavras, menor', Math.min(...list.map((l) => l.words)), list.filter((l) => l.asks.length < 3).map((l) => `SEM 3 QUESTÕES: ${l.title}`).join('; '));
    }
}
