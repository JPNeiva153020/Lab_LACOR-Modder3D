import type { Tier } from '../awards.js';
import { Scene3D, THREE, type Stage } from './Scene3D.js';
import { calm } from './parts.js';

export const METAL: Record<Tier, string> = { bronze: '#c47a3d', prata: '#b9c3cf', ouro: '#e6b32e' };
interface State {
  tier: Tier;
  /** O número gravado na frente. */
  text: string;
  won: boolean;
  /** Muda a cada medalha escolhida: faz girar. */
  id: string;
}

function face(text: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const c = canvas.getContext('2d')!;
  c.fillStyle = '#ffffff';
  c.fillRect(0, 0, 256, 256);
  c.fillStyle = '#4a3a24';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.font = `700 ${text.length > 3 ? 76 : 104}px 'Inter Variable', 'Segoe UI', sans-serif`;
  c.fillText(text, 128, 136);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

function build({ scene, draw, animate }: Stage) {
  const group = new THREE.Group();
  const metal = new THREE.MeshStandardMaterial({ roughness: 0.28, metalness: 0.35 });
  const front = new THREE.MeshStandardMaterial({ roughness: 0.4, metalness: 0.2 });
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 0.18, 64), metal);
  disc.rotation.x = Math.PI / 2;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.13, 16, 64), metal);
  const plate = new THREE.Mesh(new THREE.CircleGeometry(1.05, 48), front);
  plate.position.z = 0.095;
  const back = plate.clone();
  back.position.z = -0.095;
  back.rotation.y = Math.PI;
  const hook = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.06, 12, 24), metal);
  hook.position.y = 1.48;
  const cloth = new THREE.MeshStandardMaterial({ color: '#2563eb', roughness: 0.85, side: THREE.DoubleSide });
  const strap = (x: number) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.36, 1.5, 0.04), cloth);
    m.position.set(x * 0.34, 2.22, x * 0.03);
    m.rotation.z = -x * 0.42;
    return m;
  };
  group.add(disc, ring, plate, back, hook, strap(1), strap(-1));
  group.position.y = -0.55;
  scene.add(group);
  let id = '';
  let speed = 0;
  let spinning = false;
  return (s: State) => {
    metal.color.set(s.won ? METAL[s.tier] : '#6b7686');
    front.color.copy(metal.color).lerp(new THREE.Color('#ffffff'), 0.25);
    cloth.color.set(s.won ? '#2563eb' : '#566376');
    front.map?.dispose();
    front.map = face(s.text);
    front.needsUpdate = true;
    if (id !== s.id && !calm()) {
      speed = 9;
      if (!spinning) {
        spinning = true;
        animate((dt) => {
          speed *= 1 - dt * 1.5;
          group.rotation.y += speed * dt;
          // Para de frente
          if (speed < 1.2 && Math.cos(group.rotation.y) > 0.97) {
            group.rotation.y = -0.25;
            spinning = false;
          }
          return spinning;
        });
      }
    }
    id = s.id;
    draw();
  };
}

export default function Medal3D(state: State) {
  return <Scene3D build={build} state={state} label={`Medalha de ${state.tier} em 3D`} eye={[1.4, 0.8, 6.6]} look={[0, 0.25, 0]} className="h-[260px]" />;
}
