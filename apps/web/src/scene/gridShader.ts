import * as THREE from 'three';

export function createPrecisionGridMesh(): THREE.Mesh {
  const geometry = new THREE.PlaneGeometry(1600, 1600, 1, 1);
  geometry.rotateX(-Math.PI / 2);

  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uFadeDist: { value: 380.0 },
      uMinorColor: { value: new THREE.Color('#222834') },
      uMajorColor: { value: new THREE.Color('#303848') },
      uAxisXColor: { value: new THREE.Color('#7f3038') },
      uAxisZColor: { value: new THREE.Color('#2d5480') },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vWorldPos;
      uniform float uFadeDist;
      uniform vec3 uMinorColor;
      uniform vec3 uMajorColor;
      uniform vec3 uAxisXColor;
      uniform vec3 uAxisZColor;

      float gridLine(vec2 coord, float stepSize, float thickness) {
        vec2 g = abs(fract(coord / stepSize - 0.5) - 0.5) / fwidth(coord / stepSize);
        float line = min(g.x, g.y);
        return 1.0 - min(line / thickness, 1.0);
      }

      void main() {
        vec2 p = vWorldPos.xz;
        float dist = length(p);
        float fade = clamp(1.0 - dist / uFadeDist, 0.0, 1.0);
        fade = fade * fade;

        float g2 = gridLine(p, 2.54, 1.0) * 0.28;
        float g10 = gridLine(p, 10.0, 1.2) * 0.65;

        float axisX = (1.0 - min(abs(p.y) / max(fwidth(p.y) * 1.4, 0.001), 1.0)) * 0.85;
        float axisZ = (1.0 - min(abs(p.x) / max(fwidth(p.x) * 1.4, 0.001), 1.0)) * 0.85;

        vec3 col = mix(uMinorColor, uMajorColor, clamp(g10, 0.0, 1.0));
        float alpha = max(g2, g10);

        if (axisX > 0.05) {
          col = mix(col, uAxisXColor, axisX);
          alpha = max(alpha, axisX);
        }
        if (axisZ > 0.05) {
          col = mix(col, uAxisZColor, axisZ);
          alpha = max(alpha, axisZ);
        }

        if (alpha * fade < 0.01) discard;
        gl_FragColor = vec4(col, alpha * fade);
      }
    `,
  });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.y = -0.05;
  mesh.name = 'precision-grid';
  return mesh;
}

export function updateGridTheme(gridMesh: THREE.Mesh, mode: 'dark' | 'light'): void {
  const mat = gridMesh.material as THREE.ShaderMaterial;
  if (!mat?.uniforms) return;
  if (mode === 'light') {
    mat.uniforms.uMinorColor.value.set('#cfd8e3');
    mat.uniforms.uMajorColor.value.set('#9fb0c5');
    mat.uniforms.uAxisXColor.value.set('#dc2626');
    mat.uniforms.uAxisZColor.value.set('#2563eb');
  } else {
    mat.uniforms.uMinorColor.value.set('#222834');
    mat.uniforms.uMajorColor.value.set('#303848');
    mat.uniforms.uAxisXColor.value.set('#7f3038');
    mat.uniforms.uAxisZColor.value.set('#2d5480');
  }
}
