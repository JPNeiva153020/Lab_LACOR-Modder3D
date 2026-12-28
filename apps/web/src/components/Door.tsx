import { Suspense, lazy, useEffect } from 'react';
import { cloudAvailable } from '../cloud/config.js';
import { loadUser } from '../cloud/session.js';
import { useCloudStore } from '../cloud/useCloudStore.js';
import { atHome, closeCopy } from '../seal/seal.js';
import { AccountSteps } from './AccountDialog.js';
import { Logo } from './Logo.js';

// Quem não tem convite nem chega a baixar o laboratório
const App = lazy(() => import('../App.js').then((m) => ({ default: m.App })));

const Opening = () => <div role="status" className="h-screen grid place-items-center text-[13px] text-ink-2">Abrindo o laboratório…</div>;

/** O site publicado é só para convidados. Sem nuvem configurada (desenvolvimento) não há porta. */
export function Door() {
  const phase = useCloudStore((s) => s.phase);
  const checked = useCloudStore((s) => s.checked);
  useEffect(() => {
    void useCloudStore.getState().start();
    const check = setTimeout(() => atHome() || closeCopy(), 20_000);
    return () => clearTimeout(check);
  }, []);

  if (!cloudAvailable || phase === 'ready') {
    return (
      <Suspense fallback={<Opening />}>
        <App />
      </Suspense>
    );
  }
  if (!checked && loadUser()) return <Opening />;
  return (
    <main data-testid="door" className="h-screen overflow-y-auto">
      <div className="min-h-full mx-auto w-full max-w-[440px] px-5 py-10 flex flex-col justify-center text-[13px]">
        <Logo className="h-10 w-auto self-start" />
        <h1 className="mt-6 text-[22px] font-semibold">Lab LACOR Modder3D</h1>
        <p className="mt-1 mb-7 text-[14px] text-ink-2">O laboratório está aberto só para convidados.</p>
        <AccountSteps />
      </div>
    </main>
  );
}
