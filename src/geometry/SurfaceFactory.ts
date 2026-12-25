import * as THREE from 'three';

export type SurfaceType = 'sphere' | 'torus' | 'mobius' | 'klein';

export type SurfaceParameters = Record<string, number>;

export interface SurfaceResult {
  geometry: THREE.BufferGeometry;
  equation: string;
  description: string;
}

export interface ParameterDefinition {
  key: string;
  label: string;
  min: number;
  max: number;
  step: number;
  default: number;
}

const parameterDefinitions: Record<SurfaceType, ParameterDefinition[]> = {
  sphere: [
    { key: 'radius', label: 'Radius', min: 0.5, max: 3, step: 0.1, default: 1.5 },
    { key: 'widthSegments', label: 'Width Segments', min: 8, max: 160, step: 1, default: 96 },
    { key: 'heightSegments', label: 'Height Segments', min: 8, max: 120, step: 1, default: 64 }
  ],
  torus: [
    { key: 'majorRadius', label: 'Major Radius', min: 0.5, max: 2.5, step: 0.05, default: 1.1 },
    { key: 'tubeRadius', label: 'Tube Radius', min: 0.1, max: 1, step: 0.05, default: 0.48 },
    { key: 'radialSegments', label: 'Radial Segments', min: 6, max: 96, step: 1, default: 48 },
    { key: 'tubularSegments', label: 'Tubular Segments', min: 12, max: 192, step: 1, default: 128 }
  ],
  mobius: [
    { key: 'radius', label: 'Major Radius', min: 0.7, max: 2.5, step: 0.05, default: 1.45 },
    { key: 'halfWidth', label: 'Half Width', min: 0.1, max: 0.8, step: 0.02, default: 0.38 },
    { key: 'segmentsU', label: 'U Segments', min: 32, max: 256, step: 8, default: 192 },
    { key: 'segmentsV', label: 'V Segments', min: 8, max: 64, step: 2, default: 40 }
  ],
  klein: [
    { key: 'segmentsU', label: 'U Resolution', min: 32, max: 192, step: 8, default: 192 },
    { key: 'segmentsV', label: 'V Resolution', min: 32, max: 160, step: 8, default: 128 },
    { key: 'scale', label: 'Scale', min: 0.5, max: 1.8, step: 0.05, default: 1 }
  ]
};

export function getParameterDefinitions(type: SurfaceType): ParameterDefinition[] {
  return parameterDefinitions[type];
}

export function getDefaultParameters(type: SurfaceType): SurfaceParameters {
  return Object.fromEntries(
    parameterDefinitions[type].map(parameter => [
      parameter.key,
      parameter.default
    ])
  );
}

function getParameters(
  type: SurfaceType,
  supplied: SurfaceParameters
): SurfaceParameters {
  const defaults = getDefaultParameters(type);
  const result = { ...defaults };

  for (const definition of parameterDefinitions[type]) {
    const value = supplied[definition.key];

    if (typeof value === 'number' && Number.isFinite(value)) {
      result[definition.key] = THREE.MathUtils.clamp(
        value,
        definition.min,
        definition.max
      );
    }
  }

  return result;
}

function createMobiusGeometry(p: SurfaceParameters): THREE.BufferGeometry {
  const segmentsU = Math.round(p.segmentsU);
  const segmentsV = Math.round(p.segmentsV);
  const radius = p.radius;
  const halfWidth = p.halfWidth;

  const positions: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i < segmentsU; i++) {
    const u = (i / segmentsU) * Math.PI * 2;

    for (let j = 0; j <= segmentsV; j++) {
      const v = ((j / segmentsV) * 2 - 1) * halfWidth;
      const r = radius + v * Math.cos(u / 2);

      positions.push(
        r * Math.cos(u),
        r * Math.sin(u),
        v * Math.sin(u / 2)
      );
    }
  }

  const vertex = (i: number, j: number): number => {
    const wrappedI = i % segmentsU;

    if (i >= segmentsU) {
      return wrappedI * (segmentsV + 1) + (segmentsV - j);
    }

    return wrappedI * (segmentsV + 1) + j;
  };

  for (let i = 0; i < segmentsU; i++) {
    for (let j = 0; j < segmentsV; j++) {
      const a = vertex(i, j);
      const b = vertex(i + 1, j);
      const c = vertex(i + 1, j + 1);
      const d = vertex(i, j + 1);

      indices.push(a, b, d, b, c, d);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();

  return geometry;
}

function createKleinGeometry(p: SurfaceParameters): THREE.BufferGeometry {
  const segmentsU = Math.round(p.segmentsU);
  const segmentsV = Math.round(p.segmentsV);
  const scale = p.scale;

  const positions: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i < segmentsU; i++) {
    const u = (i / segmentsU) * Math.PI;

    const c = Math.cos(u);
    const s = Math.sin(u);

    const c2 = c * c;
    const c3 = c2 * c;
    const c4 = c2 * c2;
    const c5 = c4 * c;
    const c6 = c4 * c2;
    const c7 = c6 * c;

    for (let j = 0; j < segmentsV; j++) {
      const v = (j / segmentsV) * Math.PI * 2;

      const cv = Math.cos(v);
      const sv = Math.sin(v);

      const commonX =
        3 * cv - 30 * s + 90 * c4 * s
        - 60 * c6 * s + 5 * c * cv * s;

      const commonY =
        3 * cv - 3 * c2 * cv - 48 * c4 * cv
        + 48 * c6 * cv - 60 * s + 5 * c * cv * s
        - 5 * c3 * cv * s - 80 * c5 * cv * s
        + 80 * c7 * cv * s;

      const x = -(2 / 15) * c * commonX;
      const y = -(1 / 15) * s * commonY;
      const z = (2 / 15) * (3 + 5 * c * s) * sv;

      positions.push(x * scale, z * scale, y * scale);
    }
  }

  const vertex = (i: number, j: number): number => {
    const wrappedJ = ((j % segmentsV) + segmentsV) % segmentsV;

    if (i >= segmentsU) {
      const reversedJ =
        ((segmentsV / 2 - wrappedJ) % segmentsV + segmentsV) % segmentsV;

      return reversedJ;
    }

    return i * segmentsV + wrappedJ;
  };

  for (let i = 0; i < segmentsU; i++) {
    for (let j = 0; j < segmentsV; j++) {
      const a = vertex(i, j);
      const b = vertex(i + 1, j);
      const c = vertex(i + 1, j + 1);
      const d = vertex(i, j + 1);

      indices.push(a, b, d, b, c, d);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();

  return geometry;
}

export function createSurface(
  type: SurfaceType,
  supplied: SurfaceParameters = {}
): SurfaceResult {
  const p = getParameters(type, supplied);

  switch (type) {
    case 'sphere':
      return {
        geometry: new THREE.SphereGeometry(
          p.radius,
          Math.round(p.widthSegments),
          Math.round(p.heightSegments)
        ),
        equation: 'x² + y² + z² = r²',
        description: 'A compact, connected, orientable surface with genus zero.'
      };

    case 'torus':
      return {
        geometry: new THREE.TorusGeometry(
          p.majorRadius,
          p.tubeRadius,
          Math.round(p.radialSegments),
          Math.round(p.tubularSegments)
        ),
        equation: '((R - √(x²+y²))² + z²) = r²',
        description: 'A connected orientable surface with genus one.'
      };

    case 'mobius':
      return {
        geometry: createMobiusGeometry(p),
        equation: 'M(u,v) = ((R + v cos(u/2))cos u, (R + v cos(u/2))sin u, v sin(u/2))',
        description: 'A non-orientable surface with one continuous boundary component and one side.'
      };

    case 'klein':
      return {
        geometry: createKleinGeometry(p),
        equation: 'Parametric 3D immersion · schematic representation',
        description: 'A closed non-orientable surface without boundary. Its 3D immersion necessarily self-intersects.'
      };
  }
}
