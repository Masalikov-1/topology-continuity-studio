import { describe, expect, it } from 'vitest';
import * as THREE from 'three';

import {
  createTransformMatrix,
  composeTransformMatrices,
  applyMatrixToPositions
} from '../TransformMath';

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

  it('composes matrices in multiplication order', () => {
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

    const point = new THREE.Vector3(1, 0, 0).applyMatrix4(composed);

    // T * R means rotation is applied first, then translation.
    expect(point.x).toBeCloseTo(2, 5);
    expect(point.y).toBeCloseTo(1, 5);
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
