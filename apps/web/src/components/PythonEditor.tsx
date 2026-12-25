import { useEffect, useRef } from 'react';
import { EditorView, basicSetup } from 'codemirror';
import { StreamLanguage, indentService, indentUnit, type StringStream } from '@codemirror/language';
import { EditorState } from '@codemirror/state';
import { keymap } from '@codemirror/view';
import { oneDark } from '@codemirror/theme-one-dark';
import { lacorEditorTheme, stopAtLine, stoppedLine } from './stoppedLine.js';

const KEYWORDS = /^(?:and|as|break|continue|def|elif|else|for|from|global|if|import|in|is|lambda|not|or|pass|return|while)$/;
const python = StreamLanguage.define<{ quote: string | null }>({
  name: 'python',
  startState: () => ({ quote: null }),
  token(stream: StringStream, state) {
    if (state.quote) {
      const end = stream.string.indexOf(state.quote, stream.pos);
      if (end < 0) stream.skipToEnd();
      else {
        stream.pos = end + state.quote.length;
        state.quote = null;
      }
      return 'string';
    }
    if (stream.eatSpace()) return null;
    if (stream.match(/^#.*/)) return 'comment';
    const triple = stream.match(/^f?("""|''')/) as RegExpMatchArray | null;
    if (triple) {
      state.quote = triple[1];
      return 'string';
    }
    if (stream.match(/^[frFR]?(?:"(?:[^"\\]|\\.)*"?|'(?:[^'\\]|\\.)*'?)/)) return 'string';
    if (stream.match(/^\d[\d_]*(?:\.\d*)?/)) return 'number';
    const word = stream.match(/^[\p{L}_][\p{L}\p{N}_]*/u) as RegExpMatchArray | null;
    if (word) {
      if (/^(?:True|False|None)$/.test(word[0])) return 'atom';
      if (KEYWORDS.test(word[0])) return 'keyword';
      return stream.peek() === '(' ? 'def' : 'variableName';
    }
    stream.next();
    return 'operator';
  },
  languageData: { commentTokens: { line: '#' } },
});

// Enter depois de “:” entra no bloco; nas outras linhas, mantém o recuo
const pythonIndent = indentService.of((context, pos) => {
  const line = context.lineAt(pos, -1);
  const lead = /^\s*/.exec(line.text)![0].length;
  return /:\s*(?:#.*)?$/.test(line.text) ? lead + 4 : lead;
});

interface Props {
  code: string;
  /** Linha parada no passo a passo ou com erro. */
  line: number | null;
  onChange: (code: string) => void;
  onRun: () => void;
}

export default function PythonEditor({ code, line, onChange, onRun }: Props) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const viewRef = useRef<EditorView | null>(null);
  const latest = useRef({ code, onChange, onRun });
  latest.current = { code, onChange, onRun };

  useEffect(() => {
    if (!containerRef.current) return;
    const view = new EditorView({
      parent: containerRef.current,
      state: EditorState.create({
        doc: latest.current.code,
        extensions: [
          keymap.of([{ key: 'Mod-Enter', run: () => (latest.current.onRun(), true) }]),
          basicSetup,
          python,
          pythonIndent,
          indentUnit.of('    '),
          oneDark,
          lacorEditorTheme,
          stoppedLine,
          EditorView.contentAttributes.of({ 'aria-label': 'Programa em Python' }),
          EditorView.updateListener.of((u) => {
            if (u.docChanged) latest.current.onChange(u.state.doc.toString());
          }),
        ],
      }),
    });
    viewRef.current = view;
    return () => view.destroy();
  }, []);

  useEffect(() => {
    const view = viewRef.current;
    if (!view || view.state.doc.toString() === code) return;
    view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: code } });
  }, [code]);

  useEffect(() => {
    const view = viewRef.current;
    view?.dispatch({ effects: stopAtLine(view.state, line) });
  }, [line, code]);

  return <div ref={containerRef} data-testid="python-editor" className="w-full h-full overflow-hidden" />;
}
