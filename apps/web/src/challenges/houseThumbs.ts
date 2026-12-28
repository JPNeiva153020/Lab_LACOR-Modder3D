import * as THREE from 'three';
import { disposeObjectTree } from '../scene/disposeUtils.js';
import { whenCalm } from '../scene/frameLoop.js';
import { applyStudioLight, studioReady } from '../scene/studioLight.js';
import type { House } from './houseScene.js';
import type { Device, SceneId } from './places.js';
import { BUILD_SCENE } from './sceneBuild.js';
import { ALL_CHALLENGES, sceneOf } from './scenes.js';
import type { Challenge } from './types.js';

/** Onde olhar em cada foto: o aparelho que o projeto liga, e nunca o lugar do sensor. */
const LOOK: Partial<Record<Device, [number, number, number]>> = {
  sirene: [0, 1.5, -1.2],
  varanda: [-2.9, 1.5, 1],
  luzPorta: [0.4, 1.4, -1.2],
  irrigador: [4.6, 0.9, 0.8],
  lampada: [0, 1.4, -0.4],
  ventilador: [1.8, 1.3, -0.8],
  toldo: [4.7, 1.2, -0.4],
  persiana: [-0.4, 1.4, -1.2],
  exaustor: [-1.7, 1.3, -0.8],
  bomba: [-5.2, 2.3, -0.5],
  aquecedor: [0.7, 1.0, 0],
  portao: [-5.2, 1.3, 0.8],
  fechadura: [0.5, 1.3, -1.1],
  luzAviso: [0.2, 1.5, -1.2],
  luzCama: [1.7, 0.9, -1],
  tremor: [2.4, 0.8, -0.8],
  cafeteira: [-1.7, 1.2, -1],
  comedouro: [5.2, 0.7, 2],
  bebedouro: [5.4, 0.7, 2],
  calha: [3.5, 1.1, -1],
  vagaVermelha: [-5.4, 1.3, 0],
  vagaVerde: [-5.6, 1.1, 0.6],
  lixeira: [1.7, 0.8, 1.2],
  registro: [-1.8, 0.9, -0.6],
  tomada: [-0.5, 0.9, -0.8],
};

/** Projetos com o mesmo aparelho ganham ângulos diferentes. */
const ANGLE: Record<string, [number, number, number]> = {
  'casa-chuva-varal': [3.4, 1.5, -0.6],
  'casa-quadro-quente': [-2, 1.5, -0.2],
  'casa-caixa-cheia': [-5.4, 2.4, -0.4],
  'casa-choro-bebe': [1.3, 1, 0.2],
  'casa-geladeira': [-2.2, 1.3, -0.7],
  'casa-lavadora': [-2.2, 0.9, 0.9],
  'casa-luz-quintal': [-4.1, 1.4, 1.2],
  'casa-fogao-esquecido': [-1.8, 1.4, -0.8],
  'casa-correio': [-0.8, 1.1, 0.6],
  'casa-correio-cheio': [-0.5, 1, 1.4],
  'casa-pote-vazio': [5.3, 0.6, 2],
  'casa-latido': [5.9, 0.7, 2],
  'casa-remedios': [2.4, 1.2, -1],
  'casa-fogo-aceso': [-1.6, 1.3, -1],
  'casa-fumaca': [-1.9, 1.6, -0.8],
  'casa-geladeira-quente': [-2.3, 1.2, -0.6],
  'casa-geladeira-paciente': [-2.4, 1.1, -0.4],
  'casa-ar-parado': [2, 1.4, -0.6],
  'casa-escapamento': [-5, 1.2, 0],
  'casa-vaga': [-5.7, 1.1, 1.2],
  'casa-piscina': [5.9, 0.9, 0.2],
  'casa-piscina-pausa': [5.4, 1, 0.4],
  'casa-terra-encharcada': [4.5, 0.8, 0.8],
  'casa-luz-bebe': [1.6, 0.9, 0.1],
  'casa-religador': [-2.3, 1.5, 0],
  'casa-goteira': [-2, 0.8, -0.5],
  'casa-vaso': [0.2, 1, -1],
  'casa-tv-esquecida': [-0.3, 1, -0.9],
  'casa-bicicleta': [-4.7, 1, 0.4],
  'casa-bicicleta-esbarrao': [-4.6, 1.1, 0.8],
  'casa-lixeira-cheia': [1.6, 0.9, 1],
  'casa-painel': [1.4, 2.4, -0.8],
  'casa-bomba-sol': [-4, 2.4, -0.6],
  'casa-som-alto': [0, 1.2, -0.6],
  'casa-quarto-frio': [1.7, 1.2, -0.5],
  'casa-sol-forte': [3.8, 1.4, -0.6],
  'casa-casinha-quente': [6, 0.8, 1.6],
  'casa-luz-garagem': [-4.4, 1.3, 1],
  'casa-poste': [-4.2, 1.4, 1.1],
  'casa-tonel-cheio': [3.4, 1.1, -0.8],
  'casa-ventania': [4.4, 1.3, -0.4],
  'casa-estender': [4, 1.3, -0.5],
  'casa-chamar-ajuda': [1.6, 1.2, -0.6],
  'casa-rega-tonel': [4, 1, 0.3],
  'casa-hora-remedio': [2, 1.4, -1],
  'casa-disjuntor': [-2.2, 1.5, 0.1],
  'casa-toldo-vento': [4.5, 1.3, -0.3],
  'casa-vazamento-escondido': [-4.6, 2.3, -0.4],
  'fazenda-cocho': [-4.6, 1.1, 0.6],
  'fazenda-raposa': [1.2, 0.9, -0.6],
  'fazenda-estufa': [4.7, 1.1, -0.9],
  'fazenda-espantalho': [3.7, 0.9, 1],
  'fazenda-silo': [-1.6, 1.5, -1.2],
  'fazenda-galinhas': [0.9, 0.9, -0.5],
  'hospital-soro': [-2.9, 1.3, -0.8],
  'hospital-gel': [-0.4, 1.3, -1],
  'hospital-vacinas': [0.5, 1.4, -1.2],
  'hospital-chamado': [-2.4, 1.3, -0.6],
  'hospital-ambulancia': [-5.4, 1.1, 1],
  'hospital-isolamento': [2.6, 1.3, -0.5],
  'cidade-alagamento': [-4.5, 0.9, 1],
  'cidade-trem': [4.6, 0.9, 0.4],
  'cidade-cancela': [4.2, 0.9, 0.8],
  'cidade-fonte': [-5.6, 1, -1],
  'cidade-semaforo': [-1.5, 1.2, 1.4],
  'cidade-radar': [1.2, 1.2, 0.2],
  'fabrica-prensa': [-4.4, 1.3, -0.8],
  'fabrica-etiqueta': [-1.6, 1.1, 0.2],
  'fabrica-lote': [-0.3, 1.4, 0.1],
  'fabrica-partida': [0.2, 1, 0.8],
  'fabrica-separador': [2.7, 1.1, 0.7],
  'fabrica-motor': [5, 1.1, -1.2],
};

/** A situação mais movimentada do projeto: a que liga mais coisas. */
function highlight(c: Challenge) {
  const force = (want: (typeof c.phases)[number]['want']) => Object.values(want).reduce((n, w) => n + (w === 'on' ? 1 : Array.isArray(w) ? w[1] / 180 : 0), 0);
  const phase = c.phases.reduce((best, p) => (force(p.want) > force(best.want) ? p : best));
  const devices: Partial<Record<Device, number>> = {};
  for (const { part, device } of c.outputs) {
    const want = phase.want[part];
    devices[device] = want === 'on' ? 1 : Array.isArray(want) ? (want[0] + want[1]) / 2 : 0;
  }
  return { house: phase.house, devices };
}

async function shoot(done: (id: string, url: string) => void): Promise<void> {
  await whenCalm();
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  const scene = new THREE.Scene();
  try {
    const sun = applyStudioLight(scene, renderer, { extent: 8.4, exposure: 0.95 });
    const built = new Map<SceneId, House>();
    /** Cada cenário é montado quando a primeira foto dele é pedida. */
    const show = (id: SceneId): House => {
      let house = built.get(id);
      if (!house) {
        built.set(id, (house = BUILD_SCENE[id]()));
        scene.add(house.root);
      }
      for (const [key, h] of built) h.root.visible = key === id;
      scene.background = house.sky.color;
      return house;
    };
    renderer.setSize(640, 320, false);
    const camera = new THREE.PerspectiveCamera(30, 2, 0.1, 60);
    await studioReady(renderer);
    const left = new Map(ALL_CHALLENGES.map((c) => [c.id, c]));
    while (left.size) {
      await whenCalm();
      // Quem já está na tela passa na frente
      const asked = [...waiting.keys()].find((id) => left.has(id));
      const c = left.get(asked ?? left.keys().next().value!)!;
      left.delete(c.id);
      const house = show(sceneOf(c));
      const { house: state, devices } = highlight(c);
      house.update(state, devices, 1, 1400);
      sun.intensity = house.sky.sun;
      scene.environmentIntensity = house.sky.ambient;
      const target = new THREE.Vector3(...(ANGLE[c.id] ?? c.outputs.map((o) => LOOK[o.device]).find(Boolean) ?? [0, 1.3, 0]));
      camera.position.copy(target).add(new THREE.Vector3(1.4, 1.5, 6.4));
      camera.lookAt(target);
      renderer.render(scene, camera);
      const image = await new Promise<Blob | null>((resolve) => renderer.domElement.toBlob(resolve, 'image/webp', 0.88));
      if (image) done(c.id, URL.createObjectURL(image));
    }
  } finally {
    disposeObjectTree(scene);
    renderer.dispose();
    renderer.forceContextLoss();
  }
}

const ready = new Map<string, string>();
const waiting = new Map<string, Array<(url: string) => void>>();
let started = false;

/** Foto do cenário com o projeto funcionando. Todas saem de uma cena por cenário, uma por quadro, a começar pelas pedidas. */
export function houseThumb(id: string): Promise<string> {
  const url = ready.get(id);
  if (url) return Promise.resolve(url);
  return new Promise((resolve) => {
    waiting.set(id, [...(waiting.get(id) ?? []), resolve]);
    if (started) return;
    started = true;
    void shoot((made, src) => {
      ready.set(made, src);
      waiting.get(made)?.forEach((tell) => tell(src));
      waiting.delete(made);
    }).catch(() => undefined);
  });
}
