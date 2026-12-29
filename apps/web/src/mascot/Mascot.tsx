import { useEffect, useRef, useState } from 'react';
import { ART } from '../art/index.js';
import { stillMascot } from '../store/prefs.js';
import { clip } from './clip.js';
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
  const play = async (video: HTMLVideoElement | null, file: string) => {
    try {
      const url = await clip(file);
      if (!video?.isConnected) return;
      if (video.src !== url) video.src = url;
      await video.play();
    } catch {
      // Fica a foto, ou o último quadro
    }
  };
  const breathe = () => {
    loops.current = 0;
    void play(idle.current, idleFile);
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
    void play(video, waveFile);
  };

  return (
    <div ref={box} aria-hidden data-mascot={showing} onClick={greet} className={`mascot ${className}`}>
      <img src={ART.robo} alt="" draggable={false} />
      <video
        ref={idle}
        muted
        playsInline
        data-on={showing !== 'photo'}
        onPlaying={() => setShowing((now) => (now === 'photo' ? 'idle' : now))}
        onEnded={() => ++loops.current < REST_AFTER && void play(idle.current, idleFile)}
      />
      <video
        ref={wave}
        muted
        playsInline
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
