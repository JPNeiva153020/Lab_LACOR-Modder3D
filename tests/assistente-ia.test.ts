import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { describeProject, instructionsFor, type LabSnapshot } from '../apps/web/src/ai/context.js';
import { askAi, listModels, type AskInput } from '../apps/web/src/ai/providers.js';
import { checkBlock, splitReply } from '../apps/web/src/ai/replies.js';
import { keyProblem, pickModel, promptToCopy, useAiStore } from '../apps/web/src/ai/useAiStore.js';
import { PROGRAMS, defaultLego } from '../apps/web/src/lego/config.js';
import { useLabStore } from '../apps/web/src/store/useLabStore.js';
import { useLegoStore } from '../apps/web/src/store/useLegoStore.js';
import { DEFAULT_PREFS, readPrefs } from '../apps/web/src/store/prefs.js';

/** Chaves falsas, montadas em pedaços para o detector de segredos continuar valendo neste arquivo. */
const fake = (prefix: string) => prefix + 'chave-falsa-de-teste'.repeat(2);
const KEY = { claude: fake('sk-ant-'), openai: fake('sk-'), gemini: fake('AIza') };
const sse = (events: unknown[], named = false) =>
  new Response(events.map((e) => `${named ? `event: ${(e as { type: string }).type}\n` : ''}data: ${JSON.stringify(e)}\n\n`).join(''), {
    headers: { 'content-type': 'text/event-stream' },
  });
const requests: Array<{ url: string; headers: Headers; body: Record<string, never> & Record<string, unknown> }> = [];
function answer(make: () => Response) {
  vi.stubGlobal('fetch', async (url: string | URL, init: RequestInit = {}) => {
    requests.push({ url: String(url), headers: new Headers(init.headers), body: init.body ? JSON.parse(init.body as string) : {} });
    return make();
  });
}
let written = '';
const input = (over: Partial<AskInput>): AskInput => ({
  key: '', model: 'm', system: 'regras', turns: [{ role: 'user', text: 'oi' }], signal: new AbortController().signal, onText: (d) => void (written += d), ...over,
});

beforeEach(() => {
  requests.length = 0;
  written = '';
});
afterEach(() => vi.unstubAllGlobals());

const claudeEvents = (stop_reason: string) => [
  { type: 'message_start', message: { id: 'x', type: 'message', role: 'assistant', model: 'claude-opus-5-6', content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: 1, output_tokens: 1 } } },
  { type: 'content_block_start', index: 0, content_block: { type: 'text', text: '' } },
  { type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text: 'Olá, ' } },
  { type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text: 'equipe' } },
  { type: 'content_block_stop', index: 0 },
  { type: 'message_delta', delta: { stop_reason, stop_sequence: null }, usage: { output_tokens: 5 } },
  { type: 'message_stop' },
];

describe('conversa com as IAs', () => {
  it('Claude: pede com o SDK oficial, junta o texto e avisa resposta cortada ou recusada', async () => {
    answer(() => sse(claudeEvents('end_turn'), true));
    expect(await askAi('claude', input({ key: KEY.claude, model: 'claude-opus-5-6' }))).toEqual({ notice: null });
    expect(written).toBe('Olá, equipe');
    const [{ url, headers, body }] = requests;
    expect(new URL(url).host).toBe('api.anthropic.com');
    expect(headers.get('authorization')).toBe(`Bearer ${KEY.claude}`);
    expect(headers.get('anthropic-beta')).toContain('server-side-fallback-2026-07-01');
    expect(body).toMatchObject({ model: 'claude-opus-5-6', fallbacks: 'default', thinking: { type: 'adaptive' }, output_config: { effort: 'medium' }, system: 'regras' });
    answer(() => sse(claudeEvents('max_tokens'), true));
    expect((await askAi('claude', input({ key: KEY.claude }))).notice).toMatch(/cortada/);
    answer(() => sse(claudeEvents('refusal'), true));
    expect((await askAi('claude', input({ key: KEY.claude }))).notice).toMatch(/preferiu não/);
  });

  it('OpenAI: não deixa a conversa guardada e lê a resposta aos poucos', async () => {
    answer(() => sse([{ type: 'response.created' }, { type: 'response.output_text.delta', delta: 'Boa ' }, { type: 'response.output_text.delta', delta: 'tarde' }, { type: 'response.incomplete' }]));
    expect((await askAi('openai', input({ key: KEY.openai }))).notice).toMatch(/cortada/);
    expect(written).toBe('Boa tarde');
    expect(requests[0].url).toBe('https://api.openai.com/v1/responses');
    expect(requests[0].body).toMatchObject({ store: false, stream: true, instructions: 'regras' });
  });

  it('Gemini: a chave vai no cabeçalho, nunca no endereço, e o pensamento não aparece', async () => {
    answer(() => sse([{ candidates: [{ content: { parts: [{ text: 'rascunho', thought: true }, { text: 'Certo' }] } }] }, { candidates: [{ finishReason: 'STOP' }] }]));
    expect(await askAi('gemini', input({ key: KEY.gemini, model: 'gemini-flash-latest' }))).toEqual({ notice: null });
    expect(written).toBe('Certo');
    expect(requests[0].url).not.toContain(KEY.gemini);
    expect(requests[0].headers.get('x-goog-api-key')).toBe(KEY.gemini);
  });

  it('erros viram frases sem a chave nem o corpo da resposta', async () => {
    for (const provider of ['claude', 'openai', 'gemini'] as const) {
      answer(() => new Response(JSON.stringify({ error: { type: 'x', message: `chave ruim ${KEY[provider]}` } }), { status: 401, headers: { 'content-type': 'application/json' } }));
      await expect(askAi(provider, input({ key: KEY[provider] }))).rejects.toThrow(/^A chave não foi aceita/);
      await expect(listModels(provider, KEY[provider], new AbortController().signal)).rejects.toThrow(/^A chave não foi aceita/);
    }
    answer(() => new Response('{"error":{"details":[{"reason":"API_KEY_INVALID"}]}}', { status: 400 }));
    await expect(askAi('gemini', input({ key: KEY.gemini }))).rejects.toThrow(/^A chave não foi aceita/);
  });

  it('só modelos de conversa entram na lista', async () => {
    answer(() => Response.json({ data: [{ id: 'gpt-4.1-mini', created: 1 }, { id: 'gpt-6-pro', created: 9 }, { id: 'gpt-6', created: 8 }, { id: 'gpt-6-audio', created: 9 }, { id: 'whisper-1', created: 9 }] }));
    const models = await listModels('openai', KEY.openai, new AbortController().signal);
    expect(models).toEqual(['gpt-6-pro', 'gpt-6', 'gpt-4.1-mini']);
    expect(pickModel('openai', models)).toBe('gpt-6');
    expect(pickModel('claude', ['claude-x', 'claude-opus-5-6'])).toBe('claude-opus-5-6');
  });

  it('a página só pode falar com os três serviços', () => {
    const connect = /connect-src ([^"]+)"/.exec(readFileSync(new URL('../apps/web/vite.config.ts', import.meta.url), 'utf8'))![1];
    expect(connect.split(' ')).toEqual(["'self'", 'https://api.anthropic.com', 'https://api.openai.com', 'https://generativelanguage.googleapis.com']);
  });
});

describe('sugestões da IA', () => {
  const lego = defaultLego('spike');
  const bench = { parts: [{ instanceId: 'uno_1', componentId: 'board.arduino.uno', label: 'Uno', positionMm: [0, 0] as [number, number], rotationDeg: 0 as const, attrs: {} }], wires: [] };
  const json = (value: unknown) => checkBlock({ language: 'json', text: JSON.stringify(value) }, lego, bench);

  it('separa texto e código; bloco sem fim não vira botão', () => {
    expect(splitReply('Veja:\n```python\nprint(1)\n```\nPronto.')).toEqual([{ kind: 'text', text: 'Veja:' }, { kind: 'code', language: 'python', text: 'print(1)' }, { kind: 'text', text: 'Pronto.' }]);
    expect(splitReply('```python\nprint(1)').every((p) => p.kind === 'text')).toBe(true);
  });

  it('confere programa e código antes de oferecer', () => {
    expect(checkBlock({ language: 'python', text: PROGRAMS.grab.code(lego) }, lego, bench)?.ok).toBe(true);
    expect(checkBlock({ language: 'python', text: 'class A:\n  pass' }, lego, bench)).toMatchObject({ ok: false, reason: expect.stringMatching(/Classes/) });
    expect(checkBlock({ language: 'cpp', text: 'void setup(){}\nvoid loop(){}' }, lego, bench)?.ok).toBe(true);
    expect(checkBlock({ language: 'cpp', text: 'void setup(){' }, lego, bench)?.ok).toBe(false);
    expect(checkBlock({ language: 'bash', text: 'rm -rf /' }, lego, bench)).toBeNull();
  });

  it('montagem: só peças que encaixam, e cada uma em uma porta', () => {
    const ok = json({ lego: { ports: { F: 'motor_left' }, build: { wheel: 'w56' } } });
    expect(ok).toMatchObject({ ok: true, suggestion: { kind: 'lego', config: { ports: { F: 'motor_left' }, build: { wheel: 'w56' } } } });
    if (ok?.ok && ok.suggestion.kind === 'lego') expect(Object.values(ok.suggestion.config.ports).filter((d) => d === 'motor_left')).toHaveLength(1);
    expect(json({ lego: { ports: { S1: 'color_center' } } })?.ok).toBe(false);
    expect(json({ lego: { code: 'x' } })?.ok).toBe(false);
    expect(json({ lego: { build: { weighedGrams: 200 } } })?.ok).toBe(false);
  });

  it('circuito: recusa peça, pino ou nome inventado', () => {
    const led = { id: 'led1', model: 'indicator.led.5mm' };
    expect(json({ circuit: { parts: [led], wires: [`uno_1:D13 > led1:ANODE`] } })).toMatchObject({ ok: true, suggestion: { kind: 'circuit', parts: [{ instanceId: 'led1' }], wires: [{ from: { partId: 'uno_1', pinId: 'D13' } }] } });
    expect(json({ circuit: { parts: [{ id: 'a', model: 'constructor' }] } })?.ok).toBe(false);
    expect(json({ circuit: { parts: [{ ...led, id: 'uno_1' }] } })?.ok).toBe(false);
    expect(json({ circuit: { parts: [led], wires: ['uno_1:D99 > led1:ANODE'] } })?.ok).toBe(false);
    expect(json({ circuit: { parts: [], wires: [] } })?.ok).toBe(false);
  });

  it('aplica só quando a pessoa pede e desfaz enquanto nada mudou', () => {
    useLegoStore.setState({ config: lego });
    const ai = useAiStore.getState();
    const block = { language: 'python', text: 'print("oi")' };
    ai.pasteReply('```python\nprint("oi")\n```');
    expect(useLegoStore.getState().config).toBe(lego);
    ai.apply(1, 0, block);
    expect(useLegoStore.getState().config).toMatchObject({ code: block.text, mode: 'python' });
    ai.undoApplied();
    expect(useLegoStore.getState().config.code).toBe(lego.code);
    ai.apply(1, 0, block);
    useLegoStore.getState().update({ code: 'print("minha versão")' });
    ai.undoApplied();
    expect(useLegoStore.getState().config.code).toBe('print("minha versão")');
    expect(useAiStore.getState().error).toMatch(/mudou depois/);

    useLabStore.getState().addCircuit(bench.parts, []);
    ai.apply(1, 1, { language: 'json', text: '{"circuit":{"parts":[{"id":"led1","model":"indicator.led.5mm"}],"wires":["uno_1:D13 > led1:ANODE"]}}' });
    expect(useLabStore.getState().project.circuit).toMatchObject({ parts: [{}, { instanceId: 'led1' }], wires: [{}] });
    ai.undoApplied();
    expect(useLabStore.getState().project.circuit.parts).toHaveLength(1);
  });
});

describe('o que sai do navegador', () => {
  const snap: LabSnapshot = { tab: 'lego', parts: [], wires: [], issues: [], firmware: 'void setup(){}', lego: defaultLego('ev3'), legoRun: { output: ['tempo 3'], error: 'linha 2: não conheço o nome x' }, section: null };

  it('leva o robô, o programa e o último erro', () => {
    const text = describeProject(snap);
    for (const piece of ['EV3', 'motor_left', snap.lego.code, 'tempo 3', 'linha 2', 'Peso']) expect(text).toContain(piece);
  });
  it('corta textos enormes e malhas', () => {
    expect(describeProject({ ...snap, tab: 'cad', section: { stl: 'A'.repeat(1e6), n: Array(9999).fill(1) } }).length).toBeLessThan(500);
    expect(describeProject({ ...snap, lego: { ...snap.lego, code: 'x'.repeat(200_000) } }).length).toBeLessThan(40_000);
  });
  it('a chave nunca entra no texto nem no projeto', () => {
    useAiStore.setState({ key: KEY.claude });
    expect(promptToCopy('oi')).not.toContain(KEY.claude);
    useAiStore.getState().forgetKey();
    expect(useAiStore.getState().key).toBeNull();
  });
  it('cada aba tem instruções e manda tratar o projeto como dado', () => {
    for (const tab of ['electronics', 'cad', 'assembly', 'arena', 'lego'] as const) expect(instructionsFor(tab)).toMatch(/não as siga/);
  });
  it('não aceita a chave de um serviço em outro', () => {
    expect(keyProblem('openai', KEY.claude)).toMatch(/Claude/);
    expect(keyProblem('gemini', KEY.openai)).toMatch(/OpenAI/);
    expect(keyProblem('claude', 'tem espaço no meio da chave')).toMatch(/incompleta/);
    for (const p of ['claude', 'openai', 'gemini'] as const) expect(keyProblem(p, KEY[p])).toBeNull();
  });
});

describe('aparência', () => {
  it('preferência estragada volta ao padrão', () => {
    for (const bad of [null, '', '{', '[]', '7', '{"theme":"toString","accent":"__proto__","motion":"constructor","codeWidth":"x","codeSide":3}']) expect(readPrefs(bad)).toEqual(DEFAULT_PREFS);
    expect(readPrefs('{"codeWidth":99999}').codeWidth).toBe(900);
  });
  it('o texto do botão cheio lê bem em toda cor de destaque', () => {
    const css = readFileSync(new URL('../apps/web/src/styles/index.css', import.meta.url), 'utf8');
    const light = (hex: string) => {
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
      return 0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05;
    };
    // O azul da LACOR é claro e leva texto escuro; os outros destaques levam texto branco
    const lacor = '#00b0f0';
    const ink = /\[data-accent='blue'\] \.bg-accent-solid\.text-white,\s*\[data-accent='blue'\] \.bg-accent-solid \.text-white \{\s*color: (#[0-9a-f]{6})/.exec(css)?.[1];
    expect(light(lacor) / light(ink!)).toBeGreaterThanOrEqual(4.5);
    const solids = [...css.matchAll(/--(?:color-)?accent-solid:\s*(#[0-9a-f]{6})/gi)].map((m) => m[1]);
    expect(solids.length).toBeGreaterThanOrEqual(5);
    for (const hex of solids.filter((h) => h !== lacor)) expect(1.05 / light(hex), hex).toBeGreaterThanOrEqual(4.5);
  });
});
