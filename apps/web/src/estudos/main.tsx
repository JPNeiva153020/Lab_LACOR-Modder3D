import { StrictMode, Suspense, lazy, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/inter';
import '@fontsource-variable/jetbrains-mono';
import '@fontsource-variable/archivo/wdth.css';
import '../styles/index.css';
import './estudos.css';
import { TERMS_VERSION, cloudAvailable } from '../cloud/config.js';
import { loadUser } from '../cloud/session.js';
import { CrashScreen } from '../components/CrashScreen.js';
import { keepKeysInDialog } from '../components/dialogKeys.js';
import { Logo } from '../components/Logo.js';
import { atHome, closeCopy } from '../seal/seal.js';
import { startAppearance } from '../store/prefs.js';

startAppearance();
keepKeysInDialog();

const App = lazy(() => import('./App.js').then((m) => ({ default: m.App })));

/** A mesma entrada do laboratório. Quem não entrou volta para lá, sem baixar os estudos. */
function Door() {
  useEffect(() => {
    const check = setTimeout(() => atHome() || closeCopy(), 20_000);
    return () => clearTimeout(check);
  }, []);
  const user = loadUser();
  if (!cloudAvailable || (user && user.terms === TERMS_VERSION)) {
    return (
      <Suspense fallback={<div role="status" className="h-screen grid place-items-center text-[14px] text-ink-2">Abrindo os estudos…</div>}>
        <App />
      </Suspense>
    );
  }
  return (
    <main data-testid="studies-door" className="h-screen overflow-y-auto">
      <div className="min-h-full mx-auto w-full max-w-[440px] px-5 py-10 flex flex-col justify-center">
        <Logo className="h-10 w-auto self-start" />
        <h1 className="mt-6 text-[30px] font-bold">Estudos LACOR</h1>
        <p className="mt-2 text-[16px] text-ink-2">{user ? 'O texto sobre os seus dados mudou. Leia e aceite no laboratório para continuar.' : 'Os estudos usam a mesma entrada do laboratório. Entre lá e volte para cá.'}</p>
        <a href="/" className="mt-6 self-start min-h-11 px-5 rounded-md bg-accent-solid hover:bg-accent-solid/85 text-white text-[15px] font-medium inline-flex items-center">
          {user ? 'Ler e aceitar' : 'Entrar no laboratório'}
        </a>
      </div>
    </main>
  );
}

if (atHome()) {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <CrashScreen>
        <Door />
      </CrashScreen>
    </StrictMode>,
  );
} else closeCopy();
