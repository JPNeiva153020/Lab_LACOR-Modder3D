import { Suspense, lazy, useEffect, useState } from 'react';
import { cloudAvailable } from '../cloud/config.js';
import { loadUser } from '../cloud/session.js';
import { useCloudStore } from '../cloud/useCloudStore.js';
import { atHome, closeCopy } from '../seal/seal.js';
import { openingAsked, openingSeen } from '../mascot/gate.js';
import { Entrance } from './Entrance.js';

// Quem não tem convite nem chega a baixar o laboratório
const App = lazy(() => import('../App.js').then((m) => ({ default: m.App })));

const Opening = () => <div role="status" className="h-screen grid place-items-center text-[13px] text-ink-2">Abrindo o laboratório…</div>;

/** O site publicado é só para convidados. Sem nuvem configurada (desenvolvimento) não há porta. */
export function Door() {
  const phase = useCloudStore((s) => s.phase);
  const checked = useCloudStore((s) => s.checked);
  const [again, setAgain] = useState(openingAsked);
  useEffect(() => {
    void useCloudStore.getState().start();
    const check = setTimeout(() => atHome() || closeCopy(), 20_000);
    return () => clearTimeout(check);
  }, []);

  if (!cloudAvailable || phase === 'ready') {
    const enter = () => {
      openingSeen();
      setAgain(false);
    };
    if (again) return <Entrance onEnter={enter} />;
    return (
      <Suspense fallback={<Opening />}>
        <App />
      </Suspense>
    );
  }
  if (!checked && loadUser()) return <Opening />;
  return <Entrance />;
}
