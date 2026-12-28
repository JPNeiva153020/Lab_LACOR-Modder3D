import { useMemo } from 'react';
import { DEGREES, periodOf, subjectsOf, type CourseId } from '../bank/grades.js';
import { AREAS, SUBJECT } from '../bank/subjects.js';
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
  ingles: 'Inglês', metodologia: 'Metodologia', numerico: 'Numérico', dados: 'Dados', backend: 'Back-end', mobile: 'Celular', nuvem: 'Nuvem', requisitos: 'Modelagem', qualidade: 'Testes',
  sisinfo: 'Empresas', governanca: 'Governança', projetos: 'Projetos', financas: 'Finanças', empreender: 'Negócio',
  seguranca: 'Segurança', distribuidos: 'Distribuídos', compiladores: 'Compiladores', ia: 'IA', grafica: 'Gráfica', sociedade: 'Sociedade',
};
const ORDER = Object.keys(AREAS);
/** Uma coluna por período do curso; sem curso escolhido, uma por ano. */
function columns(course: CourseId | null): Array<{ title: string; ids: SubjectId[] }> {
  const list = subjectsOf(course);
  const at = (id: SubjectId) => (course ? periodOf(course, id) : SUBJECT[id].year);
  return Array.from({ length: course ? DEGREES[course].periods.length : 4 }, (_, i) => ({
    title: course ? `${i + 1}º` : `${i + 1}º ano`,
    ids: list.filter((id) => at(id) === i + 1).sort((a, b) => ORDER.indexOf(SUBJECT[a].area) - ORDER.indexOf(SUBJECT[b].area)),
  }));
}

const build = (course: CourseId | null) => ({ scene, camera, canvas, draw }: Stage) => {
  const COLS = columns(course);
  const GAP = 17.6 / COLS.length;
  const STEP = 2.1 / (COLS.length - 1);
  const DEEP = Math.max(...COLS.map((c) => c.ids.length));
  const ROW = Math.min(1.5, 11 / DEEP);
  const X = (i: number) => (i - (COLS.length - 1) / 2) * GAP;
  const PLACES = {} as Record<SubjectId, [number, number, number]>;
  COLS.forEach(({ ids }, c) => ids.forEach((id, i) => (PLACES[id] = [X(c) + (GAP > 3 ? (i % 2 ? 0.95 : -0.95) : 0), c * STEP, (i - (ids.length - 1) / 2) * ROW])));
  const floors = COLS.map((_, i) => {
    const y = i * STEP;
    const floor = box3(GAP - 0.1, y + 0.2, 11.4, '#222');
    floor.position.set(X(i), (y + 0.2) / 2 - 0.2, 0);
    scene.add(floor);
    return floor;
  });
  let titles: THREE.Sprite[] = [];
  const links = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ transparent: true, opacity: 0.45 }));
  const points: number[] = [];
  for (const s of Object.keys(PLACES).map((id) => SUBJECT[id as SubjectId]))
    for (const n of s.needs) {
      if (!PLACES[n]) continue;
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
  const nodes = Object.keys(PLACES).map((key) => {
    const s = SUBJECT[key as SubjectId];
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
    titles = COLS.map(({ title }, i) => {
      const t = label3(title, 0.62, ink);
      t.position.set(X(i), i * STEP + 0.3, 6.2);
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
};

export default function CourseMap({ course, ...state }: MapState & { course: CourseId | null }) {
  const make = useMemo(() => build(course), [course]);
  return <Scene3D key={course ?? 'todas'} build={make} state={state} label="Mapa do curso em 3D, com uma torre por matéria. A lista abaixo tem as mesmas matérias." eye={[-2.4, 12.8, 14.8]} look={[-0.3, 0.2, 1.1]} wide={1.9} className="h-[300px] md:h-[460px]" />;
}
