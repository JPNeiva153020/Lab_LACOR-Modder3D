import { useLayoutEffect, useRef, useState } from "react";
import { ArrowRight } from "lucide-react";
import { useCloudStore } from "../cloud/useCloudStore.js";
import bodyArt from "../mascot/robo-corpo.webp";
import armArt from "../mascot/robo-braco.webp";
import eyesArt from "../mascot/robo-olhos.webp";
import { AccountSteps } from "./AccountDialog.js";
import { drawBoard, type Board } from "./entranceBoard.js";
import { Logo } from "./Logo.js";

const WORDS = ["Estude.", "Crie.", "Programe.", "Evolua."];
const FORMS = {
  first: {
    title: "Crie sua conta",
    label: "Use o e\u2011mail que recebeu o convite",
    other: "Já tenho conta",
  },
  back: {
    title: "Entre na sua conta",
    label: "Digite o e\u2011mail da sua conta",
    other: "Criar conta",
  },
} as const;

/** O robô dentro do anel, com as trilhas de circuito saindo dele. Tudo desenhado na hora, nítido em qualquer tela. */
function Stage({ lit }: { lit: boolean }) {
  const robot = useRef<HTMLDivElement | null>(null);
  const [board, setBoard] = useState<Board | null>(null);
  useLayoutEffect(() => {
    const el = robot.current!;
    const root = el.closest<HTMLElement>(".entry")!;
    const draw = () =>
      setBoard(
        drawBoard(root.clientWidth, root.clientHeight, {
          left: el.offsetLeft,
          top: el.offsetTop,
          width: el.offsetWidth,
          height: el.offsetHeight,
        }),
      );
    draw();
    const watch = new ResizeObserver(draw);
    watch.observe(root);
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  return (
    <>
      {board && (
        <svg
          aria-hidden
          className="entry-board"
          data-lit={lit}
          width={board.width}
          height={board.height}
        >
          <defs>
            <radialGradient id="entry-night" cy=".46">
              <stop offset="0" stopColor="#14466f" />
              <stop offset=".62" stopColor="#0a2440" />
              <stop offset="1" stopColor="#071627" />
            </radialGradient>
          </defs>
          {board.traces.map(({ d, end: [x, y], pulse }) => (
            <g key={d}>
              <path className="trace" d={d} />
              <circle className="trace" cx={x} cy={y} r={8} />
              {pulse && (
                <path
                  className="pulse"
                  pathLength={1}
                  d={d}
                  style={{
                    animationDuration: `${pulse.every}s`,
                    animationDelay: `${pulse.after}s`,
                  }}
                />
              )}
            </g>
          ))}
          <circle
            cx={board.ring.x}
            cy={board.ring.y}
            r={board.ring.r}
            fill="url(#entry-night)"
            stroke="#00b0f0"
            strokeWidth={board.ring.r * 0.075}
          />
        </svg>
      )}
      <div ref={robot} aria-hidden className="entry-robot">
        <div>
          <img src={bodyArt} alt="" draggable={false} />
          <img src={eyesArt} alt="" draggable={false} className="eyes" />
          <img src={armArt} alt="" draggable={false} className="arm" />
        </div>
      </div>
    </>
  );
}

/** A entrada do laboratório. Com `onEnter`, é só a abertura: quem já está dentro volta com um clique. */
export function Entrance({ onEnter }: { onEnter?: () => void }) {
  const phase = useCloudStore((s) => s.phase);
  const message = useCloudStore((s) => s.message);
  const [form, setForm] = useState<keyof typeof FORMS | null>(null);
  const [near, setNear] = useState(false);
  const outside = phase === "signed_out";
  const welcome = Boolean(onEnter) || (outside && !form);
  const text = FORMS[form ?? "back"];
  const lightUp = {
    onPointerEnter: () => setNear(true),
    onPointerLeave: () => setNear(false),
  };

  return (
    <main data-testid="door" className="entry">
      <Stage lit={near || !welcome} />
      <div className="entry-scroll">
        {welcome ? (
          <div key="welcome" className="entry-column entry-welcome">
            <Logo className="entry-logo" />
            <h1 aria-label={WORDS.join(" ")}>
              {WORDS.map((word, i) => (
                <span
                  key={word}
                  style={{ animationDelay: `${150 + i * 130}ms` }}
                >
                  {word}
                </span>
              ))}
            </h1>
            <p>
              Computação, eletrônica, robótica e modelagem 3D em um só lugar.
            </p>
            {message && !onEnter && (
              <p role="alert" className="text-warn-ink">
                {message}
              </p>
            )}
            <div className="entry-buttons">
              <button
                type="button"
                data-testid="start"
                className="entry-go"
                {...lightUp}
                onClick={onEnter ?? (() => setForm("first"))}
              >
                Comece sua jornada
                <ArrowRight aria-hidden />
              </button>
              {!onEnter && (
                <button
                  type="button"
                  data-testid="have-account"
                  className="entry-other"
                  {...lightUp}
                  onClick={() => setForm("back")}
                >
                  Já tenho conta
                </button>
              )}
            </div>
          </div>
        ) : (
          <div key={outside ? form : phase} className="entry-column entry-form">
            <Logo className="entry-logo" />
            <AccountSteps title={text.title} label={text.label} />
            {outside && (
              <>
                <p>Mandamos um código de 6 números.</p>
                <div aria-hidden className="entry-code">
                  {[0, 1, 2, 3, 4, 5].map((i) => (
                    <i
                      key={i}
                      style={{ animationDelay: `${300 + i * 90}ms` }}
                    />
                  ))}
                </div>
                <button
                  type="button"
                  className="entry-link"
                  onClick={() => setForm(form === "first" ? "back" : "first")}
                >
                  {text.other}
                </button>
                <button
                  type="button"
                  className="entry-link"
                  onClick={() => setForm(null)}
                >
                  Voltar
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </main>
  );
}
