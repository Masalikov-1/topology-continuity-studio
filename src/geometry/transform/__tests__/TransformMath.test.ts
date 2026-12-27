import { describe, expect, it } from 'vitest';
import * as THREE from 'three';

import {
  createTransformMatrix,
  composeTransformMatrices,
  applyMatrixToPositions
} from '../TransformMath';

function expectMatrixCloseTo(
  actual: THREE.Matrix4,
  expected: THREE.Matrix4
): void {
  actual.elements.forEach((value, index) => {
    expect(value).toBeCloseTo(expected.elements[index], 5);
  });
}

describe('TransformMath', () => {
  it('creates a translation matrix', () => {
    const matrix = createTransformMatrix('translation', {
      translation: { x: 2, y: 3, z: 4 }
    });

    const point = new THREE.Vector3(1, 1, 1).applyMatrix4(matrix);

    expect(point.toArray()).toEqual([3, 4, 5]);
  });

  it('creates a rotation matrix using XYZ Euler order', () => {
    const matrix = createTransformMatrix('rotation', {
      rotation: { x: 0, y: 0, z: 90 }
    });

    const point = new THREE.Vector3(1, 0, 0).applyMatrix4(matrix);

    expect(point.x).toBeCloseTo(0, 5);
    expect(point.y).toBeCloseTo(1, 5);
    expect(point.z).toBeCloseTo(0, 5);
  });

  it('creates a scaling matrix', () => {
    const matrix = createTransformMatrix('scaling', {
      scaling: { x: 2, y: 3, z: 4 }
    });

    const point = new THREE.Vector3(1, 1, 1).applyMatrix4(matrix);

    expect(point.toArray()).toEqual([2, 3, 4]);
  });

  it('creates a reflection matrix', () => {
    const matrix = createTransformMatrix('reflection', {
      reflection: { x: -1, y: 1, z: -1 }
    });

    const point = new THREE.Vector3(2, 3, 4).applyMatrix4(matrix);

    expect(point.toArray()).toEqual([-2, 3, -4]);
  });

  it('rejects invalid reflection factors', () => {
    expect(() =>
      createTransformMatrix('reflection', {
        reflection: { x: 2, y: 1, z: -1 }
      })
    ).toThrow('Reflection factors must be either 1 or -1.');
  });

  it('creates a shear matrix', () => {
    const matrix = createTransformMatrix('shear', {
      shear: {
        xy: 2,
        xz: 0,
        yx: 0,
        yz: 0,
        zx: 0,
        zy: 0
      }
    });

    const point = new THREE.Vector3(1, 1, 1).applyMatrix4(matrix);

    expect(point.toArray()).toEqual([3, 1, 1]);
  });

  it('composes stored [T, R] as T * R and applies R first', () => {
    const translation = createTransformMatrix('translation', {
      translation: { x: 2, y: 0, z: 0 }
    });

    const rotation = createTransformMatrix('rotation', {
      rotation: { x: 0, y: 0, z: 90 }
    });

    const composed = composeTransformMatrices([
      translation,
      rotation
    ]);

    const expected = new THREE.Matrix4().set(
      0, -1, 0, 2,
      1, 0, 0, 0,
      0, 0, 1, 0,
      0, 0, 0, 1
    );

    expectMatrixCloseTo(composed, expected);

    const point = new THREE.Vector3(1, 0, 0).applyMatrix4(composed);

    // T * R means rotation is applied first, then translation.
    expect(point.x).toBeCloseTo(2, 5);
    expect(point.y).toBeCloseTo(1, 5);
    expect(point.z).toBeCloseTo(0, 5);
  });

  it('composes stored [R, T] as R * T and applies T first', () => {
    const rotation = createTransformMatrix('rotation', {
      rotation: { x: 0, y: 0, z: 90 }
    });

    const translation = createTransformMatrix('translation', {
      translation: { x: 2, y: 0, z: 0 }
    });

    const composed = composeTransformMatrices([
      rotation,
      translation
    ]);

    const expected = new THREE.Matrix4().set(
      0, -1, 0, 0,
      1, 0, 0, 2,
      0, 0, 1, 0,
      0, 0, 0, 1
    );

    expectMatrixCloseTo(composed, expected);

    const point = new THREE.Vector3(1, 0, 0).applyMatrix4(composed);

    expect(point.x).toBeCloseTo(0, 5);
    expect(point.y).toBeCloseTo(3, 5);
    expect(point.z).toBeCloseTo(0, 5);
  });

  it('produces different results for T * R and R * T', () => {
    const translation = createTransformMatrix('translation', {
      translation: { x: 2, y: 0, z: 0 }
    });

    const rotation = createTransformMatrix('rotation', {
      rotation: { x: 0, y: 0, z: 90 }
    });

    const translationThenRotation = composeTransformMatrices([
      translation,
      rotation
    ]);

    const rotationThenTranslation = composeTransformMatrices([
      rotation,
      translation
    ]);

    expect(translationThenRotation.equals(rotationThenTranslation)).toBe(false);
  });

  it('composes scaling and translation in either factor order', () => {
    const translation = createTransformMatrix('translation', {
      translation: { x: 2, y: 0, z: 0 }
    });

    const scaling = createTransformMatrix('scaling', {
      scaling: { x: 2, y: 2, z: 2 }
    });

    const translationTimesScaling = composeTransformMatrices([
      translation,
      scaling
    ]);

    const scalingTimesTranslation = composeTransformMatrices([
      scaling,
      translation
    ]);

    expectMatrixCloseTo(
      translationTimesScaling,
      new THREE.Matrix4().set(
        2, 0, 0, 2,
        0, 2, 0, 0,
        0, 0, 2, 0,
        0, 0, 0, 1
      )
    );

    expectMatrixCloseTo(
      scalingTimesTranslation,
      new THREE.Matrix4().set(
        2, 0, 0, 4,
        0, 2, 0, 0,
        0, 0, 2, 0,
        0, 0, 0, 1
      )
    );

    expect(translationTimesScaling.elements[12]).toBeCloseTo(2);
    expect(scalingTimesTranslation.elements[12]).toBeCloseTo(4);
  });

  it('preserves the composite when an identity factor is included', () => {
    const translation = createTransformMatrix('translation', {
      translation: { x: 2, y: 3, z: 4 }
    });

    const rotation = createTransformMatrix('rotation', {
      rotation: { x: 0, y: 0, z: 90 }
    });

    const expected = composeTransformMatrices([
      translation,
      rotation
    ]);

    const withIdentity = composeTransformMatrices([
      translation,
      new THREE.Matrix4(),
      rotation
    ]);

    expectMatrixCloseTo(withIdentity, expected);
  });

  it('composes translation, rotation, and scaling in stored factor order', () => {
    const translation = createTransformMatrix('translation', {
      translation: { x: 2, y: 0, z: 0 }
    });

    const rotation = createTransformMatrix('rotation', {
      rotation: { x: 0, y: 0, z: 90 }
    });

    const scaling = createTransformMatrix('scaling', {
      scaling: { x: 2, y: 2, z: 2 }
    });

    const composed = composeTransformMatrices([
      translation,
      rotation,
      scaling
    ]);

    expectMatrixCloseTo(
      composed,
      new THREE.Matrix4().set(
        0, -2, 0, 2,
        2, 0, 0, 0,
        0, 0, 2, 0,
        0, 0, 0, 1
      )
    );

    const point = new THREE.Vector3(1, 0, 0).applyMatrix4(composed);

    expect(point.x).toBeCloseTo(2, 5);
    expect(point.y).toBeCloseTo(2, 5);
    expect(point.z).toBeCloseTo(0, 5);
  });

  it('returns identity for an empty matrix composition', () => {
    const matrix = composeTransformMatrices([]);

    const point = new THREE.Vector3(2, 3, 4).applyMatrix4(matrix);

    expect(point.toArray()).toEqual([2, 3, 4]);
  });

  it('rejects singular composed matrices', () => {
    const singular = new THREE.Matrix4().makeScale(1, 0, 1);

    expect(() =>
      composeTransformMatrices([singular])
    ).toThrow('Singular transformation matrix is not allowed.');
  });

  it('rejects non-finite transformation parameters', () => {
    expect(() =>
      createTransformMatrix('translation', {
        translation: {
          x: Number.NaN,
          y: 0,
          z: 0
        }
      })
    ).toThrow('Translation contains non-finite values.');
  });

  it('applies a matrix to all baseline positions without mutation', () => {
    const baseline = new Float32Array([
      1, 0, 0,
      0, 1, 0
    ]);

    const matrix = createTransformMatrix('translation', {
      translation: { x: 1, y: 2, z: 3 }
    });

    const result = applyMatrixToPositions(baseline, matrix);

    expect(Array.from(result)).toEqual([
      2, 2, 3,
      1, 3, 3
    ]);

    expect(Array.from(baseline)).toEqual([
      1, 0, 0,
      0, 1, 0
    ]);
  });

  it('rejects position arrays with invalid lengths', () => {
    expect(() =>
      applyMatrixToPositions(
        new Float32Array([1, 2]),
        new THREE.Matrix4()
      )
    ).toThrow('Position array length must be divisible by 3.');
  });

  it('rejects non-finite baseline coordinates', () => {
    expect(() =>
      applyMatrixToPositions(
        new Float32Array([1, Number.NaN, 3]),
        new THREE.Matrix4()
      )
    ).toThrow('Baseline positions contains non-finite values.');
  });
});
