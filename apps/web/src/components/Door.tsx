import { Suspense, lazy, useEffect } from 'react';
import { cloudAvailable } from '../cloud/config.js';
import { loadUser } from '../cloud/session.js';
import { useCloudStore } from '../cloud/useCloudStore.js';
import { atHome, closeCopy } from '../seal/seal.js';
import { Mascot } from '../mascot/Mascot.js';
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
    <main data-testid="door" className="h-screen overflow-y-auto lg:overflow-hidden lg:grid lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
      <div className="night relative h-[36dvh] lg:h-full lg:[mask-image:linear-gradient(to_right,#000_82%,transparent)]">
        <Mascot className="absolute! left-1/2 top-1/2 lg:top-[46%] -translate-1/2 h-full lg:h-auto lg:w-[min(92%,82dvh)]" />
        <p className="max-lg:hidden absolute inset-x-0 bottom-[7%] text-center font-display text-[30px] font-bold text-white pointer-events-none">Monte, programe e veja funcionar</p>
      </div>
      <div className="lg:h-full lg:overflow-y-auto">
        <div className="enter min-h-full mx-auto w-full max-w-[440px] px-5 py-8 lg:py-10 flex flex-col justify-center text-[14px]">
          <Logo className="h-10 w-auto self-start" />
          <h1 className="mt-6 text-[30px] leading-tight font-bold">Lab LACOR Modder3D</h1>
          <p className="mt-2 mb-7 text-[15px] text-ink-2">O laboratório está aberto só para convidados.</p>
          <AccountSteps />
        </div>
      </div>
    </main>
  );
}
