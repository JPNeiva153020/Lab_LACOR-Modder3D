import * as THREE from 'three';
import { loadEnvironment, readyEnvironment } from './studioEnvironment.js';

/**
 * Estúdio com painéis difusos sobre fundo escuro. O contraste entre painel e fundo é o que
 * desenha brilho nas quinas; uma sala clara por igual deixa as peças com cara de plástico chapado.
 */
function buildStudioScene(): THREE.Scene {
  const scene = new THREE.Scene();
  const room = new THREE.Mesh(
    new THREE.SphereGeometry(20, 24, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: `varying vec3 vDir; void main(){
        vec3 floorC = vec3(0.10,0.11,0.13); vec3 wallC = vec3(0.30,0.33,0.38); vec3 topC = vec3(0.72,0.76,0.84);
        float y = normalize(vDir).y;
        vec3 c = y < 0.0 ? mix(wallC, floorC, min(1.0,-y*2.5)) : mix(wallC, topC, smoothstep(0.0,1.0,y));
        gl_FragColor = vec4(c,1.0); }`,
    }),
  );
  scene.add(room);

  const panel = (w: number, h: number, power: number, tint: string, pos: [number, number, number]) => {
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(tint).multiplyScalar(power),
        side: THREE.DoubleSide,
      }),
    );
    mesh.position.set(...pos);
    mesh.lookAt(0, 0, 0);
    scene.add(mesh);
  };
  panel(11, 7, 7, '#fff6ea', [3, 13, 5]);
  panel(4, 11, 5, '#ffffff', [13, 5, 4]);
  panel(4, 11, 3.5, '#cfe0ff', [-13, 5, -3]);
  panel(14, 2.5, 4, '#ffffff', [0, 6, -13]);
  return scene;
}

export interface StudioLightOptions {
  /** Metade do lado da área que recebe sombra. */
  extent: number;
  exposure?: number;
}

/** Calcula a luz na hora: só quando o arquivo pronto não veio. */
function renderEnvironment(renderer: THREE.WebGLRenderer): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const studio = buildStudioScene();
  const { texture } = pmrem.fromScene(studio, 0.03);
  pmrem.dispose();
  studio.traverse((o) => {
    if (o instanceof THREE.Mesh) {
      o.geometry.dispose();
      (o.material as THREE.Material).dispose();
    }
  });
  return texture;
}

const lit = new WeakMap<THREE.WebGLRenderer, Promise<void>>();
/** Resolve quando a luz do estúdio está no lugar; antes disso não vale a pena desenhar. */
export const studioReady = (renderer: THREE.WebGLRenderer): Promise<void> => lit.get(renderer) ?? Promise.resolve();

/** Iluminação comum aos estúdios. Devolve a luz principal, que projeta as sombras. */
export function applyStudioLight(
  scene: THREE.Scene,
  renderer: THREE.WebGLRenderer,
  { extent, exposure = 1 }: StudioLightOptions,
): THREE.DirectionalLight {
  // A conferência de erro obriga a esperar cada material ficar pronto, um por um
  renderer.debug.checkShaderErrors = import.meta.env?.DEV ?? false;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = exposure;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  scene.environment = readyEnvironment();
  scene.environmentIntensity = 0.85;
  if (!scene.environment) {
    lit.set(
      renderer,
      loadEnvironment().then(() => {
        if (renderer.getContext().isContextLost()) return;
        scene.environment = readyEnvironment() ?? renderEnvironment(renderer);
      }),
    );
  }

  const key = new THREE.DirectionalLight('#fff4e6', 2.1);
  key.position.set(0.42, 0.85, 0.5).multiplyScalar(extent * 1.5);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = extent * 0.0006;
  key.shadow.radius = 4;
  const cam = key.shadow.camera;
  cam.left = -extent;
  cam.right = extent;
  cam.top = extent;
  cam.bottom = -extent;
  cam.near = extent * 0.05;
  cam.far = extent * 3.4;
  scene.add(key);

  const rim = new THREE.DirectionalLight('#a9c8ff', 0.9);
  rim.position.set(-0.7, 0.55, -0.65).multiplyScalar(extent);
  scene.add(rim);
  return key;
}
