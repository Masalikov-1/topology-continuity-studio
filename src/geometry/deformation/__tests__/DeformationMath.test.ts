import { describe, expect, it } from 'vitest';
import * as THREE from 'three';

import {
  applyDeformationsToPositions,
  applyDeformationToPositions,
  deformPoint
} from '../DeformationMath';

import type { DeformationStep } from '../DeformationTypes';

describe('DeformationMath', () => {
  it('twists a point around the selected axis', () => {
    const operation: DeformationStep = {
      id: 'twist-1',
      operation: 'twist',
      enabled: true,
      parameters: {
        axis: 'z',
        angleDegreesPerUnit: 90,
        center: { x: 0, y: 0, z: 0 }
      }
    };

    const result = deformPoint(
      new THREE.Vector3(1, 0, 1),
      operation
    );

    expect(result.x).toBeCloseTo(0, 5);
    expect(result.y).toBeCloseTo(1, 5);
    expect(result.z).toBeCloseTo(1, 5);
  });

  it('bends a point along a circular arc', () => {
    const operation: DeformationStep = {
      id: 'bend-1',
      operation: 'bend',
      enabled: true,
      parameters: {
        axis: 'z',
        angleDegrees: 90,
        length: 2,
        direction: 1,
        center: { x: 0, y: 0, z: 0 }
      }
    };

    const result = deformPoint(
      new THREE.Vector3(0, 0, 1),
      operation
    );

    const radius = 4 / Math.PI;
    const expectedX = radius * (1 - Math.cos(Math.PI / 4));
    const expectedZ = radius * Math.sin(Math.PI / 4);

    expect(result.x).toBeCloseTo(expectedX, 5);
    expect(result.y).toBeCloseTo(0, 5);
    expect(result.z).toBeCloseTo(expectedZ, 5);
  });

  it('stretches points inside the local influence radius', () => {
    const operation: DeformationStep = {
      id: 'stretch-1',
      operation: 'stretch',
      enabled: true,
      parameters: {
        axis: 'x',
        factor: 2,
        radius: 1,
        center: { x: 0, y: 0, z: 0 },
        falloff: 'smooth'
      }
    };

    const result = deformPoint(
      new THREE.Vector3(2, 0, 0),
      operation
    );

    expect(result.x).toBeCloseTo(4);
    expect(result.y).toBeCloseTo(0);
    expect(result.z).toBeCloseTo(0);
  });

  it('leaves stretch points outside the smooth radius unchanged', () => {
    const operation: DeformationStep = {
      id: 'stretch-2',
      operation: 'stretch',
      enabled: true,
      parameters: {
        axis: 'x',
        factor: 2,
        radius: 1,
        center: { x: 0, y: 0, z: 0 },
        falloff: 'smooth'
      }
    };

    const result = deformPoint(
      new THREE.Vector3(2, 2, 0),
      operation
    );

    expect(result.x).toBeCloseTo(2);
    expect(result.y).toBeCloseTo(2);
  });

  it('applies radial displacement with smooth falloff', () => {
    const operation: DeformationStep = {
      id: 'radial-1',
      operation: 'radial',
      enabled: true,
      parameters: {
        center: { x: 0, y: 0, z: 0 },
        radius: 3,
        strength: 1,
        falloff: 'smooth'
      }
    };

    const result = deformPoint(
      new THREE.Vector3(2, 0, 0),
      operation
    );

    expect(result.x).toBeGreaterThan(2);
    expect(result.x).toBeLessThan(3);
    expect(result.y).toBeCloseTo(0);
  });

  it('does not displace the radial center', () => {
    const operation: DeformationStep = {
      id: 'radial-2',
      operation: 'radial',
      enabled: true,
      parameters: {
        center: { x: 1, y: 2, z: 3 },
        radius: 2,
        strength: 5,
        falloff: 'gaussian'
      }
    };

    const result = deformPoint(
      new THREE.Vector3(1, 2, 3),
      operation
    );

    expect(result.toArray()).toEqual([1, 2, 3]);
  });

  it('rejects invalid radius values', () => {
    const operation: DeformationStep = {
      id: 'radial-invalid',
      operation: 'radial',
      enabled: true,
      parameters: {
        center: { x: 0, y: 0, z: 0 },
        radius: 0,
        strength: 1,
        falloff: 'smooth'
      }
    };

    expect(() =>
      deformPoint(new THREE.Vector3(1, 0, 0), operation)
    ).toThrow('Radial radius must be greater than zero.');
  });

  it('rejects non-finite input coordinates', () => {
    const operation: DeformationStep = {
      id: 'twist-invalid',
      operation: 'twist',
      enabled: true,
      parameters: {
        axis: 'z',
        angleDegreesPerUnit: 90,
        center: { x: 0, y: 0, z: 0 }
      }
    };

    expect(() =>
      deformPoint(
        new THREE.Vector3(Number.NaN, 0, 0),
        operation
      )
    ).toThrow('Input point contains non-finite values.');
  });

  it('applies enabled operations sequentially without mutating baseline', () => {
    const baseline = new Float32Array([1, 0, 1]);

    const operations: DeformationStep[] = [
      {
        id: 'twist-active',
        operation: 'twist',
        enabled: true,
        parameters: {
          axis: 'z',
          angleDegreesPerUnit: 90,
          center: { x: 0, y: 0, z: 0 }
        }
      },
      {
        id: 'radial-disabled',
        operation: 'radial',
        enabled: false,
        parameters: {
          center: { x: 0, y: 0, z: 0 },
          radius: 2,
          strength: 10,
          falloff: 'smooth'
        }
      }
    ];

    const result = applyDeformationsToPositions(
      baseline,
      operations
    );

    expect(result[0]).toBeCloseTo(0, 5);
    expect(result[1]).toBeCloseTo(1, 5);
    expect(result[2]).toBeCloseTo(1, 5);
    expect(Array.from(baseline)).toEqual([1, 0, 1]);
  });

  it('rejects position arrays with invalid lengths', () => {
    expect(() =>
      applyDeformationToPositions(
        new Float32Array([1, 2]),
        {
          id: 'radial-length',
          operation: 'radial',
          enabled: true,
          parameters: {
            center: { x: 0, y: 0, z: 0 },
            radius: 1,
            strength: 1,
            falloff: 'smooth'
          }
        }
      )
    ).toThrow('Position array length must be divisible by 3.');
  });
});
