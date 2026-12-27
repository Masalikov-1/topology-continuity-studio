import { beforeEach, describe, expect, it } from 'vitest';
import * as THREE from 'three';

import { TransformationEngine } from '../TransformationEngine';
import type { TransformStep } from '../TransformTypes';

describe('TransformationEngine', () => {
  let geometry: THREE.BufferGeometry;
  let engine: TransformationEngine;

  const translationStep = (): TransformStep => ({
    id: 'translate-1',
    operation: 'translation',
    parameters: {
      translation: { x: 2, y: 3, z: 4 }
    },
    topologyEffect: 'preserving',
    enabled: true
  });

  it('applies reflection to geometry positions', () => {
    const result = engine.addOperation({
      id: 'reflection-1',
      operation: 'reflection',
      parameters: {
        reflection: { x: -1, y: 1, z: 1 }
      },
      topologyEffect: 'preserving',
      enabled: true
    });

    expect(result.success).toBe(true);
    expect(result.appliedOperations).toBe(1);

    expect(Array.from(
      geometry.getAttribute('position').array
    )).toEqual([
      -1, 0, 0,
      0, 1, 0,
      0, 0, 1
    ]);
  });

  it('applies shear to geometry positions', () => {
    const result = engine.addOperation({
      id: 'shear-1',
      operation: 'shear',
      parameters: {
        shear: {
          xy: 1,
          xz: 0,
          yx: 0,
          yz: 0,
          zx: 0,
          zy: 0
        }
      },
      topologyEffect: 'preserving',
      enabled: true
    });

    expect(result.success).toBe(true);
    expect(result.appliedOperations).toBe(1);

    expect(Array.from(
      geometry.getAttribute('position').array
    )).toEqual([
      1, 0, 0,
      1, 1, 0,
      0, 0, 1
    ]);
  });

  beforeEach(() => {
    geometry = new THREE.BufferGeometry();

    geometry.setAttribute(
      'position',
      new THREE.Float32BufferAttribute([
        1, 0, 0,
        0, 1, 0,
        0, 0, 1
      ], 3)
    );

    engine = new TransformationEngine(geometry);
  });

  it('adds and applies a transformation operation', () => {
    const result = engine.addOperation(translationStep());

    expect(result.success).toBe(true);
    expect(result.appliedOperations).toBe(1);
    expect(engine.isModified).toBe(true);

    expect(Array.from(
      geometry.getAttribute('position').array
    )).toEqual([
      3, 3, 4,
      2, 4, 4,
      2, 3, 5
    ]);
  });

  it('rejects empty operation IDs', () => {
    const step = translationStep();
    step.id = '   ';

    const result = engine.addOperation(step);

    expect(result.success).toBe(false);
    expect(result.error).toBe('Operation ID cannot be empty.');
    expect(engine.operations).toHaveLength(0);
  });

  it('rejects duplicate operation IDs', () => {
    engine.addOperation(translationStep());

    const result = engine.addOperation(translationStep());

    expect(result.success).toBe(false);
    expect(result.error).toBe('Operation ID already exists.');
    expect(engine.operations).toHaveLength(1);
  });

  it('disables and re-enables an operation', () => {
    engine.addOperation(translationStep());

    const disabled = engine.setOperationEnabled(
      'translate-1',
      false
    );

    expect(disabled.success).toBe(true);
    expect(engine.isModified).toBe(false);

    expect(Array.from(
      geometry.getAttribute('position').array
    )).toEqual([
      1, 0, 0,
      0, 1, 0,
      0, 0, 1
    ]);

    const enabled = engine.setOperationEnabled(
      'translate-1',
      true
    );

    expect(enabled.success).toBe(true);
    expect(engine.isModified).toBe(true);
  });

  it('updates transformation parameters', () => {
    engine.addOperation(translationStep());

    const result = engine.updateOperation('translate-1', {
      parameters: {
        translation: { x: 5, y: 0, z: 0 }
      }
    });

    expect(result.success).toBe(true);

    const positions = geometry.getAttribute('position').array;

    expect(positions[0]).toBeCloseTo(6);
    expect(positions[1]).toBeCloseTo(0);
    expect(positions[2]).toBeCloseTo(0);
  });

  it('removes an operation and restores baseline geometry', () => {
    engine.addOperation(translationStep());

    const result = engine.removeOperation('translate-1');

    expect(result.success).toBe(true);
    expect(engine.operations).toHaveLength(0);
    expect(engine.isModified).toBe(false);

    expect(Array.from(
      geometry.getAttribute('position').array
    )).toEqual([
      1, 0, 0,
      0, 1, 0,
      0, 0, 1
    ]);
  });

  it('rejects removing an unknown operation', () => {
    const result = engine.removeOperation('missing');

    expect(result.success).toBe(false);
    expect(result.error).toBe('Operation not found.');
  });

  it('rejects updating an unknown operation', () => {
    const result = engine.updateOperation('missing', {
      topologyEffect: 'conditional'
    });

    expect(result.success).toBe(false);
    expect(result.error).toBe('Operation not found.');
  });

  it('composes multiple operations in sequence', () => {
    const translation = translationStep();

    const rotation: TransformStep = {
      id: 'rotate-1',
      operation: 'rotation',
      parameters: {
        rotation: { x: 0, y: 0, z: 90 }
      },
      topologyEffect: 'preserving',
      enabled: true
    };

    engine.addOperation(translation);
    const result = engine.addOperation(rotation);

    expect(result.success).toBe(true);
    expect(result.appliedOperations).toBe(2);

    const positions = geometry.getAttribute('position').array;

    // Matrix order T * R: rotation first, translation second.
    expect(positions[0]).toBeCloseTo(2);
    expect(positions[1]).toBeCloseTo(4);
    expect(positions[2]).toBeCloseTo(4);
  });

  it('keeps geometry positions consistent with the composite matrix', () => {
    const baseline = Array.from(
      geometry.getAttribute('position').array
    );

    const steps: TransformStep[] = [
      {
        id: 'translate-1',
        operation: 'translation',
        parameters: {
          translation: { x: 2, y: 0, z: 0 }
        },
        topologyEffect: 'preserving',
        enabled: true
      },
      {
        id: 'rotate-1',
        operation: 'rotation',
        parameters: {
          rotation: { x: 0, y: 0, z: 90 }
        },
        topologyEffect: 'preserving',
        enabled: true
      },
      {
        id: 'scale-1',
        operation: 'scaling',
        parameters: {
          scaling: { x: 2, y: 2, z: 2 }
        },
        topologyEffect: 'preserving',
        enabled: true
      }
    ];

    for (const step of steps) {
      expect(engine.addOperation(step).success).toBe(true);
    }

    const matrix = engine.matrix;
    const positions = geometry.getAttribute('position').array;

    for (let i = 0; i < baseline.length; i += 3) {
      const expected = new THREE.Vector3(
        baseline[i],
        baseline[i + 1],
        baseline[i + 2]
      ).applyMatrix4(matrix);

      expect(positions[i]).toBeCloseTo(expected.x, 5);
      expect(positions[i + 1]).toBeCloseTo(expected.y, 5);
      expect(positions[i + 2]).toBeCloseTo(expected.z, 5);
    }
  });

  it('combines topology effects by severity', () => {
    engine.addOperation(translationStep());

    const conditional: TransformStep = {
      id: 'conditional-1',
      operation: 'scaling',
      parameters: {
        scaling: { x: 2, y: 2, z: 2 }
      },
      topologyEffect: 'conditional',
      enabled: true
    };

    const result = engine.addOperation(conditional);

    expect(result.success).toBe(true);
    expect(result.topologyEffect).toBe('conditional');
  });

  it('returns changing when any active operation changes topology', () => {
    const step = translationStep();
    step.topologyEffect = 'changing';

    const result = engine.addOperation(step);

    expect(result.success).toBe(true);
    expect(result.topologyEffect).toBe('changing');
  });

  it('ignores disabled operations when combining topology effects', () => {
    const step = translationStep();
    step.topologyEffect = 'changing';
    step.enabled = false;

    const result = engine.addOperation(step);

    expect(result.success).toBe(true);
    expect(result.topologyEffect).toBe('preserving');
  });

  it('resets all operations and restores the original geometry', () => {
    engine.addOperation(translationStep());

    const result = engine.reset();

    expect(result.success).toBe(true);
    expect(result.appliedOperations).toBe(0);
    expect(engine.operations).toHaveLength(0);
    expect(engine.isModified).toBe(false);

    expect(Array.from(
      geometry.getAttribute('position').array
    )).toEqual([
      1, 0, 0,
      0, 1, 0,
      0, 0, 1
    ]);
  });

  it('preserves geometry and state when an invalid update fails', () => {
    engine.addOperation(translationStep());

    const previousPositions = Array.from(
      geometry.getAttribute('position').array
    );

    const result = engine.updateOperation('translate-1', {
      parameters: {
        translation: {
          x: Number.NaN,
          y: 0,
          z: 0
        }
      }
    });

    expect(result.success).toBe(false);
    expect(engine.operations).toHaveLength(1);
    expect(engine.isModified).toBe(true);

    expect(Array.from(
      geometry.getAttribute('position').array
    )).toEqual(previousPositions);
  });

  it('rejects a replaced position attribute', () => {
    geometry.setAttribute(
      'position',
      new THREE.Float32BufferAttribute([0, 0, 0], 3)
    );

    const result = engine.addOperation(translationStep());

    expect(result.success).toBe(false);
    expect(result.error).toBe('Geometry position attribute was replaced.');
  });

  it('rejects geometry with an invalid position attribute', () => {
    const invalidGeometry = new THREE.BufferGeometry();

    invalidGeometry.setAttribute(
      'position',
      new THREE.Float32BufferAttribute([0, 0], 2)
    );

    expect(() =>
      new TransformationEngine(invalidGeometry)
    ).toThrow('Geometry requires a 3D position attribute.');
  });

  it('rejects non-finite baseline coordinates', () => {
    const invalidGeometry = new THREE.BufferGeometry();

    invalidGeometry.setAttribute(
      'position',
      new THREE.Float32BufferAttribute([
        0, Number.NaN, 0
      ], 3)
    );

    expect(() =>
      new TransformationEngine(invalidGeometry)
    ).toThrow('Geometry contains non-finite baseline coordinates.');
  });

  it('returns a defensive copy of operation state', () => {
    engine.addOperation(translationStep());

    const exposed = engine.operations as TransformStep[];
    exposed[0].parameters.translation!.x = 999;
    exposed.push(translationStep());

    expect(engine.operations).toHaveLength(1);
    expect(engine.operations[0].parameters.translation?.x).toBe(2);

    const positions = geometry.getAttribute('position').array;
    expect(positions[0]).toBeCloseTo(3);
  });

  it('rotates geometry around a custom pivot', () => {
    const rotation: TransformStep = {
      id: 'pivot-rotation',
      operation: 'rotation',
      parameters: {
        rotation: { x: 0, y: 0, z: 90 },
        pivot: { x: 1, y: 0, z: 0 }
      },
      topologyEffect: 'preserving',
      enabled: true
    };

    const result = engine.addOperation(rotation);

    expect(result.success).toBe(true);

    const positions = geometry.getAttribute('position').array;

    expect(positions[0]).toBeCloseTo(1);
    expect(positions[1]).toBeCloseTo(0);

    expect(positions[3]).toBeCloseTo(0);
    expect(positions[4]).toBeCloseTo(-1);
  });

});
