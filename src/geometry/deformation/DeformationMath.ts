import * as THREE from 'three';

import type {
  BendParameters,
  DeformationFalloff,
  DeformationStep,
  RadialParameters,
  StretchParameters,
  TwistParameters
} from './DeformationTypes';

function assertFinite(values: number[], label: string): void {
  if (!values.every(Number.isFinite)) {
    throw new Error(`${label} contains non-finite values.`);
  }
}

function validateCenter(center: THREE.Vector3 | { x: number; y: number; z: number }): void {
  assertFinite([center.x, center.y, center.z], 'Deformation center');
}

function validateFalloff(falloff: DeformationFalloff): void {
  if (falloff !== 'smooth' && falloff !== 'gaussian') {
    throw new Error('Unsupported deformation falloff.');
  }
}

function getFalloff(
  distance: number,
  radius: number,
  falloff: DeformationFalloff
): number {
  validateFalloff(falloff);

  const t = distance / radius;

  if (falloff === 'smooth') {
    if (t >= 1) return 0;

    return 1 - 3 * t * t + 2 * t * t * t;
  }

  return Math.exp(-4.5 * t * t);
}

function getAxisIndices(axis: 'x' | 'y' | 'z'): [number, number, number] {
  switch (axis) {
    case 'x': return [0, 1, 2];
    case 'y': return [1, 2, 0];
    case 'z': return [2, 0, 1];
  }
}

function applyTwist(
  point: THREE.Vector3,
  parameters: TwistParameters
): THREE.Vector3 {
  const { axis, angleDegreesPerUnit, center } = parameters;

  assertFinite(
    [angleDegreesPerUnit, center.x, center.y, center.z],
    'Twist parameters'
  );

  const [longitudinal, a, b] = getAxisIndices(axis);

  const coordinates = [point.x, point.y, point.z];
  const origins = [center.x, center.y, center.z];

  const distance = coordinates[longitudinal] - origins[longitudinal];
  const angle = THREE.MathUtils.degToRad(
    angleDegreesPerUnit * distance
  );

  const cos = Math.cos(angle);
  const sin = Math.sin(angle);

  const relativeA = coordinates[a] - origins[a];
  const relativeB = coordinates[b] - origins[b];

  coordinates[a] = origins[a] + relativeA * cos - relativeB * sin;
  coordinates[b] = origins[b] + relativeA * sin + relativeB * cos;

  return new THREE.Vector3(
    coordinates[0],
    coordinates[1],
    coordinates[2]
  );
}

function applyBend(
  point: THREE.Vector3,
  parameters: BendParameters
): THREE.Vector3 {
  const {
    axis,
    angleDegrees,
    length,
    direction,
    center
  } = parameters;

  assertFinite(
    [angleDegrees, length, center.x, center.y, center.z],
    'Bend parameters'
  );

  if (length <= 0) {
    throw new Error('Bend length must be greater than zero.');
  }

  if (direction !== 1 && direction !== -1) {
    throw new Error('Bend direction must be 1 or -1.');
  }

  if (angleDegrees === 0) {
    return point.clone();
  }

  const angle = THREE.MathUtils.degToRad(
    angleDegrees * direction
  );

  const curvature = angle / length;
  const radius = 1 / curvature;

  const [longitudinal, transverse] = getAxisIndices(axis);

  const coordinates = [point.x, point.y, point.z];
  const origins = [center.x, center.y, center.z];

  const s = coordinates[longitudinal] - origins[longitudinal];
  const t = coordinates[transverse] - origins[transverse];

  const theta = curvature * s;

  const bentLongitudinal = radius * Math.sin(theta);
  const bentTransverse =
    radius - (radius - t) * Math.cos(theta);

  coordinates[longitudinal] = origins[longitudinal] + bentLongitudinal;
  coordinates[transverse] = origins[transverse] + bentTransverse;

  return new THREE.Vector3(
    coordinates[0],
    coordinates[1],
    coordinates[2]
  );
}

function applyStretch(
  point: THREE.Vector3,
  parameters: StretchParameters
): THREE.Vector3 {
  const {
    axis,
    factor,
    radius,
    center,
    falloff
  } = parameters;

  assertFinite(
    [factor, radius, center.x, center.y, center.z],
    'Stretch parameters'
  );

  if (factor <= 0) {
    throw new Error('Stretch factor must be greater than zero.');
  }

  if (radius <= 0) {
    throw new Error('Stretch radius must be greater than zero.');
  }

  validateFalloff(falloff);

  const [longitudinal, a, b] = getAxisIndices(axis);

  const coordinates = [point.x, point.y, point.z];
  const origins = [center.x, center.y, center.z];

  const relativeA = coordinates[a] - origins[a];
  const relativeB = coordinates[b] - origins[b];

  const radialDistance = Math.hypot(relativeA, relativeB);
  const weight = getFalloff(radialDistance, radius, falloff);

  const relativeLongitudinal =
    coordinates[longitudinal] - origins[longitudinal];

  coordinates[longitudinal] =
    origins[longitudinal] +
    relativeLongitudinal * (1 + (factor - 1) * weight);

  return new THREE.Vector3(
    coordinates[0],
    coordinates[1],
    coordinates[2]
  );
}

function applyRadial(
  point: THREE.Vector3,
  parameters: RadialParameters
): THREE.Vector3 {
  const { center, radius, strength, falloff } = parameters;

  assertFinite(
    [center.x, center.y, center.z, radius, strength],
    'Radial parameters'
  );

  if (radius <= 0) {
    throw new Error('Radial radius must be greater than zero.');
  }

  validateFalloff(falloff);

  const direction = point.clone().sub(
    new THREE.Vector3(center.x, center.y, center.z)
  );

  const distance = direction.length();

  if (distance === 0) {
    return point.clone();
  }

  const weight = getFalloff(distance, radius, falloff);

  direction.normalize().multiplyScalar(strength * weight);

  return point.clone().add(direction);
}

export function deformPoint(
  point: THREE.Vector3,
  operation: DeformationStep
): THREE.Vector3 {
  assertFinite([point.x, point.y, point.z], 'Input point');

  let result: THREE.Vector3;

  switch (operation.operation) {
    case 'twist':
      result = applyTwist(point, operation.parameters);
      break;

    case 'bend':
      result = applyBend(point, operation.parameters);
      break;

    case 'stretch':
      result = applyStretch(point, operation.parameters);
      break;

    case 'radial':
      result = applyRadial(point, operation.parameters);
      break;

    default:
      throw new Error('Unsupported deformation operation.');
  }

  assertFinite([result.x, result.y, result.z], 'Deformed point');

  return result;
}

export function applyDeformationToPositions(
  positions: Float32Array,
  operation: DeformationStep
): Float32Array {
  if (positions.length % 3 !== 0) {
    throw new Error('Position array length must be divisible by 3.');
  }

  assertFinite(Array.from(positions), 'Input positions');

  const result = new Float32Array(positions.length);

  for (let i = 0; i < positions.length; i += 3) {
    const point = new THREE.Vector3(
      positions[i],
      positions[i + 1],
      positions[i + 2]
    );

    const deformed = deformPoint(point, operation);

    result[i] = deformed.x;
    result[i + 1] = deformed.y;
    result[i + 2] = deformed.z;
  }

  assertFinite(Array.from(result), 'Deformed positions');

  return result;
}

export function applyDeformationsToPositions(
  baseline: Float32Array,
  operations: readonly DeformationStep[]
): Float32Array {
  let result: ReturnType<typeof applyDeformationToPositions> =
    new Float32Array(baseline);

  for (const operation of operations) {
    if (!operation.enabled) continue;

    result = applyDeformationToPositions(result, operation);
  }

  return result;
}
