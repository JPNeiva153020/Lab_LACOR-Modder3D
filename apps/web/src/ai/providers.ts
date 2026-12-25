export type ProviderId = 'claude' | 'openai' | 'gemini';

export interface Provider {
  name: string;
  /** Onde a pessoa cria a chave. */
  keyUrl: string;
  chatUrl: string;
  /** Modelo usado antes de a lista chegar. Vazio: só depois da lista. */
  model: string;
}

/** Os endereços daqui são os únicos que a página pode acessar fora dela: veja a CSP em vite.config.ts. */
export const PROVIDERS: Record<ProviderId, Provider> = {
  claude: { name: 'Claude', keyUrl: 'https://platform.claude.com/settings/keys', chatUrl: 'https://claude.ai/new', model: 'claude-opus-5-6' },
  openai: { name: 'ChatGPT (OpenAI)', keyUrl: 'https://platform.openai.com/api-keys', chatUrl: 'https://chatgpt.com/', model: '' },
  gemini: { name: 'Gemini', keyUrl: 'https://aistudio.google.com/apikey', chatUrl: 'https://gemini.google.com/app', model: 'gemini-flash-latest' },
};

export interface Turn {
  role: 'user' | 'assistant';
  text: string;
}

export interface AskInput {
  key: string;
  model: string;
  system: string;
  turns: Turn[];
  signal: AbortSignal;
  onText: (delta: string) => void;
}

export interface AskResult {
  /** Aviso para mostrar junto da resposta: cortada ou recusada. */
  notice: string | null;
}

/** Erro já em palavras para a tela. Nunca leva a chave nem o corpo da resposta. */
export class AiError extends Error {}

const MAX_TOKENS = 16_000;
const CUT = 'A resposta ficou longa demais e foi cortada. Peça para continuar ou faça uma pergunta menor.';
const REFUSED = 'A IA preferiu não responder a este pedido. Tente explicar de outro jeito.';

export function messageFor(status: number | null): string {
  if (status === null) return 'Não consegui falar com a IA. Confira a internet e tente de novo.';
  if (status === 401 || status === 403) return 'A chave não foi aceita. Confira se ela está inteira e ativa.';
  if (status === 402) return 'A conta da chave está sem créditos.';
  if (status === 404) return 'Este modelo não está disponível para a sua chave. Escolha outro.';
  if (status === 413) return 'O projeto é grande demais para enviar de uma vez.';
  if (status === 429) return 'A conta chegou ao limite de uso ou está sem créditos. Espere um pouco ou confira o saldo.';
  if (status >= 500) return 'O serviço da IA está fora do ar ou cheio. Tente de novo em alguns minutos.';
  return 'A IA não aceitou este pedido. Confira a chave e o modelo escolhido.';
}

async function call(url: string, init: RequestInit): Promise<Response> {
  let response: Response;
  try {
    response = await fetch(url, { ...init, credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store' });
  } catch (e) {
    if (e instanceof DOMException && e.name === 'AbortError') throw e;
    throw new AiError(messageFor(null));
  }
  if (!response.ok) {
    // O Google responde 400 para chave errada
    const badKey = response.status === 400 && (await response.text().catch(() => '')).includes('API_KEY_INVALID');
    throw new AiError(messageFor(badKey ? 401 : response.status));
  }
  return response;
}

/** Eventos enviados aos poucos pelo servidor (SSE), já lidos como JSON. */
export async function* readEvents(response: Response): AsyncGenerator<Record<string, unknown>> {
  const reader = response.body!.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = '';
  try {
    for (;;) {
      const { done, value } = await reader.read();
      buffer = (buffer + (value ?? '') + (done ? '\n\n' : '')).replace(/\r\n/g, '\n');
      let end: number;
      while ((end = buffer.indexOf('\n\n')) >= 0) {
        const data = buffer
          .slice(0, end)
          .split('\n')
          .filter((line) => line.startsWith('data:'))
          .map((line) => line.slice(5).trim())
          .join('\n');
        buffer = buffer.slice(end + 2);
        if (!data || data === '[DONE]') continue;
        try {
          yield JSON.parse(data) as Record<string, unknown>;
        } catch {
          // Evento estragado: segue para o próximo
        }
      }
      if (done) return;
    }
  } finally {
    void reader.cancel().catch(() => undefined);
  }
}

async function claudeClient(key: string) {
  const { default: Anthropic } = await import('@anthropic-ai/sdk');
  // A chave é da própria pessoa e só vive na memória desta página
  return { Anthropic, client: new Anthropic({ apiKey: key, dangerouslyAllowBrowser: true, maxRetries: 1 }) };
}

/** Troca os erros do SDK pelas mesmas mensagens dos outros serviços. */
async function claudeErrors<T>(sdk: Awaited<ReturnType<typeof claudeClient>>['Anthropic'], run: () => Promise<T>): Promise<T> {
  try {
    return await run();
  } catch (e) {
    if (e instanceof sdk.APIUserAbortError) throw new DOMException('Parado', 'AbortError');
    if (e instanceof sdk.APIConnectionError) throw new AiError(messageFor(null));
    if (e instanceof sdk.APIError) throw new AiError(messageFor(e.status ?? null));
    throw e;
  }
}

async function askClaude({ key, model, system, turns, signal, onText }: AskInput): Promise<AskResult> {
  const { Anthropic, client } = await claudeClient(key);
  return claudeErrors(Anthropic, async () => {
    const stream = client.beta.messages.stream(
      {
        model,
        max_tokens: MAX_TOKENS,
        system,
        // Se o modelo recusar por engano, a própria API tenta em outro
        ...(FALLBACK_MODELS.test(model) && { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' as const }),
        ...(EFFORT_MODELS.test(model) && { thinking: { type: 'adaptive' as const }, output_config: { effort: 'medium' as const } }),
        messages: turns.map(({ role, text }) => ({ role, content: text })),
      },
      { signal },
    );
    stream.on('text', onText);
    const { stop_reason } = await stream.finalMessage();
    return { notice: stop_reason === 'refusal' ? REFUSED : stop_reason === 'max_tokens' ? CUT : null };
  });
}
const FALLBACK_MODELS = /^claude-(opus-5(-[56])?|sonnet-5-[56]|fable-5-[12])$/;
const EFFORT_MODELS = /^claude-(opus|sonnet|haiku|fable)-5/;

async function askOpenAi({ key, model, system, turns, signal, onText }: AskInput): Promise<AskResult> {
  const response = await call('https://api.openai.com/v1/responses', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    signal,
    body: JSON.stringify({
      model,
      instructions: system,
      input: turns.map(({ role, text }) => ({ role, content: text })),
      max_output_tokens: MAX_TOKENS,
      stream: true,
      store: false,
    }),
  });
  let notice: string | null = null;
  for await (const event of readEvents(response)) {
    if (event.type === 'response.output_text.delta' && typeof event.delta === 'string') onText(event.delta);
    else if (event.type === 'response.incomplete') notice = CUT;
    else if (event.type === 'response.refusal.done') notice = REFUSED;
    else if (event.type === 'response.failed' || event.type === 'error') throw new AiError(messageFor(500));
  }
  return { notice };
}

const GEMINI = 'https://generativelanguage.googleapis.com/v1beta';

interface GeminiChunk {
  candidates?: Array<{ content?: { parts?: Array<{ text?: string; thought?: boolean }> }; finishReason?: string }>;
  promptFeedback?: { blockReason?: string };
}

async function askGemini({ key, model, system, turns, signal, onText }: AskInput): Promise<AskResult> {
  const response = await call(`${GEMINI}/models/${encodeURIComponent(model)}:streamGenerateContent?alt=sse`, {
    method: 'POST',
    headers: { 'x-goog-api-key': key, 'Content-Type': 'application/json' },
    signal,
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents: turns.map(({ role, text }) => ({ role: role === 'user' ? 'user' : 'model', parts: [{ text }] })),
      generationConfig: { maxOutputTokens: MAX_TOKENS },
    }),
  });
  let notice: string | null = null;
  for await (const event of readEvents(response)) {
    const { candidates, promptFeedback } = event as GeminiChunk;
    for (const part of candidates?.[0]?.content?.parts ?? []) if (part.text && !part.thought) onText(part.text);
    const reason = candidates?.[0]?.finishReason;
    if (reason === 'MAX_TOKENS') notice = CUT;
    else if (promptFeedback?.blockReason || (reason && reason !== 'STOP')) notice = REFUSED;
  }
  return { notice };
}

const ASK: Record<ProviderId, (input: AskInput) => Promise<AskResult>> = { claude: askClaude, openai: askOpenAi, gemini: askGemini };
export const askAi = (provider: ProviderId, input: AskInput) => ASK[provider](input);

/** Modelos de conversa que esta chave pode usar, o mais novo primeiro. Também serve para conferir a chave. */
export async function listModels(provider: ProviderId, key: string, signal: AbortSignal): Promise<string[]> {
  if (provider === 'claude') {
    const { Anthropic, client } = await claudeClient(key);
    return claudeErrors(Anthropic, async () => (await client.models.list({ limit: 100 }, { signal })).data.map((m) => m.id));
  }
  if (provider === 'openai') {
    const response = await call('https://api.openai.com/v1/models', { headers: { Authorization: `Bearer ${key}` }, signal });
    const { data = [] } = (await response.json()) as { data?: Array<{ id: string; created: number }> };
    return data
      .filter(({ id }) => /^(gpt-\d|o\d)/.test(id) && !/audio|realtime|image|tts|transcribe|search|instruct|codex|deep-research|\d{4}-\d{2}-\d{2}|-\d{4}(-|$)/.test(id))
      .sort((a, b) => b.created - a.created)
      .map(({ id }) => id);
  }
  const response = await call(`${GEMINI}/models?pageSize=1000`, { headers: { 'x-goog-api-key': key }, signal });
  const { models = [] } = (await response.json()) as { models?: Array<{ name: string; supportedGenerationMethods?: string[] }> };
  const names = models
    .filter((m) => m.supportedGenerationMethods?.includes('generateContent'))
    .map((m) => m.name.replace(/^models\//, ''))
    .filter((id) => id.startsWith('gemini-') && !/image|tts|audio|live|embedding|robotics|computer/.test(id));
  return names.sort((a, b) => b.localeCompare(a, 'en', { numeric: true }));
}
