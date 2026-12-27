import * as THREE from 'three';

const SIZE = 256;
const LEVELS = 6;
const FACES = 6;
/** Meia precisão: 1.0 */
const ONE = 0x3c00;

interface Face {
  width: number;
  height: number;
  mipmaps: { data: Uint16Array; width: number; height: number }[];
}

let faces: Face[] | null = null;
let loading: Promise<void> | null = null;

/** O arquivo guarda, canal por canal, a diferença entre pontos vizinhos: byte alto e depois byte baixo. */
export function decodeEnvironment(bytes: Uint8Array): Face[] {
  const texels = bytes.length / 6;
  const rgba = new Uint16Array(texels * 4).fill(ONE);
  for (let c = 0, at = 0; c < 3; c++) {
    let value = 0;
    for (let i = 0; i < texels; i++, at++) {
      value = (value + (bytes[at] << 8) + bytes[at + texels * 3]) & 0xffff;
      rgba[i * 4 + c] = value;
    }
  }
  const made = Array.from({ length: FACES }, (): Face => ({ width: SIZE, height: SIZE, mipmaps: [] }));
  let from = 0;
  for (let level = 0; level < LEVELS; level++) {
    const side = SIZE >> level;
    for (const face of made) {
      const to = from + side * side * 4;
      face.mipmaps.push({ data: rgba.subarray(from, to), width: side, height: side });
      from = to;
    }
  }
  if (from !== rgba.length) throw new Error('Luz do estúdio com tamanho inesperado');
  return made;
}

/** Uma textura por estúdio, todas sobre os mesmos dados: cada um solta a sua ao fechar. */
function textureOf(data: Face[]): THREE.Texture {
  // O three aceita níveis prontos sem compressão por este mesmo tipo, mas a tipagem não prevê
  const made = new THREE.CompressedCubeTexture(
    data as unknown as ConstructorParameters<typeof THREE.CompressedCubeTexture>[0],
    THREE.RGBAFormat as unknown as THREE.CompressedPixelFormat,
    THREE.HalfFloatType,
  );
  made.colorSpace = THREE.LinearSRGBColorSpace;
  made.magFilter = THREE.LinearFilter;
  made.minFilter = THREE.LinearMipmapLinearFilter;
  (made as THREE.Texture & { isPMREMTexture?: boolean }).isPMREMTexture = true;
  made.needsUpdate = true;
  return made;
}

/**
 * A luz do estúdio já calculada, com os mesmos valores que a placa de vídeo produziria. Calcular ao
 * abrir cada estúdio travava a página por perto de um segundo.
 */
export function loadEnvironment(): Promise<void> {
  loading ??= (async () => {
    try {
      const res = await fetch(`${import.meta.env.BASE_URL}luz-estudio.bin`);
      if (!res.ok || !res.body) return;
      const raw = await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
      faces = decodeEnvironment(new Uint8Array(raw));
    } catch {
      // Sem o arquivo, cada estúdio calcula a sua
    }
  })();
  return loading;
}

/** A luz, se já chegou. */
export const readyEnvironment = (): THREE.Texture | null => faces && textureOf(faces);
