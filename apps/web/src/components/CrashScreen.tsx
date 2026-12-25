import { Component, type ReactNode } from 'react';

/** Uma falha em uma tela não pode deixar a pessoa olhando para o vazio. */
export class CrashScreen extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main role="alert" className="fixed inset-0 bg-canvas grid place-items-center p-6">
        <div className="max-w-[420px]">
          <h1 className="text-[18px] font-semibold text-ink">O laboratório parou de responder</h1>
          <p className="mt-2 text-[13px] text-ink-2 leading-relaxed">
            Uma tela falhou. O que já tinha sido salvo neste navegador continua guardado. Recarregue para voltar aos seus projetos.
          </p>
          <button
            type="button"
            onClick={() => location.reload()}
            className="mt-4 h-9 px-4 rounded bg-accent-solid hover:bg-accent-solid/85 text-white text-[13px]"
          >
            Recarregar
          </button>
        </div>
      </main>
    );
  }
}
