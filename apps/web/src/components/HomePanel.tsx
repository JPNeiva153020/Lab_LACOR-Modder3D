import type { ReactNode } from 'react';
import { ArrowRight, type LucideIcon } from 'lucide-react';
import { Reveal } from './Reveal.js';

export interface Way {
  title: string;
  text: string;
  run?: () => void;
  href?: string;
  testId?: string;
}

/** Um quadro da página inicial: a área, o que ela faz, a cena e, embaixo, por onde entrar. */
export function HomePanel({ id, icon: Icon, name, title, text, ways = [], busy, layout = 'left', children }: { id: string; icon: LucideIcon; name: string; title: string; text: string; ways?: Way[]; busy?: boolean; layout?: 'left' | 'right' | 'below'; children: ReactNode }) {
  const wide = layout === 'below';
  return (
    <Reveal className="mt-6 sm:mt-10">
      <section aria-labelledby={id} data-testid={`panel-${id}`} className="rounded-2xl border border-line bg-panel overflow-hidden">
        <p className="h-12 px-5 sm:px-8 flex items-center gap-2.5 border-b border-line text-[14px] font-medium">
          <Icon aria-hidden className="w-[18px] h-[18px] text-accent-ink" />
          {name}
        </p>
        <div className={wide ? '' : 'grid lg:grid-cols-2 lg:min-h-[440px]'}>
          <div className={wide ? 'p-5 sm:p-8 grid lg:grid-cols-[1.35fr_1fr] gap-x-12 gap-y-4 items-end' : 'p-5 sm:p-8 lg:p-10 flex flex-col justify-center'}>
            <h2 id={id} className="big-title text-[28px] sm:text-[38px] xl:text-[44px]">
              {title}
            </h2>
            <p className={`text-[16px] leading-relaxed text-ink-2 max-w-[52ch] ${wide ? '' : 'mt-5'}`}>{text}</p>
          </div>
          <div className={`min-w-0 bg-canvas ${wide ? 'border-t' : `max-lg:border-t ${layout === 'left' ? 'lg:order-first lg:border-r' : 'lg:border-l'}`} border-line`}>{children}</div>
        </div>
        {ways.length > 0 && (
          <div className="grid sm:grid-cols-2 border-t border-line max-sm:divide-y sm:divide-x divide-line">
            {ways.map(({ title: label, text: note, run, href, testId }) => {
              const Tag = href ? 'a' : 'button';
              return (
                <Tag key={label} {...(href ? { href } : { type: 'button' as const, disabled: busy, onClick: run })} data-testid={testId} className="group min-h-20 px-5 sm:px-8 py-4 flex items-center gap-4 text-left hover:bg-raised disabled:opacity-60">
                  <span className="flex-1">
                    <span className="block text-[17px] font-semibold">{label}</span>
                    <span className="block mt-0.5 text-[14px] leading-snug text-ink-2">{note}</span>
                  </span>
                  <ArrowRight aria-hidden className="w-5 h-5 shrink-0 text-accent-ink transition-transform group-hover:translate-x-1" />
                </Tag>
              );
            })}
          </div>
        )}
      </section>
    </Reveal>
  );
}
