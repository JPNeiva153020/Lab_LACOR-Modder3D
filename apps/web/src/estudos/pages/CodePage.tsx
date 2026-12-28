import { useState } from 'react';
import { ArrowLeft, Check, Circle } from 'lucide-react';
import { SUBJECT } from '../bank/subjects.js';
import type { Lang, Level } from '../bank/types.js';
import { PROBLEMS, findProblem, languagesOf, type CodeLang } from '../code/problems.js';
import { SCHEMA, SQL_PROBLEMS } from '../code/sql.js';
import { isDone } from '../data.js';
import { LANGS, LEVELS, type Practice } from '../exam.js';
import { saveCode, useStudyStore } from '../store.js';
import { CARD, Pick, Runnable, Title, useRoute } from '../ui.js';
import { ProblemPanel } from './ProblemPanel.js';

const HELLO: Record<Lang, string> = {
  python: 'nome = "Lab LACOR"\nfor i in range(3):\n    print(i + 1, nome)\n',
  javascript: 'const nome = "Lab LACOR";\nfor (let i = 1; i <= 3; i++) {\n  console.log(i, nome);\n}\n',
  c: '#include <stdio.h>\n\nint main() {\n    for (int i = 1; i <= 3; i++) {\n        printf("%d Lab LACOR\\n", i);\n    }\n    return 0;\n}\n',
  java: 'public class Main {\n    public static void main(String[] args) {\n        for (int i = 1; i <= 3; i++) {\n            System.out.println(i + " Lab LACOR");\n        }\n    }\n}\n',
  sql: 'SELECT nome, idade\nFROM aluno\nORDER BY idade DESC;\n',
};
const NOTES: Record<Lang, string> = {
  python: 'Python completo para treinar lógica. Bibliotecas externas, como numpy, não estão aqui.',
  javascript: 'JavaScript moderno, separado da página: não acessa a tela nem a internet.',
  c: 'O básico de C: números, texto, vetores, matrizes, ponteiros simples e funções. Sem struct e sem malloc.',
  java: 'O básico de Java em uma classe: números, texto, vetores e métodos static. Sem coleções, como ArrayList.',
  sql: 'Um banco SQLite de verdade, com as tabelas de um clube de robótica. Cada execução começa do zero.',
};
const isLang = (l: string | undefined): l is Lang => l !== undefined && Object.hasOwn(LANGS, l);

export function CodePage() {
  const { path } = useRoute();
  const study = useStudyStore((s) => s.study);
  const lang: Lang = isLang(path[1]) ? path[1] : 'python';
  const [level, setLevel] = useState<0 | Level>(0);
  const id = path[2];
  if (id && id !== 'livre') {
    const problem = lang === 'sql' ? SQL_PROBLEMS.find((p) => p.id === id) : findProblem(id);
    if (problem) {
      const others = lang === 'sql' ? [] : languagesOf(findProblem(id)!);
      return (
        <>
          <a href={`#/codigo/${lang}`} className="inline-flex items-center gap-1.5 text-[14px] text-ink-2 hover:text-ink mb-3">
            <ArrowLeft className="w-4 h-4" />
            Todos os exercícios
          </a>
          <Title side={others.length > 1 && <Pick label="Linguagem" options={others.map((l) => [l, LANGS[l]] as [CodeLang, string])} value={lang as CodeLang} onChange={(l) => (location.hash = `#/codigo/${l}/${id}`)} />}>{problem.title}</Title>
          <div className={CARD}>
            <ProblemPanel key={`${id}:${lang}`} item={{ lang, problem } as Practice} />
          </div>
        </>
      );
    }
  }
  const list = lang === 'sql' ? SQL_PROBLEMS.map((p) => ({ ...p, subject: 'banco' as const })) : PROBLEMS.filter((p) => languagesOf(p).includes(lang));
  const solved = list.filter((p) => isDone(study, 'codigo', `${p.id}:${lang}`)).length;
  return (
    <>
      <Title lead="Escreva, rode e veja os testes passarem, tudo aqui no navegador." side={<Pick label="Linguagem" options={Object.entries(LANGS) as Array<[Lang, string]>} value={lang} onChange={(l) => (location.hash = `#/codigo/${l}`)} />}>
        Treinar código
      </Title>
      <div className="grid xl:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] gap-6 items-start">
        <section className={CARD} aria-labelledby="exercicios">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <h2 id="exercicios" className="text-[17px] font-medium">
              Exercícios
              <span className="ml-3 text-[13px] font-normal text-ink-2 tabular-nums">
                {solved} de {list.length} resolvidos
              </span>
            </h2>
            <Pick label="Nível" options={[[0, 'Todos'], ...Object.entries(LEVELS).map(([k, v]) => [Number(k), v] as [Level, string])] as Array<[0 | Level, string]>} value={level} onChange={setLevel} />
          </div>
          <ul className="divide-y divide-line">
            {list
              .filter((p) => !level || p.level === level)
              .map((p) => {
                const ok = isDone(study, 'codigo', `${p.id}:${lang}`);
                return (
                  <li key={p.id}>
                    <a href={`#/codigo/${lang}/${p.id}`} className="flex items-center gap-3 py-3 hover:bg-raised -mx-3 px-3 rounded-md">
                      {ok ? <Check aria-label="Resolvido" className="w-4.5 h-4.5 text-ok-ink shrink-0" /> : <Circle aria-hidden className="w-4.5 h-4.5 text-ink-3 shrink-0" />}
                      <span className="flex-1 min-w-0">
                        <span className="block text-[15px]">{p.title}</span>
                        <span className="block text-[13px] text-ink-2">{SUBJECT[p.subject].name}</span>
                      </span>
                      <span className="text-[13px] text-ink-2">{LEVELS[p.level]}</span>
                    </a>
                  </li>
                );
              })}
          </ul>
        </section>
        <section className={CARD} aria-labelledby="livre">
          <h2 id="livre" className="text-[17px] font-medium">
            Espaço livre
          </h2>
          <p className="mt-1 mb-4 text-[14px] text-ink-2">{NOTES[lang]}</p>
          <Runnable key={lang} lang={lang} start={HELLO[lang]} initial={useStudyStore.getState().code[`livre:${lang}`]} height="h-[340px]" {...(lang === 'sql' && { setup: SCHEMA })} onChange={(c) => saveCode(`livre:${lang}`, c)} />
        </section>
      </div>
    </>
  );
}
