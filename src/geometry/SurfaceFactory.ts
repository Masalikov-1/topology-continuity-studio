import * as THREE from 'three';

export type SurfaceType =
  | 'sphere'
  | 'torus'
  | 'mobius'
  | 'klein';

export interface SurfaceResult {
  geometry: THREE.BufferGeometry;
  equation: string;
  description: string;
}

/**
 * Creates a Möbius strip with a twisted periodic seam.
 * The two transverse edges remain open, forming one boundary.
 */
function createMobiusGeometry(): THREE.BufferGeometry {
  const segmentsU = 192;
  const segmentsV = 40;

  const positions: number[] = [];
  const indices: number[] = [];

  const radius = 1.45;
  const halfWidth = 0.38;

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

      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  const geometry = new THREE.BufferGeometry();

  geometry.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(positions, 3)
  );

  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();

  return geometry;
}

/**
 * Creates a classical immersed Klein bottle.
 * The twisted U seam is explicitly connected.
 * The immersion necessarily self-intersects in 3D.
 */

function createKleinGeometry(): THREE.BufferGeometry {
  const segmentsU = 192;
  const segmentsV = 128;

  const positions: number[] = [];
  const indices: number[] = [];

  const scale = 1.0;

  // Traditional bottle-shaped Klein immersion.
  // Domain: 0 <= u < PI, 0 <= v < 2PI.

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
        3 * cv
        - 30 * s
        + 90 * c4 * s
        - 60 * c6 * s
        + 5 * c * cv * s;

      const commonY =
        3 * cv
        - 3 * c2 * cv
        - 48 * c4 * cv
        + 48 * c6 * cv
        - 60 * s
        + 5 * c * cv * s
        - 5 * c3 * cv * s
        - 80 * c5 * cv * s
        + 80 * c7 * cv * s;

      const x = -(2 / 15) * c * commonX;

      const y = -(1 / 15) * s * commonY;

      const z = (2 / 15) * (3 + 5 * c * s) * sv;

      positions.push(
        x * scale,
        z * scale,
        y * scale
      );
    }
  }

  // Identify the two U boundaries with a reversed V coordinate.
  const vertex = (i: number, j: number): number => {
    const wrappedJ = ((j % segmentsV) + segmentsV) % segmentsV;

    if (i >= segmentsU) {
      const reversedJ =
        ((segmentsV / 2 - wrappedJ) % segmentsV + segmentsV)
        % segmentsV;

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

      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  const geometry = new THREE.BufferGeometry();

  geometry.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(positions, 3)
  );

  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();

  return geometry;
}

function createSphere(): SurfaceResult {
  return {
    geometry: new THREE.SphereGeometry(1.5, 96, 64),
    equation: 'x² + y² + z² = r²',
    description:
      'A compact, connected, orientable surface with genus zero.'
  };
}

function createTorus(): SurfaceResult {
  return {
    geometry: new THREE.TorusGeometry(1.1, 0.48, 48, 128),
    equation: '((R - √(x²+y²))² + z²) = r²',
    description:
      'A connected orientable surface with genus one.'
  };
}

function createMobius(): SurfaceResult {
  return {
    geometry: createMobiusGeometry(),
    equation:
      'M(u,v) = ((R + v cos(u/2))cos u, (R + v cos(u/2))sin u, v sin(u/2))',
    description:
      'A non-orientable surface with one continuous boundary component and one side.'
  };
}

function createKlein(): SurfaceResult {
  return {
    geometry: createKleinGeometry(),
    equation:
      'K(u,v): (2 + cos(u/2)sin(v) - sin(u/2)sin(2v))',
    description:
      'A closed non-orientable surface without boundary. Its 3D immersion necessarily self-intersects.'
  };
}

export function createSurface(type: SurfaceType): SurfaceResult {
  switch (type) {
    case 'sphere':
      return createSphere();

    case 'torus':
      return createTorus();

    case 'mobius':
      return createMobius();

    case 'klein':
      return createKlein();
  }
}
