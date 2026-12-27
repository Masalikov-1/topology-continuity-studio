import { describe, expect, it } from 'vitest';
import * as THREE from 'three';

import {
  visualizeTransformMatrix
} from '../TransformVisualization';

describe('TransformVisualization', () => {
  it('converts an identity matrix into four rows', () => {
    const result = visualizeTransformMatrix(
      new THREE.Matrix4()
    );

    expect(result.rows).toEqual([
      [1, 0, 0, 0],
      [0, 1, 0, 0],
      [0, 0, 1, 0],
      [0, 0, 0, 1]
    ]);

    expect(result.isIdentity).toBe(true);
    expect(result.determinant).toBe(1);
  });

  it('displays translation values in the final column', () => {
    const matrix = new THREE.Matrix4().makeTranslation(
      2, 3, 4
    );

    const result = visualizeTransformMatrix(matrix);

    expect(result.rows[0][3]).toBe(2);
    expect(result.rows[1][3]).toBe(3);
    expect(result.rows[2][3]).toBe(4);
    expect(result.isIdentity).toBe(false);
  });

  it('rounds values according to the requested precision', () => {
    const matrix = new THREE.Matrix4().makeTranslation(
      1.23456, 2.34567, 3.45678
    );

    const result = visualizeTransformMatrix(matrix, 2);

    expect(result.rows[0][3]).toBe(1.23);
    expect(result.rows[1][3]).toBe(2.35);
    expect(result.rows[2][3]).toBe(3.46);
  });

  it('normalizes negative zero', () => {
    const matrix = new THREE.Matrix4().makeScale(
      -0.0001, 1, 1
    );

    const result = visualizeTransformMatrix(matrix, 3);

    expect(result.rows[0][0]).toBe(0);
  });

  it('rejects invalid precision', () => {
    expect(() =>
      visualizeTransformMatrix(new THREE.Matrix4(), 11)
    ).toThrow('Precision must be an integer between 0 and 10.');
  });

  it('does not mutate the source matrix', () => {
    const matrix = new THREE.Matrix4().makeTranslation(
      2, 3, 4
    );

    const original = matrix.clone();

    visualizeTransformMatrix(matrix);

    expect(matrix.equals(original)).toBe(true);
  });
});
