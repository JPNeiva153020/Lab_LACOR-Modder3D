import type { Lang } from '../bank/types.js';
import type { VizId } from '../viz/index.js';

/**
 * Curso em Markdown, um arquivo por matéria (cursos/<matéria>.md).
 * Antes da primeira aula: "mercado: …" e "referencias:" com itens "- ".
 * "# " abre uma aula ("# Título @12" fixa o número de uma aula que entrou no meio) e "> " logo abaixo diz os assuntos do banco que ela cobre. No corpo:
 *   "## " subtítulo, "- " lista, "1. " lista numerada, "|" tabela, "$ " fórmula, "@nome" figura interativa;
 *   ```python mostra código e ```python rodar abre no editor; ```texto é desenho em letras;
 *   ```passos Título é um passo a passo: quadros separados por "---", com a explicação em "> ";
 *   Atividades, corrigidas na hora:
 *     ```ordenar python Título      linhas na ordem certa; a tela embaralha
 *     ```completar python Título    lacunas {{resposta|outra aceita}}
 *     ```ligar Título               um par por linha: termo = significado
 *     ```classificar Título         um grupo por linha: Grupo: item; item
 *   "?? " pergunta para pensar e "== " a resposta dela;
 *   "? " questão da conferência, com "+ " certa, três "- " erradas e "= " o porquê (vai para bank/aulas.ts).
 * Dentro do texto: `código`, **termo** e [nome](https://endereço).
 */
export type ShowLang = Lang | 'typescript' | 'cpp' | 'csharp' | 'go' | 'rust' | 'php' | 'kotlin' | 'swift' | 'ruby' | 'r' | 'html' | 'css' | 'bash' | 'prolog' | 'haskell' | 'json' | 'yaml' | 'assembly' | 'texto';
export type Block =
  | { kind: 'text' | 'title' | 'formula'; text: string }
  | { kind: 'list'; items: string[]; ordered: boolean }
  | { kind: 'table'; head: string[]; rows: string[][] }
  | { kind: 'code'; lang: ShowLang; text: string; run: boolean }
  | { kind: 'steps'; title: string; frames: Array<{ art: string; note: string }> }
  | { kind: 'think'; ask: string; answer: string }
  | { kind: 'viz'; id: VizId }
  | { kind: 'order'; title: string; lang: ShowLang; lines: string[] }
  | { kind: 'fill'; title: string; lang: ShowLang; text: string }
  | { kind: 'match'; title: string; pairs: Array<[string, string]> }
  | { kind: 'sort'; title: string; groups: Array<[string, string[]]> };
export const ACTIVITIES = ['order', 'fill', 'match', 'sort'];
export interface Course {
  market: string;
  references: string[];
  lessons: Array<{ title: string; blocks: Block[] }>;
}

function parseBody(lines: string[]): Block[] {
  const out: Block[] = [];
  const run = (i: number, test: RegExp) => {
    const items: string[] = [];
    while (test.test(lines[i + items.length] ?? '')) items.push(lines[i + items.length].replace(test, ''));
    return items;
  };
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!line.trim()) continue;
    if (line.startsWith('```')) {
      const [lang, ...rest] = line.slice(3).split(' ');
      const code: string[] = [];
      while (lines[++i] !== '```') {
        if (i >= lines.length) throw new Error(`Código sem fim na aula: ${line}`);
        code.push(lines[i]);
      }
      if (lang === 'passos') {
        const frames = code.join('\n').split('\n---\n').map((f) => {
          const rows = f.split('\n');
          return { art: rows.filter((r) => !r.startsWith('> ')).join('\n'), note: rows.filter((r) => r.startsWith('> ')).map((r) => r.slice(2)).join(' ') };
        });
        out.push({ kind: 'steps', title: rest.join(' '), frames });
      } else if (lang === 'ordenar') out.push({ kind: 'order', lang: rest[0] as ShowLang, title: rest.slice(1).join(' '), lines: code });
      else if (lang === 'completar') out.push({ kind: 'fill', lang: rest[0] as ShowLang, title: rest.slice(1).join(' '), text: code.join('\n') });
      else if (lang === 'ligar') out.push({ kind: 'match', title: rest.join(' '), pairs: code.map((l) => l.split(' = ', 2) as [string, string]) });
      else if (lang === 'classificar') {
        const groups = code.map((l) => /^(.+?): (.+)$/.exec(l)!).map(([, name, items]) => [name, items.split('; ')] as [string, string[]]);
        out.push({ kind: 'sort', title: rest.join(' '), groups });
      } else out.push({ kind: 'code', lang: lang as ShowLang, text: code.join('\n'), run: rest[0] === 'rodar' });
    } else if (line.startsWith('? ')) i += 5;
    else if (line.startsWith('?? ')) {
      const answer = run(i + 1, /^== /);
      if (!answer.length) throw new Error(`Pergunta sem resposta: ${line}`);
      out.push({ kind: 'think', ask: line.slice(3), answer: answer.join('\n') });
      i += answer.length;
    } else if (/^(- |\d+\. )/.test(line)) {
      const ordered = !line.startsWith('- ');
      const items = run(i, ordered ? /^\d+\. / : /^- /);
      out.push({ kind: 'list', items, ordered });
      i += items.length - 1;
    } else if (line.startsWith('|')) {
      const rows = run(i, /^\|/).map((r) => r.replace(/\|\s*$/, '').split('|').map((c) => c.trim()));
      out.push({ kind: 'table', head: rows[0], rows: rows.slice(1).filter((r) => !/^:?-+:?$/.test(r[0])) });
      i += rows.length - 1;
    } else if (line.startsWith('## ')) out.push({ kind: 'title', text: line.slice(3) });
    else if (line.startsWith('$ ')) out.push({ kind: 'formula', text: line.slice(2) });
    else if (/^@[a-z]+$/.test(line)) out.push({ kind: 'viz', id: line.slice(1) as VizId });
    else out.push({ kind: 'text', text: line });
  }
  return out;
}

/** Divide nas linhas que começam com "# ", menos as que estão dentro de código. */
function split(text: string): string[] {
  const parts = [''];
  let fence = false;
  for (const line of text.split('\n')) {
    if (line.startsWith('```')) fence = !fence;
    if (!fence && line.startsWith('# ')) parts.push(line.slice(2));
    else parts[parts.length - 1] += `\n${line}`;
  }
  return parts;
}

export function parseCourse(text: string): Course {
  const [head, ...parts] = split(text.replaceAll('\r\n', '\n'));
  return {
    market: /^mercado: (.+)$/m.exec(head)?.[1] ?? '',
    references: head.split('\n').filter((l) => l.startsWith('- ')).map((l) => l.slice(2)),
    lessons: parts.map((part) => {
      const lines = part.split('\n');
      return { title: lines[0].trim().replace(/ @\d+$/, ''), blocks: parseBody(lines.slice(lines[1]?.startsWith('> ') ? 2 : 1)) };
    }),
  };
}
