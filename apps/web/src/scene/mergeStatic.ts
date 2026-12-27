import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/** As malhas originais ficam nesta camada: a câmera não as desenha, e o clique continua acertando cada uma. */
export const PICK_LAYER = 1;

/** Raio de clique que enxerga também as peças agrupadas. */
export function pickRaycaster(): THREE.Raycaster {
  const ray = new THREE.Raycaster();
  ray.layers.enable(PICK_LAYER);
  return ray;
}

const noRaycast = () => undefined;
const MOVES = ['dynamicRole', 'spinRole'];

const isPlain = (o: THREE.Object3D): o is THREE.Mesh<THREE.BufferGeometry, THREE.Material> =>
  o instanceof THREE.Mesh &&
  !(o instanceof THREE.InstancedMesh) &&
  !(o instanceof THREE.SkinnedMesh) &&
  !Array.isArray(o.material) &&
  o.material.visible &&
  // Transparência depende da ordem de desenho de cada malha
  !o.material.transparent &&
  o.renderOrder === 0 &&
  Object.keys(o.geometry.morphAttributes).length === 0 &&
  o.geometry.drawRange.start === 0 &&
  o.geometry.drawRange.count === Infinity;

const signature = (g: THREE.BufferGeometry): string =>
  Object.entries(g.attributes)
    .map(([name, a]) => `${name}${a.itemSize}${a.normalized}${a.array.constructor.name}`)
    .sort()
    .join();

const MAPS = ['map', 'alphaMap', 'aoMap', 'bumpMap', 'displacementMap', 'emissiveMap', 'envMap', 'lightMap', 'metalnessMap', 'normalMap', 'roughnessMap'] as const;
const DEFAULT_HOOK = new THREE.Material().onBeforeCompile;

/** Material liso: só cor, brilho e metal. O valor de cada ponto cabe na própria malha. */
const isPaint = (m: THREE.Material): m is THREE.MeshStandardMaterial =>
  m.type === 'MeshStandardMaterial' &&
  MAPS.every((k) => (m as THREE.MeshStandardMaterial)[k] === null) &&
  (m as THREE.MeshStandardMaterial).emissive.getHex() === 0 &&
  !(m as THREE.MeshStandardMaterial).wireframe &&
  !m.vertexColors &&
  !m.polygonOffset &&
  m.alphaTest === 0 &&
  m.depthTest &&
  m.depthWrite &&
  m.blending === THREE.NormalBlending &&
  m.onBeforeCompile === DEFAULT_HOOK;

const paintKey = (m: THREE.MeshStandardMaterial): string => [m.side, m.shadowSide, m.flatShading, m.envMapIntensity, m.fog, m.toneMapped, m.dithering].join();

/** O mesmo material padrão do three, lendo cor, brilho e metal de cada ponto em vez de um valor só. */
function paintMaterial(like: THREE.MeshStandardMaterial): THREE.MeshStandardMaterial {
  const { side, shadowSide, flatShading, envMapIntensity, fog, toneMapped, dithering } = like;
  const made = new THREE.MeshStandardMaterial({ side, shadowSide, flatShading, envMapIntensity, fog, toneMapped, dithering, vertexColors: true });
  made.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 finish;\nvarying vec2 vFinish;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFinish = finish;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vFinish;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vFinish.x;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vFinish.y;');
  };
  made.customProgramCacheKey = () => 'lacor-junto';
  return made;
}

/** Grava o acabamento em cada ponto e descarta o que um material sem textura não usa. */
function paint(g: THREE.BufferGeometry, m: THREE.MeshStandardMaterial): void {
  for (const name of Object.keys(g.attributes)) if (name !== 'position' && name !== 'normal') g.deleteAttribute(name);
  const n = g.getAttribute('position').count;
  const color = new Float32Array(n * 3);
  const finish = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    color.set([m.color.r, m.color.g, m.color.b], i * 3);
    finish.set([m.roughness, m.metalness], i * 2);
  }
  g.setAttribute('color', new THREE.BufferAttribute(color, 3));
  g.setAttribute('finish', new THREE.BufferAttribute(finish, 2));
}

/** Todas com índice, para caberem juntas. Peça espelhada vira a ordem, senão as faces ficariam do avesso. */
function index(g: THREE.BufferGeometry, mirrored: boolean): THREE.BufferGeometry {
  if (g.index && !mirrored) return g;
  const from = g.index?.array ?? Array.from({ length: g.getAttribute('position').count }, (_, i) => i);
  const to = Array.from(from);
  if (mirrored) for (let i = 0; i + 2 < to.length; i += 3) [to[i + 1], to[i + 2]] = [to[i + 2], to[i + 1]];
  g.setIndex(to);
  return g;
}

/** Ramo que só serve para clicar sai da lista de desenho. O clique não olha `visible`. */
function hideUndrawn(o: THREE.Object3D, isApart: (o: THREE.Object3D) => boolean): boolean {
  if (isApart(o)) return true;
  let drawn = o.layers.mask !== 1 << PICK_LAYER && !(o instanceof THREE.Group) && o.type !== 'Object3D';
  if (drawn && o instanceof THREE.Mesh && !Array.isArray(o.material)) drawn = (o.material as THREE.Material).visible;
  for (const c of o.children) if (hideUndrawn(c, isApart)) drawn = true;
  if (!drawn) o.visible = false;
  return drawn;
}

/**
 * mergeStatic para peça de catálogo, que tem dezenas de pinos: enquanto ela não sai do lugar, só o que
 * gira nela refaz a conta de posição. Não serve para quem recebe filhos depois de montado.
 */
export function mergePart(root: THREE.Object3D): void {
  const apart = mergeStatic(root);
  const last = new THREE.Matrix4();
  let known = false;
  const full = THREE.Object3D.prototype.updateMatrixWorld;
  root.updateMatrixWorld = function (force?: boolean) {
    // updateMatrix sempre pede a conta de novo; aqui vale só se a posição mudou de fato
    const asked = this.matrixWorldNeedsUpdate;
    if (this.matrixAutoUpdate) this.updateMatrix();
    const still = known && !force && !asked && last.equals(this.matrix);
    if (!still) {
      full.call(this, true);
      last.copy(this.matrix);
      known = true;
      return;
    }
    this.matrixWorldNeedsUpdate = false;
    for (const o of apart) o.updateMatrixWorld();
  };
}

/**
 * Junta as malhas paradas em poucas: uma para tudo que é liso, e uma para cada material com textura ou
 * luz própria. A imagem é idêntica, com os mesmos triângulos, cores e acabamentos; muda só quantas vezes o processador precisa chamar a placa de vídeo.
 * Devolve o que ficou à parte. Material que muda depois de montado leva `userData.live`. O que se move ou some sozinho (`dynamicRole`, `spinRole` ou `moves`) vira um grupo à parte.
 */
export function mergeStatic(root: THREE.Object3D, moves: readonly THREE.Object3D[] = []): readonly THREE.Object3D[] {
  root.updateMatrixWorld(true);
  const toRoot = root.matrixWorld.clone().invert();
  const groups = new Map<string, THREE.Mesh<THREE.BufferGeometry, THREE.Material>[]>();
  const skip = new Set(moves);
  const apart: THREE.Object3D[] = [];
  const isApart = (o: THREE.Object3D) => skip.has(o) || MOVES.some((k) => o.userData[k] !== undefined);
  // Quem acende ou muda de cor pode dividir o material com uma parte parada: as duas têm de mudar juntas
  const live = new Set<THREE.Material>();
  const collect = (o: THREE.Object3D, inside: boolean) => {
    const within = inside || isApart(o);
    if (within && o instanceof THREE.Mesh) for (const m of [o.material].flat() as THREE.Material[]) live.add(m);
    for (const c of o.children) collect(c, within);
  };
  root.children.forEach((c) => collect(c, false));
  const paints = (m: THREE.Material): m is THREE.MeshStandardMaterial => isPaint(m) && !live.has(m) && !m.userData.live;
  const walk = (o: THREE.Object3D) => {
    if (isApart(o)) {
      apart.push(o);
      return;
    }
    if (!o.visible) return;
    if (isPlain(o) && o.layers.mask === 1) {
      const look = paints(o.material) && o.geometry.hasAttribute('normal') ? `liso ${paintKey(o.material)}` : `${o.material.uuid} ${signature(o.geometry)}`;
      const key = [look, o.castShadow, o.receiveShadow].join('|');
      const list = groups.get(key);
      if (list) list.push(o);
      else groups.set(key, [o]);
    }
    o.children.forEach(walk);
  };
  root.children.forEach(walk);

  for (const [key, meshes] of groups) {
    if (meshes.length < 2) continue;
    const painted = key.startsWith('liso ');
    const parts = meshes.map((m) => {
      const local = new THREE.Matrix4().multiplyMatrices(toRoot, m.matrixWorld);
      const g = index(m.geometry.clone().applyMatrix4(local), local.determinant() < 0);
      if (painted) paint(g, m.material as THREE.MeshStandardMaterial);
      return g;
    });
    const geometry = mergeGeometries(parts);
    parts.forEach((g) => g.dispose());
    if (!geometry) continue;
    const [first] = meshes;
    const merged = new THREE.Mesh(geometry, painted ? paintMaterial(first.material as THREE.MeshStandardMaterial) : first.material);
    merged.castShadow = first.castShadow;
    merged.receiveShadow = first.receiveShadow;
    merged.raycast = noRaycast;
    merged.userData = { merged: true };
    for (const m of meshes) m.layers.set(PICK_LAYER);
    root.add(merged);
  }
  for (const o of apart) mergeStatic(o, moves);
  for (const child of root.children) hideUndrawn(child, isApart);
  return apart;
}
