import { useEffect, useRef } from 'react';
import { EditorView, basicSetup } from 'codemirror';
import { EditorState } from '@codemirror/state';
import { cpp } from '@codemirror/lang-cpp';
import { oneDark } from '@codemirror/theme-one-dark';
import { lacorEditorTheme } from './stoppedLine.js';

/** Programa do robô, em Arduino. */
export default function SumoCode({ code, readOnly, onChange }: { code: string; readOnly: boolean; onChange: (code: string) => void }) {
  const box = useRef<HTMLDivElement | null>(null);
  const view = useRef<EditorView | null>(null);
  const latest = useRef({ code, onChange });
  latest.current = { code, onChange };

  useEffect(() => {
    if (!box.current) return;
    const editor = new EditorView({
      parent: box.current,
      state: EditorState.create({
        doc: latest.current.code,
        extensions: [
          basicSetup,
          cpp(),
          oneDark,
          lacorEditorTheme,
          EditorState.readOnly.of(readOnly),
          EditorView.contentAttributes.of({ 'aria-label': 'Programa do robô em Arduino' }),
          EditorView.updateListener.of((u) => {
            if (u.docChanged && u.state.doc.toString() !== latest.current.code) latest.current.onChange(u.state.doc.toString());
          }),
        ],
      }),
    });
    view.current = editor;
    return () => editor.destroy();
  }, [readOnly]);

  useEffect(() => {
    const editor = view.current;
    if (!editor || editor.state.doc.toString() === code) return;
    editor.dispatch({ changes: { from: 0, to: editor.state.doc.length, insert: code } });
  }, [code]);

  return <div ref={box} data-testid="sumo-code" className="h-full overflow-hidden rounded border border-line" />;
}
