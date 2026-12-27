import * as THREE from 'three';

import type {
  TransformCompositionTrace,
  TransformOperation,
  TransformParameters,
  TransformStep
} from './TransformTypes';

const identityVector = { x: 0, y: 0, z: 0 };

function assertFinite(values: number[], label: string): void {
  if (!values.every(Number.isFinite)) {
    throw new Error(`${label} contains non-finite values.`);
  }
}

export function createTransformMatrix(
  operation: TransformOperation,
  parameters: TransformParameters
): THREE.Matrix4 {
  const matrix = new THREE.Matrix4();

  switch (operation) {
    case 'translation': {
      const value = parameters.translation ?? identityVector;
      assertFinite([value.x, value.y, value.z], 'Translation');
      matrix.makeTranslation(value.x, value.y, value.z);
      break;
    }

    case 'rotation': {
      const value = parameters.rotation ?? identityVector;
      assertFinite([value.x, value.y, value.z], 'Rotation');

      const euler = new THREE.Euler(
        THREE.MathUtils.degToRad(value.x),
        THREE.MathUtils.degToRad(value.y),
        THREE.MathUtils.degToRad(value.z),
        'XYZ'
      );

      const rotationMatrix = new THREE.Matrix4()
        .makeRotationFromEuler(euler);

      const pivot = parameters.pivot ?? identityVector;
      assertFinite([pivot.x, pivot.y, pivot.z], 'Rotation pivot');

      const toOrigin = new THREE.Matrix4().makeTranslation(
        -pivot.x,
        -pivot.y,
        -pivot.z
      );

      const fromOrigin = new THREE.Matrix4().makeTranslation(
        pivot.x,
        pivot.y,
        pivot.z
      );

      // M = T(p) * R * T(-p)
      matrix.copy(fromOrigin)
        .multiply(rotationMatrix)
        .multiply(toOrigin);

      break;
    }

    case 'scaling': {
      const value = parameters.scaling ?? { x: 1, y: 1, z: 1 };
      assertFinite([value.x, value.y, value.z], 'Scaling');

      matrix.makeScale(value.x, value.y, value.z);
      break;
    }

    case 'reflection': {
      const value = parameters.reflection ?? { x: 1, y: 1, z: 1 };
      assertFinite([value.x, value.y, value.z], 'Reflection');

      const factors = [value.x, value.y, value.z];

      if (!factors.every(factor => factor === 1 || factor === -1)) {
        throw new Error('Reflection factors must be either 1 or -1.');
      }

      matrix.makeScale(value.x, value.y, value.z);
      break;
    }

    case 'shear': {
      const value = parameters.shear ?? {
        xy: 0,
        xz: 0,
        yx: 0,
        yz: 0,
        zx: 0,
        zy: 0
      };

      assertFinite(
        [value.xy, value.xz, value.yx, value.yz, value.zx, value.zy],
        'Shear'
      );

      matrix.set(
        1, value.xy, value.xz, 0,
        value.yx, 1, value.yz, 0,
        value.zx, value.zy, 1, 0,
        0, 0, 0, 1
      );
      break;
    }

    default:
      throw new Error('Unsupported transformation operation.');
  }

  return matrix;
}

export function composeTransformMatrices(
  matrices: THREE.Matrix4[]
): THREE.Matrix4 {
  const result = new THREE.Matrix4();

  for (const matrix of matrices) {
    assertFinite(matrix.elements, 'Transformation matrix');
    result.multiply(matrix);
  }

  assertFinite(result.elements, 'Composed matrix');

  if (Math.abs(result.determinant()) < 1e-10) {
    throw new Error('Singular transformation matrix is not allowed.');
  }

  return result;
}

export function createTransformCompositionTrace(
  operations: readonly TransformStep[]
): TransformCompositionTrace {
  const activeOperations = operations.filter(operation => operation.enabled);
  const operationMatrices = activeOperations.map(operation =>
    createTransformMatrix(operation.operation, operation.parameters)
  );
  const finalMatrix = composeTransformMatrices(operationMatrices);
  const accumulatedMatrix = new THREE.Matrix4();
  const steps = activeOperations.map((operation, index) => {
    const operationMatrix = operationMatrices[index];
    accumulatedMatrix.multiply(operationMatrix);
    assertFinite(accumulatedMatrix.elements, 'Composed matrix');

    const factors = Array.from(
      { length: index + 1 },
      (_, factorIndex) => `M${factorIndex + 1}`
    );

    return {
      index: index + 1,
      operationId: operation.id,
      operation: operation.operation,
      operationMatrix: operationMatrix.clone(),
      accumulatedMatrix: accumulatedMatrix.clone(),
      compositionOrder:
        `${factors.join(' * ')} (rightmost factor acts first)`
    };
  });

  return {
    steps,
    finalMatrix: finalMatrix.clone()
  };
}

export function applyMatrixToPositions(
  baseline: Float32Array,
  matrix: THREE.Matrix4
): Float32Array {
  if (baseline.length % 3 !== 0) {
    throw new Error('Position array length must be divisible by 3.');
  }

  assertFinite(Array.from(baseline), 'Baseline positions');
  assertFinite(matrix.elements, 'Transformation matrix');

  const result = new Float32Array(baseline.length);
  const point = new THREE.Vector3();

  for (let i = 0; i < baseline.length; i += 3) {
    point.set(
      baseline[i],
      baseline[i + 1],
      baseline[i + 2]
    );

    point.applyMatrix4(matrix);

    if (![point.x, point.y, point.z].every(Number.isFinite)) {
      throw new Error('Transformation produced non-finite coordinates.');
    }

    result[i] = point.x;
    result[i + 1] = point.y;
    result[i + 2] = point.z;
  }

  return result;
}
