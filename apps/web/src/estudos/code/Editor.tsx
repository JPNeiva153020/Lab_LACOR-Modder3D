import { useEffect, useRef } from 'react';
import { EditorView, basicSetup } from 'codemirror';
import { cpp } from '@codemirror/lang-cpp';
import { java } from '@codemirror/lang-java';
import { javascript } from '@codemirror/lang-javascript';
import { python } from '@codemirror/lang-python';
import { SQLite, sql } from '@codemirror/lang-sql';
import { indentUnit } from '@codemirror/language';
import { EditorState } from '@codemirror/state';
import { keymap } from '@codemirror/view';
import { oneDark } from '@codemirror/theme-one-dark';
import { lacorEditorTheme, stopAtLine, stoppedLine } from '../../components/stoppedLine.js';
import type { RunLang } from './engine.js';

const LANG = { python, javascript, c: cpp, java, sql: () => sql({ dialect: SQLite, upperCaseKeywords: true }) };

interface Props {
  lang: RunLang;
  code: string;
  line?: number | null;
  label?: string;
  onChange: (code: string) => void;
  onRun: () => void;
}

export default function Editor({ lang, code, line = null, label = 'Código', onChange, onRun }: Props) {
  const box = useRef<HTMLDivElement | null>(null);
  const viewRef = useRef<EditorView | null>(null);
  const latest = useRef({ code, onChange, onRun });
  latest.current = { code, onChange, onRun };

  useEffect(() => {
    const view = new EditorView({
      parent: box.current!,
      state: EditorState.create({
        doc: latest.current.code,
        extensions: [
          keymap.of([{ key: 'Mod-Enter', run: () => (latest.current.onRun(), true) }]),
          basicSetup,
          LANG[lang](),
          indentUnit.of(lang === 'javascript' || lang === 'sql' ? '  ' : '    '),
          oneDark,
          lacorEditorTheme,
          stoppedLine,
          EditorView.lineWrapping,
          EditorView.contentAttributes.of({ 'aria-label': label }),
          EditorView.updateListener.of((u) => {
            if (u.docChanged) latest.current.onChange(u.state.doc.toString());
          }),
        ],
      }),
    });
    viewRef.current = view;
    return () => view.destroy();
  }, [lang, label]);

  useEffect(() => {
    const view = viewRef.current;
    if (!view || view.state.doc.toString() === code) return;
    view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: code } });
  }, [code, lang]);
  useEffect(() => {
    const view = viewRef.current;
    view?.dispatch({ effects: stopAtLine(view.state, line) });
  }, [line, lang]);

  return <div ref={box} data-testid="code-editor" className="w-full h-full overflow-hidden" />;
}
