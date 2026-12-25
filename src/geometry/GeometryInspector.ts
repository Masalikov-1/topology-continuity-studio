import * as THREE from 'three';

export interface GeometryStats {
  vertices: number;
  triangles: number;
  faces: number;
}

export function inspectGeometry(
  geometry: THREE.BufferGeometry
): GeometryStats {
  const vertices = geometry.getAttribute('position').count;

  const triangles = geometry.index
    ? geometry.index.count / 3
    : vertices / 3;

  return {
    vertices,
    triangles,
    faces: triangles
  };
}
