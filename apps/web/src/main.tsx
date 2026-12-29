import { StrictMode, Suspense, lazy } from 'react';
import { createRoot } from 'react-dom/client';
import { Door } from './components/Door.js';
import { CrashScreen } from './components/CrashScreen.js';
import { keepKeysInDialog } from './components/dialogKeys.js';
import '@fontsource-variable/inter';
import '@fontsource-variable/jetbrains-mono';
import '@fontsource-variable/archivo/wdth.css';
import './styles/index.css';
import { Opening } from './mascot/Opening.js';
import { startAppearance } from './store/prefs.js';
import { readPhoneLink } from './sumo/phone.js';
import { atHome, closeCopy } from './seal/seal.js';

const PhonePad = lazy(() => import('./components/PhonePad.js').then((m) => ({ default: m.PhonePad })));

startAppearance();
keepKeysInDialog();

// O celular que leu o código do duelo abre só a alavanca
const pad = readPhoneLink(location.hash);
// Ler outro código com a página já aberta só muda o que vem depois do #
addEventListener('hashchange', () => (pad || readPhoneLink(location.hash)) && location.reload());

if (atHome()) {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <CrashScreen>
        {pad ? (
          <Suspense fallback={null}>
            <PhonePad {...pad} />
          </Suspense>
        ) : (
          <>
            <Door />
            <Opening />
          </>
        )}
      </CrashScreen>
    </StrictMode>,
  );
} else closeCopy();
