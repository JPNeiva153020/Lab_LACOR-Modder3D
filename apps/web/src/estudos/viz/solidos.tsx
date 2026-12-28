import { useMemo, useState } from 'react';
import { rng } from '../bank/index.js';
import { BTN, ON, Say, Slider, calm, num, useSteps } from './parts.js';
import { Scene3D, THREE, box3, label3, token, type Stage } from './Scene3D.js';

// Ordenação --------------------------------------------------------------------
interface SortStep {
  v: number[];
  look: number[];
  fixed: number[];
  text: string;
}
const SORTS: Record<string, (v: number[], step: (s: Omit<SortStep, 'v'>) => void) => void> = {
  Bolha: (v, step) => {
    const fixed: number[] = [];
    for (let i = 0; i < v.length; i++) {
      for (let j = 0; j < v.length - 1 - i; j++) {
        step({ look: [j, j + 1], fixed: [...fixed], text: `Compara ${v[j]} com ${v[j + 1]}.` });
        if (v[j] > v[j + 1]) {
          [v[j], v[j + 1]] = [v[j + 1], v[j]];
          step({ look: [j, j + 1], fixed: [...fixed], text: 'Fora de ordem: troca.' });
        }
      }
      fixed.push(v.length - 1 - i);
    }
  },
  Inserção: (v, step) => {
    for (let i = 1; i < v.length; i++) {
      for (let j = i; j > 0 && v[j - 1] > v[j]; j--) {
        step({ look: [j - 1, j], fixed: [], text: `${v[j]} é menor que ${v[j - 1]}: anda para a esquerda.` });
        [v[j - 1], v[j]] = [v[j], v[j - 1]];
      }
      step({ look: [i], fixed: [], text: `Os ${i + 1} primeiros já estão em ordem entre si.` });
    }
  },
  Seleção: (v, step) => {
    const fixed: number[] = [];
    for (let i = 0; i < v.length; i++) {
      let m = i;
      for (let j = i + 1; j < v.length; j++) {
        step({ look: [m, j], fixed: [...fixed], text: `O menor até aqui é ${v[m]}. Compara com ${v[j]}.` });
        if (v[j] < v[m]) m = j;
      }
      [v[i], v[m]] = [v[m], v[i]];
      fixed.push(i);
      step({ look: [i], fixed: [...fixed], text: `${v[i]} vai para a posição ${i}.` });
    }
  },
  Quick: (v, step) => {
    const fixed: number[] = [];
    const sort = (a: number, b: number) => {
      if (a > b) return;
      const pivot = v[b];
      let p = a;
      for (let j = a; j < b; j++) {
        step({ look: [j, b], fixed: [...fixed], text: `Pivô ${pivot}: ${v[j]} ${v[j] < pivot ? 'vai para o lado menor' : 'fica do lado maior'}.` });
        if (v[j] < pivot) {
          [v[p], v[j]] = [v[j], v[p]];
          p++;
        }
      }
      [v[p], v[b]] = [v[b], v[p]];
      fixed.push(p);
      step({ look: [p], fixed: [...fixed], text: `O pivô ${pivot} achou o lugar final.` });
      sort(a, p - 1);
      sort(p + 1, b);
    };
    sort(0, v.length - 1);
  },
};
const buildBars = ({ scene, animate }: Stage) => {
  const bars = Array.from({ length: 12 }, (_, i) => {
    const m = box3(0.62, 1, 0.62, 0xffffff);
    m.position.x = (i - 5.5) * 0.8;
    scene.add(m);
    return m;
  });
  const want = bars.map(() => 0.1);
  return ({ v, look, fixed }: SortStep) => {
    bars.forEach((b, i) => {
      want[i] = v[i] / 5;
      (b.material as THREE.MeshStandardMaterial).color.copy(look.includes(i) ? token('warn') : fixed.includes(i) || look.length === 0 ? token('ok') : token('accent'));
    });
    const jump = calm();
    animate((dt) => {
      let moving = false;
      bars.forEach((b, i) => {
        const gap = want[i] - b.scale.y;
        b.scale.y += jump || Math.abs(gap) < 0.01 ? gap : gap * Math.min(1, dt * 14);
        b.position.y = b.scale.y / 2 - 1.2;
        moving ||= Math.abs(want[i] - b.scale.y) > 0.01;
      });
      return moving;
    });
  };
};
export function Ordenacao() {
  const [kind, setKind] = useState('Bolha');
  const [seed, setSeed] = useState(3);
  const steps = useMemo(() => {
    const v = rng(seed).shuffle([2, 3, 4, 5, 6, 7, 9, 10, 11, 13, 15, 17]);
    const out: SortStep[] = [];
    SORTS[kind](v, (s) => out.push({ ...s, v: [...v] }));
    return [...out, { v: [...v], look: [], fixed: [], text: `Pronto, em ${out.length} passos.` }];
  }, [kind, seed]);
  const { at, setAt, controls } = useSteps(steps.length, 260);
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {Object.keys(SORTS).map((k) => (
          <button key={k} type="button" className={k === kind ? ON : BTN} aria-pressed={k === kind} onClick={() => (setKind(k), setAt(0))}>
            {k}
          </button>
        ))}
        <button type="button" className={BTN} onClick={() => (setSeed(seed + 1), setAt(0))}>
          Embaralhar
        </button>
      </div>
      <Scene3D build={buildBars} state={steps[at]} label={`Barras em 3D sendo ordenadas pelo método ${kind}`} eye={[0, 2.8, 10]} look={[0, 0.3, 0]} />
      <Say>{steps[at].text}</Say>
      {controls}
    </div>
  );
}

// Pilha e fila -------------------------------------------------------------------
const COLORS = [0x3b82f6, 0x10b981, 0xf59e0b, 0xec4899, 0x8b5cf6, 0x06b6d4, 0xf97316];
const buildStack = ({ scene, animate }: Stage) => {
  const blocks = new Map<number, THREE.Group>();
  const floor = box3(8, 0.06, 1.6, 0x64748b);
  floor.position.y = -1.6;
  scene.add(floor);
  return ({ items, queue }: { items: number[]; queue: boolean }) => {
    for (const [id, g] of blocks)
      if (!items.includes(id)) {
        scene.remove(g);
        blocks.delete(id);
      }
    items.forEach((id) => {
      if (blocks.has(id)) return;
      const g = new THREE.Group();
      const text = label3(String(id), 0.46, '#ffffff');
      text.position.z = 0.6;
      g.add(box3(1, 0.62, 1, COLORS[id % COLORS.length]), text);
      g.position.set(queue ? 5 : 0, queue ? -1.24 : 3, 0);
      scene.add(g);
      blocks.set(id, g);
    });
    animate((dt) => {
      let moving = false;
      items.forEach((id, i) => {
        const g = blocks.get(id);
        if (!g) return;
        const to = queue ? new THREE.Vector3(i * 1.12 - 3.3, -1.24, 0) : new THREE.Vector3(0, i * 0.66 - 1.24, 0);
        g.position.lerp(to, calm() ? 1 : Math.min(1, dt * 9));
        if (g.position.distanceTo(to) > 0.01) moving = true;
        else g.position.copy(to);
      });
      return moving;
    });
  };
};
export function Pilha() {
  const [queue, setQueue] = useState(false);
  const [items, setItems] = useState([1, 2, 3]);
  const [next, setNext] = useState(4);
  const [text, setText] = useState('Coloque e retire itens para ver quem sai primeiro.');
  const state = useMemo(() => ({ items, queue }), [items, queue]);
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {[false, true].map((q) => (
          <button key={String(q)} type="button" className={q === queue ? ON : BTN} aria-pressed={q === queue} onClick={() => setQueue(q)}>
            {q ? 'Fila' : 'Pilha'}
          </button>
        ))}
        <button type="button" className={BTN} disabled={items.length >= 7} onClick={() => (setItems([...items, next]), setNext(next + 1), setText(`${next} entrou ${queue ? 'no fim da fila' : 'no topo da pilha'}.`))}>
          {queue ? 'Enfileirar' : 'Empilhar'}
        </button>
        <button
          type="button"
          className={BTN}
          disabled={!items.length}
          onClick={() => {
            const out = queue ? items[0] : items[items.length - 1];
            setItems(items.filter((x) => x !== out));
            setText(queue ? `Saiu ${out}, o primeiro que entrou.` : `Saiu ${out}, o último que entrou.`);
          }}
        >
          {queue ? 'Desenfileirar' : 'Desempilhar'}
        </button>
      </div>
      <Scene3D build={buildStack} state={state} label={`${queue ? 'Fila' : 'Pilha'} com ${items.join(', ') || 'nenhum item'}`} eye={[2.1, 2.3, 7.4]} />
      <Say>{text}</Say>
    </div>
  );
}

// Matriz -------------------------------------------------------------------------
const buildMatrix = ({ scene, draw }: Stage) => {
  const cube = new THREE.Group();
  const solid = box3(1.4, 1.4, 1.4, 0xffffff);
  solid.add(new THREE.LineSegments(new THREE.EdgesGeometry(solid.geometry), new THREE.LineBasicMaterial({ color: 0xffffff })));
  cube.add(solid);
  cube.matrixAutoUpdate = false;
  const ghost = new THREE.LineSegments(new THREE.EdgesGeometry(solid.geometry), new THREE.LineBasicMaterial({ color: 0x94a3b8 }));
  scene.add(cube, ghost, new THREE.AxesHelper(2.6), new THREE.GridHelper(8, 8, 0x64748b, 0x475569));
  for (const [t, x, y, z] of [['x', 2.8, 0, 0], ['y', 0, 2.8, 0], ['z', 0, 0, 2.8]] as const) {
    const l = label3(t, 0.4, '#94a3b8');
    l.position.set(x, y, z);
    scene.add(l);
  }
  return (m: number[]) => {
    (solid.material as THREE.MeshStandardMaterial).color.copy(token('accent'));
    cube.matrix.set(m[0], m[1], 0, 0, m[2], m[3], 0, 0, 0, 0, 1, 0, 0, 0, 0, 1);
    cube.matrixWorldNeedsUpdate = true;
    draw();
  };
};
export function Matriz() {
  const [m, setM] = useState([1, 0, 0, 1]);
  const det = m[0] * m[3] - m[1] * m[2];
  const c = Math.SQRT1_2;
  const ready: Array<[string, number[]]> = [['Original', [1, 0, 0, 1]], ['Girar 45°', [c, -c, c, c]], ['Dobrar x', [2, 0, 0, 1]], ['Inclinar', [1, 0.8, 0, 1]], ['Espelhar', [-1, 0, 0, 1]], ['Achatar', [1, 0.5, 0.5, 0.25]]];
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {ready.map(([name, v]) => (
          <button key={name} type="button" className={BTN} onClick={() => setM(v)}>
            {name}
          </button>
        ))}
      </div>
      <Scene3D build={buildMatrix} state={m} label="Cubo transformado pela matriz" eye={[3.4, 3, 6]} />
      <div className="grid grid-cols-2 gap-x-6">
        {['linha 1, coluna 1', 'linha 1, coluna 2', 'linha 2, coluna 1', 'linha 2, coluna 2'].map((name, i) => (
          <Slider key={name} label={name} value={m[i]} min={-2} max={2} step={0.05} show={(v) => num(v)} onChange={(v) => setM(m.map((x, k) => (k === i ? v : x)))} />
        ))}
      </div>
      <Say>
        Determinante: {num(det)}. {Math.abs(det) < 0.01 ? 'O cubo virou uma folha: essa matriz não tem inversa.' : `O volume ficou ${num(Math.abs(det))} vezes o original${det < 0 ? ', e a figura foi espelhada' : ''}.`}
      </Say>
    </div>
  );
}

// Descida do gradiente ------------------------------------------------------------
const hill = (x: number, z: number) => 0.12 * (x * x + z * z) + 0.55 * Math.sin(1.4 * x) + 0.35 * Math.cos(1.6 * z);
const slope = (x: number, z: number) => [0.24 * x + 0.77 * Math.cos(1.4 * x), 0.24 * z - 0.56 * Math.sin(1.6 * z)];
const buildHill = ({ scene, draw }: Stage) => {
  const geo = new THREE.PlaneGeometry(7, 7, 56, 56).rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const colors: number[] = [];
  for (let i = 0; i < pos.count; i++) {
    const y = hill(pos.getX(i), pos.getZ(i));
    pos.setY(i, y);
    const c = new THREE.Color().setHSL(0.6 - Math.min(1, Math.max(0, (y + 1) / 4)) * 0.55, 0.65, 0.5);
    colors.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  scene.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.7 })));
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.16, 24, 16), new THREE.MeshStandardMaterial({ color: 0xffffff }));
  const line = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xffffff }));
  scene.add(ball, line);
  return (path: Array<[number, number]>) => {
    const points = path.map(([x, z]) => new THREE.Vector3(x, hill(x, z) + 0.12, z));
    ball.position.copy(points[points.length - 1]);
    line.geometry.dispose();
    line.geometry = new THREE.BufferGeometry().setFromPoints(points);
    draw();
  };
};
export function Gradiente() {
  const [rate, setRate] = useState(0.3);
  const [path, setPath] = useState<Array<[number, number]>>([[3, 2.6]]);
  const walk = (n: number) => {
    const next = [...path];
    for (let i = 0; i < n; i++) {
      const [x, z] = next[next.length - 1];
      const [dx, dz] = slope(x, z);
      const fit = (v: number) => Math.max(-3.4, Math.min(3.4, v));
      next.push([fit(x - rate * dx), fit(z - rate * dz)]);
    }
    setPath(next.slice(-400));
  };
  const [x, z] = path[path.length - 1];
  const steep = Math.hypot(...slope(x, z));
  const place = (sx: number, sz: number) => setPath([[sx, sz]]);
  return (
    <div className="space-y-3">
      <Scene3D build={buildHill} state={path} label="Superfície do erro com uma bolinha que desce" eye={[3.6, 8.2, 7]} look={[0, 0.5, 0]} />
      <div className="flex flex-wrap items-end gap-3">
        <button type="button" className={ON} onClick={() => walk(1)}>
          Um passo
        </button>
        <button type="button" className={BTN} onClick={() => walk(20)}>
          Vinte passos
        </button>
        <button type="button" className={BTN} onClick={() => place(3, 2.6)}>
          Começar na direita
        </button>
        <button type="button" className={BTN} onClick={() => place(-3, -2.4)}>
          Começar na esquerda
        </button>
        <Slider label="Taxa de aprendizado" value={rate} min={0.05} max={2.4} step={0.05} show={(v) => num(v)} onChange={setRate} />
      </div>
      <Say>
        Erro: {num(hill(x, z), 3)} depois de {path.length - 1} passos. {steep < 0.02 ? 'Chegou a um vale: a inclinação é quase zero.' : rate > 1.5 ? 'Taxa alta: os passos pulam o vale.' : 'Cada passo vai contra a inclinação.'}
      </Say>
    </div>
  );
}

// Luz ------------------------------------------------------------------------------
interface Light {
  angle: number;
  rough: number;
  wire: boolean;
  detail: number;
}
const buildLight = ({ scene, draw }: Stage) => {
  for (const l of scene.children.filter((o) => (o as THREE.Light).isLight)) scene.remove(l);
  scene.add(new THREE.AmbientLight(0xffffff, 0.35));
  const lamp = new THREE.PointLight(0xffffff, 60);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.12), new THREE.MeshBasicMaterial({ color: 0xffe08a }));
  const ball = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ metalness: 0.2 }));
  const cube = box3(1.1, 1.1, 1.1, 0xf59e0b);
  cube.position.set(1.7, -0.45, 0);
  cube.rotation.y = 0.5;
  const floor = new THREE.Mesh(new THREE.CircleGeometry(4, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x64748b }));
  floor.position.y = -1;
  scene.add(lamp, bulb, ball, cube, floor);
  ball.position.set(-0.8, 0, 0);
  let detail = 0;
  return (s: Light) => {
    const m = ball.material as THREE.MeshStandardMaterial;
    m.color.copy(token('accent'));
    m.roughness = s.rough;
    m.wireframe = s.wire;
    if (s.detail !== detail) {
      ball.geometry.dispose();
      ball.geometry = new THREE.SphereGeometry(1, s.detail, Math.max(3, Math.round(s.detail / 2)));
      detail = s.detail;
    }
    lamp.position.set(Math.cos(s.angle) * 3.4, 2.4, Math.sin(s.angle) * 3.4);
    bulb.position.copy(lamp.position);
    draw();
  };
};
export function Luz() {
  const [s, set] = useState<Light>({ angle: 0.8, rough: 0.3, wire: false, detail: 32 });
  return (
    <div className="space-y-3">
      <Scene3D build={buildLight} state={s} label="Esfera e cubo iluminados por uma lâmpada" eye={[2, 2.6, 7]} />
      <div className="flex flex-wrap gap-x-6 gap-y-2 items-end">
        <Slider label="Posição da lâmpada" value={s.angle} min={0} max={6.28} step={0.02} show={(v) => `${Math.round((v * 180) / Math.PI)}°`} onChange={(angle) => set({ ...s, angle })} />
        <Slider label="Aspereza" value={s.rough} min={0} max={1} step={0.02} show={(v) => `${Math.round(v * 100)}%`} onChange={(rough) => set({ ...s, rough })} />
        <Slider label="Divisões da esfera" value={s.detail} min={4} max={48} onChange={(detail) => set({ ...s, detail })} />
        <button type="button" className={s.wire ? ON : BTN} aria-pressed={s.wire} onClick={() => set({ ...s, wire: !s.wire })}>
          Ver os triângulos
        </button>
      </div>
      <Say>
        Esta esfera é feita de {(2 * s.detail * (Math.max(3, Math.round(s.detail / 2)) - 1)).toLocaleString('pt-BR')} triângulos. {s.rough < 0.25 ? 'Superfície lisa: o brilho fica pequeno e forte.' : s.rough > 0.7 ? 'Superfície áspera: a luz se espalha e o brilho some.' : ''}
      </Say>
    </div>
  );
}
