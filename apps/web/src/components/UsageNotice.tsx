import { cloudAvailable } from '../cloud/config.js';
import { useCloudStore } from '../cloud/useCloudStore.js';
import { useUsage } from '../cloud/usage.js';

/** Aviso de fase de testes para quem ainda não tem conta. */
export function UsageNotice() {
  const { choice, choose } = useUsage();
  const phase = useCloudStore((s) => s.phase);
  if (!cloudAvailable || choice !== null || phase !== 'signed_out') return null;
  return (
    <section data-testid="usage-notice" aria-label="Fase de testes" className="mb-6 p-4 rounded-md bg-panel flex flex-wrap items-center gap-x-6 gap-y-3 text-[13px]">
      <p className="flex-1 min-w-[260px] text-ink-2">
        <strong className="font-medium text-ink">O laboratório está em fase de testes.</strong> Podemos contar quanto tempo cada área é usada e o tipo
        de aparelho, para saber o que melhorar? Não guardamos o que você cria nem quem você é.
      </p>
      <div className="flex gap-2">
        <button type="button" data-testid="usage-yes" onClick={() => choose('yes')} className="min-h-9 px-4 rounded bg-accent-solid text-white font-medium">
          Pode contar
        </button>
        <button type="button" data-testid="usage-no" onClick={() => choose('no')} className="min-h-9 px-3 rounded bg-raised hover:bg-raised/70">
          Não contar
        </button>
      </div>
    </section>
  );
}

/** Para mudar de ideia depois. */
export function UsageSwitch() {
  const { choice, choose } = useUsage();
  const signedIn = useCloudStore((s) => s.phase === 'ready');
  if (!cloudAvailable || (choice === null && !signedIn)) return null;
  const on = choice !== 'no';
  return (
    <button type="button" data-testid="usage-switch" onClick={() => choose(on ? 'no' : 'yes')} className="underline underline-offset-2 hover:text-ink">
      {on ? 'Parar de contar meu uso' : 'Voltar a contar meu uso'}
    </button>
  );
}
