import * as THREE from 'three';

import {
  applyMatrixToPositions,
  composeTransformMatrices,
  createTransformMatrix
} from './TransformMath.ts';

import type {
  TopologyEffect,
  TransformResult,
  TransformState,
  TransformStep,
  TransformParameters
} from './TransformTypes';

function cloneTransformStep(step: TransformStep): TransformStep {
  const parameters = Object.fromEntries(
    Object.entries(step.parameters).map(([key, value]) => [
      key,
      value && typeof value === 'object' ? { ...value } : value
    ])
  ) as TransformParameters;

  return {
    ...step,
    parameters
  };
}

export class TransformationEngine {
  private readonly geometry: THREE.BufferGeometry;
  private readonly state: TransformState;

  constructor(geometry: THREE.BufferGeometry) {
    const position = geometry.getAttribute('position');

    if (!position || position.itemSize !== 3) {
      throw new Error('Geometry requires a 3D position attribute.');
    }

    const baseline = new Float32Array(position.array as ArrayLike<number>);

    if (!Array.from(baseline).every(Number.isFinite)) {
      throw new Error('Geometry contains non-finite baseline coordinates.');
    }

    this.geometry = geometry;

    this.state = {
      baseline,
      positionAttribute: position as THREE.BufferAttribute,
      operations: [],
      matrix: new THREE.Matrix4(),
      isModified: false
    };
  }

  get operations(): readonly TransformStep[] {
    return this.state.operations.map(cloneTransformStep);
  }

  get isModified(): boolean {
    return this.state.isModified;
  }

  get matrix(): THREE.Matrix4 {
    return this.state.matrix.clone();
  }

  addOperation(step: TransformStep): TransformResult {
    if (!step.id.trim()) {
      return this.failure('Operation ID cannot be empty.');
    }

    if (this.state.operations.some(operation => operation.id === step.id)) {
      return this.failure('Operation ID already exists.');
    }

    const candidate = [
      ...this.state.operations,
      cloneTransformStep(step)
    ];

    return this.commit(candidate);
  }

  removeOperation(id: string): TransformResult {
    const index = this.state.operations.findIndex(
      operation => operation.id === id
    );

    if (index === -1) {
      return this.failure('Operation not found.');
    }

    const candidate = [...this.state.operations];
    candidate.splice(index, 1);

    return this.commit(candidate);
  }

  setOperationEnabled(
    id: string,
    enabled: boolean
  ): TransformResult {
    const candidate = this.state.operations.map(operation =>
      operation.id === id
        ? { ...operation, enabled }
        : operation
    );

    if (!this.state.operations.some(operation => operation.id === id)) {
      return this.failure('Operation not found.');
    }

    return this.commit(candidate);
  }

  updateOperation(
    id: string,
    updated: Partial<Pick<TransformStep, 'parameters' | 'topologyEffect'>>
  ): TransformResult {
    if (!this.state.operations.some(operation => operation.id === id)) {
      return this.failure('Operation not found.');
    }

    const candidate = this.state.operations.map(operation => {
      if (operation.id !== id) return operation;

      return cloneTransformStep({
        ...operation,
        parameters: updated.parameters
          ? { ...operation.parameters, ...updated.parameters }
          : operation.parameters,
        topologyEffect: updated.topologyEffect ?? operation.topologyEffect
      });
    });

    return this.commit(candidate);
  }

  apply(): TransformResult {
    return this.commit([...this.state.operations]);
  }

  reset(): TransformResult {
    const attribute = this.geometry.getAttribute(
      'position'
    ) as THREE.BufferAttribute;

    if (attribute.array.length !== this.state.baseline.length) {
      return this.failure('Geometry position structure changed unexpectedly.');
    }

    attribute.array.set(this.state.baseline);
    attribute.needsUpdate = true;

    this.state.operations = [];
    this.state.matrix.identity();
    this.state.isModified = false;

    this.geometry.computeVertexNormals();
    this.geometry.computeBoundingBox();
    this.geometry.computeBoundingSphere();

    return {
      success: true,
      topologyEffect: 'preserving',
      appliedOperations: 0
    };
  }

  private commit(candidate: TransformStep[]): TransformResult {
    try {
      const attribute = this.geometry.getAttribute(
        'position'
      ) as THREE.BufferAttribute;

      if (attribute !== this.state.positionAttribute) {
        throw new Error('Geometry position attribute was replaced.');
      }

      if (attribute.array.length !== this.state.baseline.length) {
        throw new Error('Geometry position structure changed unexpectedly.');
      }

      const activeOperations = candidate.filter(operation => operation.enabled);

      const matrices = activeOperations.map(operation =>
        createTransformMatrix(operation.operation, operation.parameters)
      );

      const matrix = composeTransformMatrices(matrices);

      const positions = applyMatrixToPositions(
        this.state.baseline,
        matrix
      );

      attribute.array.set(positions);
      attribute.needsUpdate = true;

      this.geometry.computeVertexNormals();
      this.geometry.computeBoundingBox();
      this.geometry.computeBoundingSphere();

      this.state.operations = candidate;
      this.state.matrix.copy(matrix);
      this.state.isModified = activeOperations.length > 0;

      return {
        success: true,
        topologyEffect: this.getCombinedTopologyEffect(activeOperations),
        appliedOperations: activeOperations.length
      };
    } catch (error) {
      return this.failure(
        error instanceof Error ? error.message : 'Unknown transformation error.'
      );
    }
  }

  private getCombinedTopologyEffect(
    operations: readonly TransformStep[]
  ): TopologyEffect {
    if (operations.some(operation => operation.topologyEffect === 'changing')) {
      return 'changing';
    }

    if (operations.some(operation => operation.topologyEffect === 'conditional')) {
      return 'conditional';
    }

    return 'preserving';
  }

  private failure(error: string): TransformResult {
    return {
      success: false,
      topologyEffect: 'preserving',
      appliedOperations: 0,
      error
    };
  }
}
