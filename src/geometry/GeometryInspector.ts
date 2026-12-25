import * as THREE from 'three';
import type { SurfaceType } from './SurfaceFactory';

export interface TopologyProperties {
  eulerCharacteristic: number;
  orientable: boolean;
  boundaryComponents: number;
  genus?: number;
  crosscapNumber?: number;
  classification: string;
}

export interface GeometryStats {
  vertices: number;
  triangles: number;
  edges: number;
  topology: TopologyProperties;
}

const topologyData: Record<SurfaceType, TopologyProperties> = {
  sphere: {
    eulerCharacteristic: 2,
    orientable: true,
    boundaryComponents: 0,
    genus: 0,
    classification: 'Closed orientable surface'
  },

  torus: {
    eulerCharacteristic: 0,
    orientable: true,
    boundaryComponents: 0,
    genus: 1,
    classification: 'Closed orientable surface'
  },

  mobius: {
    eulerCharacteristic: 0,
    orientable: false,
    boundaryComponents: 1,
    crosscapNumber: 1,
    classification: 'Compact non-orientable surface'
  },

  klein: {
    eulerCharacteristic: 0,
    orientable: false,
    boundaryComponents: 0,
    crosscapNumber: 2,
    classification: 'Closed non-orientable surface'
  }
};

export function inspectGeometry(
  geometry: THREE.BufferGeometry,
  type: SurfaceType
): GeometryStats {
  const position = geometry.getAttribute('position');
  const index = geometry.getIndex();

  const vertices = position.count;
  const elementCount = index ? index.count : vertices;

  const edgeSet = new Set<string>();
  let triangles = 0;

  const getVertex = (i: number): number =>
    index ? index.getX(i) : i;

  const addEdge = (a: number, b: number) => {
    const first = Math.min(a, b);
    const second = Math.max(a, b);
    edgeSet.add(`${first}:${second}`);
  };

  for (let i = 0; i + 2 < elementCount; i += 3) {
    const a = getVertex(i);
    const b = getVertex(i + 1);
    const c = getVertex(i + 2);

    triangles++;

    addEdge(a, b);
    addEdge(b, c);
    addEdge(c, a);
  }

  return {
    vertices,
    triangles,
    edges: edgeSet.size,
    topology: topologyData[type]
  };
}
