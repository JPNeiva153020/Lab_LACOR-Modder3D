import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ClipboardCopy, ExternalLink, KeyRound, Send, Square, Trash2 } from 'lucide-react';
import { PROVIDERS, type ProviderId } from '../ai/providers.js';
import { splitReply } from '../ai/replies.js';
import { MAX_QUESTION, MAX_REPLY, promptToCopy, useAiStore, type ChatTurn } from '../ai/useAiStore.js';
import { useLabStore } from '../store/useLabStore.js';

const field = 'w-full rounded bg-input border border-line px-2 text-ink placeholder:text-ink-3';
const solid = 'min-h-8 px-3 rounded bg-accent-solid text-white hover:bg-accent-solid/85 disabled:opacity-40 flex items-center gap-1.5';
const soft = 'min-h-8 px-2.5 rounded bg-raised text-ink hover:bg-raised/70 disabled:opacity-40 flex items-center gap-1.5';

/** Só negrito e código curto. Links e imagens da resposta ficam como texto, para nada sair da página. */
export function Prose({ text }: { text: string }) {
  return (
    <p className="whitespace-pre-wrap break-words leading-relaxed">
      {text
        .replace(/^#{1,6}\s+(.*)$/gm, '**$1**')
        .split(/(\*\*[^*\n]+\*\*|`[^`\n]+`)/)
        .map((piece, i) =>
          i % 2 === 0 ? piece : piece.startsWith('**') ? <strong key={i}>{piece.slice(2, -2)}</strong> : <code key={i} className="font-mono-tech bg-raised rounded px-1">{piece.slice(1, -1)}</code>,
        )}
    </p>
  );
}

function CodeBlock({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="rounded border border-line overflow-hidden">
      <pre className="max-h-60 overflow-auto p-2 bg-input font-mono-tech text-[11px] leading-snug">{text}</pre>
      <div className="p-1.5 border-t border-line">
        <button type="button" data-testid="ai-copy-code" onClick={() => void navigator.clipboard.writeText(text).then(() => setCopied(true), () => setCopied(false))} className={soft}>
          <ClipboardCopy className="w-3.5 h-3.5" /> {copied ? 'Copiado' : 'Copiar'}
        </button>
      </div>
    </div>
  );
}

function Message({ turn, writing }: { turn: ChatTurn; writing: boolean }) {
  const parts = useMemo(() => (writing ? null : splitReply(turn.text)), [turn.text, writing]);
  if (turn.role === 'user') return <p className="ml-6 rounded-md bg-accent/15 px-2.5 py-2 whitespace-pre-wrap break-words">{turn.text}</p>;
  return (
    <div className="space-y-2" data-testid="ai-reply">
      {writing && <p className="whitespace-pre-wrap break-words leading-relaxed">{turn.text || 'Lendo o projeto e pensando…'}</p>}
      {parts?.map((part, i) => (part.kind === 'text' ? <Prose key={i} text={part.text} /> : <CodeBlock key={i} text={part.text} />))}
      {turn.notice && <p className="text-warn-ink">{turn.notice}</p>}
    </div>
  );
}

const outside = { target: '_blank', rel: 'noopener noreferrer' } as const;

/** Sem chave: leva o projeto para a conversa da pessoa e traz a resposta de volta. */
function CopyPaste({ question }: { question: string }) {
  const provider = useAiStore((s) => s.provider);
  const [copied, setCopied] = useState<boolean | null>(null);
  const [reply, setReply] = useState('');
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          data-testid="ai-copy"
          onClick={() => {
            navigator.clipboard.writeText(promptToCopy(question)).then(
              () => setCopied(true),
              () => setCopied(false),
            );
          }}
          className={solid}
        >
          <ClipboardCopy className="w-3.5 h-3.5" /> Copiar projeto e pergunta
        </button>
        <a href={PROVIDERS[provider].chatUrl} {...outside} className={soft}>
          Abrir a conversa <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>
      {copied !== null && (
        <p role="status" className={copied ? 'text-ok-ink' : 'text-warn-ink'}>
          {copied ? 'Copiado. Cole na conversa e envie.' : 'O navegador não deixou copiar. Abra “O que é enviado” e copie de lá.'}
        </p>
      )}
      <textarea
        aria-label="Resposta da IA"
        data-testid="ai-paste"
        value={reply}
        maxLength={MAX_REPLY}
        onChange={(e) => setReply(e.target.value)}
        placeholder="Cole aqui a resposta. Use o botão de copiar da própria IA, para o código vir inteiro."
        rows={3}
        className={`${field} py-1.5 resize-y`}
      />
      <button
        type="button"
        data-testid="ai-paste-ok"
        disabled={!reply.trim()}
        onClick={() => {
          useAiStore.getState().pasteReply(reply);
          setReply('');
        }}
        className={soft}
      >
        Ler esta resposta
      </button>
    </div>
  );
}

function KeyForm() {
  const provider = useAiStore((s) => s.provider);
  const busy = useAiStore((s) => s.busy);
  const [typed, setTyped] = useState('');
  useEffect(() => setTyped(''), [provider]);
  return (
    <form
      className="space-y-2"
      onSubmit={(e) => {
        e.preventDefault();
        void useAiStore.getState().connect(typed);
      }}
    >
      <label className="block">
        <span className="text-ink-2">Chave de API</span>
        <input
          type="password"
          autoComplete="off"
          spellCheck={false}
          data-testid="ai-key"
          value={typed}
          maxLength={500}
          onChange={(e) => setTyped(e.target.value)}
          className={`${field} mt-1 h-8`}
        />
      </label>
      <div className="flex flex-wrap gap-1.5">
        <button type="submit" data-testid="ai-connect" disabled={busy || !typed.trim()} className={solid}>
          <KeyRound className="w-3.5 h-3.5" /> {busy ? 'Conferindo…' : 'Conectar'}
        </button>
        <a href={PROVIDERS[provider].keyUrl} {...outside} className={soft}>
          Criar chave <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>
      <p className="text-ink-2">
        A chave fica só nesta página aberta e some ao fechar. O uso é cobrado na conta da chave, à parte da assinatura do aplicativo. Em computador da escola, prefira copiar e colar.
      </p>
    </form>
  );
}

/** Caminho opcional: a pergunta vai para a IA que a pessoa já usa. Ela responde em texto e não mexe no projeto. */
export function AiPanel({ first, onBack }: { first: string; onBack: () => void }) {
  const { provider, key, models, model, turns, busy, error } = useAiStore();
  const { setProvider, setModel, forgetKey, ask, stop, clear } = useAiStore.getState();
  const tab = useLabStore((s) => s.workspaceTab);
  const [way, setWay] = useState<'copy' | 'key'>('copy');
  const [question, setQuestion] = useState(first);
  const [preview, setPreview] = useState<string | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);
  const last = turns.at(-1);

  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [last?.id, last?.text]);
  useEffect(() => setPreview(null), [tab]);

  const send = () => {
    if (!question.trim() || busy) return;
    void ask(question);
    setQuestion('');
  };

  return (
    <div data-testid="ai-panel" className="flex-1 min-h-0 flex flex-col">
      <div className="h-10 shrink-0 flex items-center gap-1 px-1 border-b border-line">
        <button type="button" data-testid="ai-back" onClick={onBack} className="h-8 px-2 flex items-center gap-1.5 rounded text-ink-2 hover:bg-raised hover:text-ink mr-auto">
          <ArrowLeft className="w-4 h-4" /> Voltar aos assistentes
        </button>
        <button type="button" aria-label="Limpar conversa" title="Limpar conversa" disabled={!turns.length} onClick={clear} className="w-8 h-8 grid place-items-center rounded enabled:hover:bg-raised disabled:opacity-35">
          <Trash2 className="w-4 h-4" />
        </button>
      </div>

      <div className="shrink-0 p-3 space-y-2.5 border-b border-line">
        <div className="flex gap-1.5">
          <select aria-label="Qual IA" data-testid="ai-provider" value={provider} onChange={(e) => setProvider(e.target.value as ProviderId)} className={`${field} h-8`}>
            {(Object.keys(PROVIDERS) as ProviderId[]).map((id) => (
              <option key={id} value={id}>{PROVIDERS[id].name}</option>
            ))}
          </select>
          {key && (
            <select aria-label="Modelo" data-testid="ai-model" value={model} disabled={busy} onChange={(e) => setModel(e.target.value)} className={`${field} h-8`}>
              {(models.includes(model) ? models : [model, ...models]).map((id) => <option key={id}>{id}</option>)}
            </select>
          )}
        </div>
        {key ? (
          <div className="flex items-center">
            <span className="text-ok-ink mr-auto">Conectado nesta página</span>
            <button type="button" data-testid="ai-forget" onClick={forgetKey} className={soft}>Esquecer chave</button>
          </div>
        ) : (
          <>
            <div className="flex gap-1" role="group" aria-label="Como usar">
              {([['copy', 'Copiar e colar'], ['key', 'Usar chave de API']] as const).map(([id, name]) => (
                <button key={id} type="button" data-testid={`ai-way-${id}`} aria-pressed={way === id} onClick={() => setWay(id)} className={`h-7 px-2.5 rounded ${way === id ? 'bg-raised text-ink' : 'text-ink-2 hover:text-ink'}`}>
                  {name}
                </button>
              ))}
            </div>
            {way === 'key' && <KeyForm />}
          </>
        )}
      </div>

      <div ref={listRef} className="flex-1 min-h-0 overflow-y-auto p-3 space-y-3 select-text">
        {turns.length === 0 && (
          <div className="space-y-2 text-ink-2">
            <p>Aqui você leva a pergunta para a conta que já tem no Claude, no ChatGPT ou no Gemini. O texto copiado conta como está o seu projeto.</p>
            <p>A resposta é só orientação: nada muda sozinho. Confira antes de seguir, porque uma IA pode errar.</p>
            <p>Claude e Gemini pedem 18 anos ou mais. Se você é mais novo, use os assistentes do laboratório ou peça a um adulto.</p>
          </div>
        )}
        {turns.map((turn) => <Message key={turn.id} turn={turn} writing={busy && turn.id === last?.id} />)}
        {error && <p role="alert" className="text-danger-ink">{error}</p>}
      </div>

      <div className="shrink-0 p-3 space-y-2 border-t border-line">
        <textarea
          aria-label="Pergunta para a IA"
          data-testid="ai-question"
          value={question}
          maxLength={MAX_QUESTION}
          rows={2}
          onChange={(e) => setQuestion(e.target.value)}
          onKeyDown={(e) => {
            if (key && e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              send();
            }
          }}
          placeholder="O que você quer saber sobre este projeto?"
          className={`${field} py-1.5 resize-none`}
        />
        {key ? (
          busy ? (
            <button type="button" data-testid="ai-stop" onClick={stop} className={soft}><Square className="w-3 h-3 fill-current" /> Parar</button>
          ) : (
            <button type="button" data-testid="ai-send" disabled={!question.trim()} onClick={send} className={solid}><Send className="w-3.5 h-3.5" /> Enviar</button>
          )
        ) : (
          way === 'copy' && <CopyPaste question={question} />
        )}
        <details
          data-testid="ai-preview"
          open={preview !== null}
          onToggle={(e) => {
            const { open } = e.currentTarget;
            if (open !== (preview !== null)) setPreview(open ? promptToCopy(question) : null);
          }}
        >
          <summary className="cursor-pointer text-ink-2 hover:text-ink">O que é enviado</summary>
          <p className="mt-1 text-ink-2">O texto abaixo e as últimas falas desta conversa. O nome do projeto e os seus dados não vão.</p>
          <pre className="mt-1 max-h-32 overflow-auto whitespace-pre-wrap break-words p-2 rounded bg-input font-mono-tech text-[11px] select-text">{preview}</pre>
        </details>
      </div>
    </div>
  );
}
