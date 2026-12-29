import { useEffect, useRef, useState } from 'react';
import { ART } from '../art/index.js';
import { stillMascot } from '../store/prefs.js';
import { stageFree } from './gate.js';
import waveFile from './robo-oi.mp4';
import idleFile from './robo.mp4';

/** Sem ninguém mexer por estas voltas (uns 30 s), o robô para e não gasta mais nada. */
const REST_AFTER = 8;

/**
 * O robô da LACOR, no vídeo dele. O quadro é sempre um quadrado inteiro: a tela pode encolher o robô,
 * nunca cortar braço ou mão. Sem vídeo (animações desligadas, sem internet), fica a foto.
 */
export function Mascot({ className = '' }: { className?: string }) {
  const box = useRef<HTMLDivElement | null>(null);
  const idle = useRef<HTMLVideoElement | null>(null);
  const wave = useRef<HTMLVideoElement | null>(null);
  const loops = useRef(0);
  const [showing, setShowing] = useState<'photo' | 'idle' | 'wave'>('photo');

  // Quem recusa tocar (economia de bateria, sem internet) fica com o que já está na tela
  const play = (video: HTMLVideoElement | null) => void video?.play().catch(() => undefined);
  const breathe = () => {
    loops.current = 0;
    play(idle.current);
  };

  useEffect(() => {
    if (stillMascot()) return;
    let alive = true;
    let seen = false;
    let free = false;
    const update = () => {
      if (!alive || !free) return;
      if (seen) breathe();
      else [idle, wave].forEach((v) => v.current?.pause());
    };
    const watch = new IntersectionObserver(([entry]) => {
      seen = entry.isIntersecting;
      update();
    });
    watch.observe(box.current!);
    void stageFree().then(() => {
      free = true;
      update();
    });
    return () => {
      alive = false;
      watch.disconnect();
    };
  }, []);

  const greet = () => {
    const video = wave.current;
    if (!video || stillMascot()) return;
    video.currentTime = 0;
    play(video);
  };

  return (
    <div ref={box} aria-hidden data-mascot={showing} onClick={greet} className={`mascot ${className}`}>
      <img src={ART.robo} alt="" draggable={false} />
      <video
        ref={idle}
        src={idleFile}
        muted
        playsInline
        preload="none"
        data-on={showing !== 'photo'}
        onPlaying={() => setShowing((now) => (now === 'photo' ? 'idle' : now))}
        onEnded={() => ++loops.current < REST_AFTER && play(idle.current)}
      />
      <video
        ref={wave}
        src={waveFile}
        muted
        playsInline
        preload="none"
        data-on={showing === 'wave'}
        onPlaying={() => setShowing('wave')}
        onEnded={() => {
          // O último quadro do tchau é o vizinho do primeiro do repouso
          if (idle.current) idle.current.currentTime = 0;
          breathe();
          setShowing('idle');
        }}
      />
    </div>
  );
}
