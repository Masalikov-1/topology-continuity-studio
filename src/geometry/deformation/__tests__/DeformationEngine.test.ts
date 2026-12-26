import * as THREE from 'three';
import { describe, expect, it } from 'vitest';

import { DeformationEngine } from '../DeformationEngine';
import type { DeformationStep } from '../DeformationTypes';

function createGeometry(): THREE.BufferGeometry {
  const geometry = new THREE.BufferGeometry();

  geometry.setAttribute(
    'position',
    new THREE.Float32BufferAttribute([
      0, 0, 0,
      1, 0, 0,
      0, 1, 0
    ], 3)
  );

  geometry.setIndex([0, 1, 2]);

  return geometry;
}

function twist(id = 'twist-1'): DeformationStep {
  return {
    id,
    operation: 'twist',
    enabled: true,
    parameters: {
      axis: 'z',
      angleDegreesPerUnit: 90,
      center: { x: 0, y: 0, z: 0 }
    }
  };
}

describe('DeformationEngine', () => {
  it('adds and applies a deformation', () => {
    const geometry = createGeometry();
    const position = geometry.getAttribute('position');
    position.setZ(1, 1);

    const engine = new DeformationEngine(geometry);

    const result = engine.addOperation(twist());

    expect(result.success).toBe(true);
    expect(result.topologyEffect).toBe('conditional');
    expect(engine.isModified).toBe(true);
    expect(engine.operations).toHaveLength(1);

    const positions = geometry.getAttribute('position').array;

    expect(positions[3]).toBeCloseTo(0, 5);
    expect(positions[4]).toBeCloseTo(1, 5);
    expect(positions[5]).toBeCloseTo(1, 5);
  });

  it('rejects duplicate operation IDs', () => {
    const engine = new DeformationEngine(createGeometry());

    engine.addOperation(twist());
    const result = engine.addOperation(twist());

    expect(result.success).toBe(false);
    expect(engine.operations).toHaveLength(1);
  });

  it('rejects empty operation IDs', () => {
    const engine = new DeformationEngine(createGeometry());
    const result = engine.addOperation(twist('   '));

    expect(result.success).toBe(false);
    expect(engine.operations).toHaveLength(0);
  });

  it('disables and re-enables an operation', () => {
    const geometry = createGeometry();
    const engine = new DeformationEngine(geometry);

    engine.addOperation(twist());

    const disabled = engine.setOperationEnabled('twist-1', false);

    expect(disabled.success).toBe(true);
    expect(engine.isModified).toBe(false);

    const positions = geometry.getAttribute('position').array;
    expect(positions[3]).toBeCloseTo(1, 5);
    expect(positions[4]).toBeCloseTo(0, 5);

    const enabled = engine.setOperationEnabled('twist-1', true);

    expect(enabled.success).toBe(true);
    expect(engine.isModified).toBe(true);
  });

  it('removes an operation and restores baseline', () => {
    const geometry = createGeometry();
    const engine = new DeformationEngine(geometry);

    engine.addOperation(twist());

    const result = engine.removeOperation('twist-1');

    expect(result.success).toBe(true);
    expect(engine.operations).toHaveLength(0);
    expect(engine.isModified).toBe(false);

    const positions = geometry.getAttribute('position').array;
    expect(positions[3]).toBeCloseTo(1, 5);
    expect(positions[4]).toBeCloseTo(0, 5);
  });

  it('rejects updating an unknown operation', () => {
    const engine = new DeformationEngine(createGeometry());

    const result = engine.updateOperation('missing', {
      enabled: false
    });

    expect(result.success).toBe(false);
  });

  it('rejects changing operation identity or type', () => {
    const engine = new DeformationEngine(createGeometry());

    engine.addOperation(twist());

    const result = engine.updateOperation('twist-1', {
      operation: 'bend'
    });

    expect(result.success).toBe(false);
    expect(engine.operations[0].operation).toBe('twist');
  });

  it('does not commit invalid deformation parameters', () => {
    const geometry = createGeometry();
    const engine = new DeformationEngine(geometry);

    const before = Array.from(
      geometry.getAttribute('position').array
    );

    const invalid: DeformationStep = {
      id: 'invalid',
      operation: 'stretch',
      enabled: true,
      parameters: {
        axis: 'z',
        factor: 2,
        radius: 0,
        center: { x: 0, y: 0, z: 0 },
        falloff: 'smooth'
      }
    };

    const result = engine.addOperation(invalid);

    expect(result.success).toBe(false);
    expect(engine.operations).toHaveLength(0);
    expect(Array.from(
      geometry.getAttribute('position').array
    )).toEqual(before);
  });

  it('reset restores the original geometry and clears operations', () => {
    const geometry = createGeometry();
    const engine = new DeformationEngine(geometry);

    const original = Array.from(
      geometry.getAttribute('position').array
    );

    engine.addOperation(twist());

    const result = engine.reset();

    expect(result.success).toBe(true);
    expect(engine.operations).toHaveLength(0);
    expect(engine.isModified).toBe(false);

    expect(Array.from(
      geometry.getAttribute('position').array
    )).toEqual(original);
  });

  it('keeps the baseline independent from external operation objects', () => {
    const geometry = createGeometry();
    const engine = new DeformationEngine(geometry);
    const operation = twist();

    engine.addOperation(operation);

    operation.parameters.center.x = 100;

    expect(engine.operations[0].parameters.center.x).toBe(0);
  });

  it('rejects a replaced position attribute without committing', () => {
    const geometry = createGeometry();
    const engine = new DeformationEngine(geometry);

    geometry.setAttribute(
      'position',
      new THREE.Float32BufferAttribute([
        0, 0, 0,
        1, 0, 0,
        0, 1, 0
      ], 3)
    );

    const result = engine.addOperation(twist());

    expect(result.success).toBe(false);
    expect(engine.operations).toHaveLength(0);
  });
});
