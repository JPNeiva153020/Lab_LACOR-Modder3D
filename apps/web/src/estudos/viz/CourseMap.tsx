import { AREAS, SUBJECTS } from '../bank/subjects.js';
import type { SubjectId } from '../bank/types.js';
import { Scene3D, THREE, box3, label3, token, type Stage } from './Scene3D.js';

export interface MapState {
  progress: Record<string, number>;
}

/** No mapa cabe só o apelido; o nome inteiro está na lista logo abaixo. */
const SHORT: Record<SubjectId, string> = {
  algoritmos: 'Algoritmos', discreta: 'Discreta', calculo: 'Cálculo', algebra: 'Álgebra', digitais: 'Digitais', web: 'Web',
  estruturas: 'Estruturas', poo: 'Objetos', estatistica: 'Estatística', arquitetura: 'Arquitetura', banco: 'Banco de dados', grafos: 'Grafos', complexidade: 'Análise',
  so: 'Sistemas op.', redes: 'Redes', engsoft: 'Engenharia', paradigmas: 'Paradigmas', linguagens: 'Linguagens', automatos: 'Teoria', embarcados: 'Robótica', ihc: 'Interação',
  seguranca: 'Segurança', distribuidos: 'Nuvem', compiladores: 'Compiladores', ia: 'IA', grafica: 'Gráfica', sociedade: 'Sociedade',
};
const ORDER = Object.keys(AREAS);
const STEP = 0.7;

export const PLACES = (() => {
  const out = {} as Record<SubjectId, [number, number, number]>;
  for (const year of [1, 2, 3, 4]) {
    const list = SUBJECTS.filter((s) => s.year === year).sort((a, b) => ORDER.indexOf(a.area) - ORDER.indexOf(b.area));
    list.forEach((s, i) => (out[s.id] = [(year - 2.5) * 4.4 + (i % 2 ? 0.95 : -0.95), (year - 1) * STEP, (i - (list.length - 1) / 2) * 1.35]));
  }
  return out;
})();

function build({ scene, camera, canvas, draw }: Stage) {
  const floors = [1, 2, 3, 4].map((year) => {
    const y = (year - 1) * STEP;
    const floor = box3(4.3, y + 0.2, 11, '#222');
    floor.position.set((year - 2.5) * 4.4, (y + 0.2) / 2 - 0.2, 0);
    scene.add(floor);
    return floor;
  });
  let titles: THREE.Sprite[] = [];
  const links = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ transparent: true, opacity: 0.45 }));
  const points: number[] = [];
  for (const s of SUBJECTS)
    for (const n of s.needs) {
      const a = new THREE.Vector3(...PLACES[n]);
      const b = new THREE.Vector3(...PLACES[s.id]);
      const mid = a.clone().lerp(b, 0.5);
      mid.y = Math.max(a.y, b.y) + 0.9;
      const curve = new THREE.QuadraticBezierCurve3(a.setY(a.y + 0.3), mid, b.setY(b.y + 0.3)).getPoints(12);
      for (let i = 1; i < curve.length; i++) points.push(...curve[i - 1].toArray(), ...curve[i].toArray());
    }
  links.geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  scene.add(links);

  const base = new THREE.CylinderGeometry(0.56, 0.62, 0.16, 6);
  const tower = new THREE.CylinderGeometry(0.46, 0.46, 1, 6).translate(0, 0.5, 0);
  const nodes = SUBJECTS.map((s) => {
    const group = new THREE.Group();
    group.position.set(...PLACES[s.id]);
    group.userData.id = s.id;
    const color = AREAS[s.area].color;
    const foot = new THREE.Mesh(base, new THREE.MeshStandardMaterial({ color, roughness: 0.5 }));
    foot.position.y = 0.08;
    const body = new THREE.Mesh(tower, new THREE.MeshStandardMaterial({ color, roughness: 0.35 }));
    body.position.y = 0.16;
    group.add(foot, body);
    scene.add(group);
    return { id: s.id, group, foot, body, label: null as THREE.Sprite | null };
  });

  const ray = new THREE.Raycaster();
  const at = new THREE.Vector2();
  const hit = (e: PointerEvent): SubjectId | null => {
    const r = canvas.getBoundingClientRect();
    at.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2);
    ray.setFromCamera(at, camera);
    return (ray.intersectObjects(nodes.flatMap((n) => [n.foot, n.body, ...(n.label ? [n.label] : [])]), false)[0]?.object.parent?.userData.id as SubjectId | undefined) ?? null;
  };
  let over: SubjectId | null = null;
  const light = (id: SubjectId | null) => {
    if (id === over) return;
    over = id;
    for (const n of nodes) for (const m of [n.foot, n.body]) m.material.emissive.set(n.id === id ? m.material.color : '#000').multiplyScalar(0.5);
    canvas.style.cursor = id ? 'pointer' : '';
    draw();
  };
  let from: [number, number] | null = null;
  canvas.addEventListener('pointermove', (e) => light(hit(e)));
  canvas.addEventListener('pointerleave', () => light(null));
  canvas.addEventListener('pointerdown', (e) => (from = [e.clientX, e.clientY]));
  canvas.addEventListener('pointerup', (e) => {
    // Girar o mapa não é escolher matéria
    const id = from && Math.hypot(e.clientX - from[0], e.clientY - from[1]) < 6 ? hit(e) : null;
    if (id) location.hash = `#/materias/${id}`;
  });

  return ({ progress }: MapState) => {
    const ink = `#${token('ink').getHexString()}`;
    const drop = (s: THREE.Sprite) => {
      s.material.map?.dispose();
      s.material.dispose();
      s.removeFromParent();
    };
    floors.forEach((f, i) => (f.material as THREE.MeshStandardMaterial).color.copy(token(i % 2 ? 'raised' : 'input')));
    (links.material as THREE.LineBasicMaterial).color.copy(token('ink-3'));
    titles.forEach(drop);
    titles = [1, 2, 3, 4].map((year) => {
      const t = label3(`${year}º ano`, 0.62, ink);
      t.position.set((year - 2.5) * 4.4, (year - 1) * STEP + 0.3, 6);
      scene.add(t);
      return t;
    });
    for (const n of nodes) {
      const p = progress[n.id] ?? 0;
      n.body.visible = p > 0;
      n.body.scale.y = 0.05 + p * 1.1;
      n.foot.material.opacity = p > 0 ? 1 : 0.55;
      n.foot.material.transparent = p === 0;
      if (n.label) drop(n.label);
      n.label = label3(SHORT[n.id], 0.42, ink);
      n.label.position.y = 0.55 + (p > 0 ? 0.05 + p * 1.1 : 0);
      n.group.add(n.label);
    }
    draw();
  };
}

export default function CourseMap(state: MapState) {
  return <Scene3D build={build} state={state} label="Mapa do curso em 3D, com uma torre por matéria. A lista abaixo tem as mesmas matérias." eye={[-2.4, 12.8, 14.8]} look={[-0.3, 0.2, 1.1]} wide={1.9} className="h-[300px] md:h-[460px]" />;
}
