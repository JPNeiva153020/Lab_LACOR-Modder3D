import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Logo } from '../../components/Logo.js';
import { trackName } from '../awards.js';
import type { Certificate as Data } from '../data.js';
import { PLAIN, PRIMARY } from '../ui.js';

export const spaced = (code: string) => code.replace(/(.{5})(?=.)/, '$1-');

/** Folha A4 deitada, sempre em papel branco. */
export function Certificate({ data, onClose }: { data: Data; onClose: () => void }) {
  const root = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    root.current?.focus();
    return () => before?.focus();
  }, []);
  return createPortal(
    <div className="report-layer fixed inset-0 z-50 bg-black/70 overflow-y-auto grid place-items-center p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <style>{'@media print { @page { size: A4 landscape; margin: 0 } }'}</style>
      <div ref={root} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Certificado" onKeyDown={(e) => e.key === 'Escape' && onClose()} className="report-box w-full max-w-[980px] focus:outline-none">
        <div className="certificate" data-testid="certificate" data-theme="light">
          <Logo className="certificate-logo" />
          <p className="certificate-kind">Certificado de estudos</p>
          <p className="certificate-text">O Lab LACOR Modder3D registra que</p>
          <p className="certificate-name">{data.name}</p>
          <p className="certificate-text">cumpriu todas as etapas de</p>
          <p className="certificate-track">{trackName(data.track)}</p>
          <p className="certificate-foot">
            <span>{new Date(data.at).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' })}</span>
            <span>Código {spaced(data.code)}</span>
          </p>
          <p className="certificate-note">Certificado interno do laboratório. Não é diploma nem curso reconhecido pelo MEC. Quem tem conta no laboratório confere o código na página Medalhas.</p>
        </div>
        <div className="no-print mt-4 flex justify-center gap-3">
          <button type="button" className={PRIMARY} onClick={() => print()}>
            Imprimir ou salvar em PDF
          </button>
          <button type="button" className={PLAIN} onClick={onClose}>
            Fechar
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
