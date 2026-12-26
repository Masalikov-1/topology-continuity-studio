import * as THREE from 'three';

import {
  applyDeformationsToPositions
} from './DeformationMath.ts';

import type {
  DeformationResult,
  DeformationStep
} from './DeformationTypes';

export class DeformationEngine {
  private readonly geometry: THREE.BufferGeometry;
  private readonly baseline: Float32Array;
  private readonly positionAttribute: THREE.BufferAttribute;
  private currentOperations: DeformationStep[] = [];
  private modified = false;

  constructor(geometry: THREE.BufferGeometry) {
    const position = geometry.getAttribute('position');

    if (!position || position.itemSize !== 3) {
      throw new Error('Geometry requires a 3D position attribute.');
    }

    const baseline = new Float32Array(
      position.array as ArrayLike<number>
    );

    if (!Array.from(baseline).every(Number.isFinite)) {
      throw new Error('Geometry contains non-finite baseline coordinates.');
    }

    this.geometry = geometry;
    this.positionAttribute = position as THREE.BufferAttribute;
    this.baseline = baseline;
  }

  get operations(): readonly DeformationStep[] {
    return this.currentOperations.map(operation =>
      this.cloneOperation(operation)
    );
  }

  get isModified(): boolean {
    return this.modified;
  }

  addOperation(step: DeformationStep): DeformationResult {
    if (!step.id.trim()) {
      return this.failure('Operation ID cannot be empty.');
    }

    if (this.currentOperations.some(operation => operation.id === step.id)) {
      return this.failure('Operation ID already exists.');
    }

    const candidate = [
      ...this.currentOperations,
      this.cloneOperation(step)
    ];

    return this.commit(candidate);
  }

  removeOperation(id: string): DeformationResult {
    const index = this.currentOperations.findIndex(
      operation => operation.id === id
    );

    if (index === -1) {
      return this.failure('Operation not found.');
    }

    const candidate = [...this.currentOperations];
    candidate.splice(index, 1);

    return this.commit(candidate);
  }

  setOperationEnabled(
    id: string,
    enabled: boolean
  ): DeformationResult {
    if (!this.currentOperations.some(operation => operation.id === id)) {
      return this.failure('Operation not found.');
    }

    const candidate = this.currentOperations.map(operation =>
      operation.id === id
        ? { ...this.cloneOperation(operation), enabled }
        : this.cloneOperation(operation)
    );

    return this.commit(candidate);
  }

  updateOperation(
    id: string,
    updated: Partial<DeformationStep>
  ): DeformationResult {
    const existing = this.currentOperations.find(
      operation => operation.id === id
    );

    if (!existing) {
      return this.failure('Operation not found.');
    }

    if (
      updated.id !== undefined ||
      (updated.operation !== undefined &&
        updated.operation !== existing.operation)
    ) {
      return this.failure('Operation identity and type cannot be changed.');
    }

    const candidate = this.currentOperations.map(operation => {
      if (operation.id !== id) {
        return this.cloneOperation(operation);
      }

      const parameters = updated.parameters
        ? {
            ...operation.parameters,
            ...updated.parameters,
            ...('center' in operation.parameters
              ? {
                  center: {
                    ...operation.parameters.center,
                    ...('center' in updated.parameters
                      ? updated.parameters.center
                      : {})
                  }
                }
              : {})
          }
        : operation.parameters;

      return this.cloneOperation({
        ...operation,
        parameters,
        enabled: updated.enabled ?? operation.enabled
      } as DeformationStep);
    });

    return this.commit(candidate);
  }

  apply(): DeformationResult {
    return this.commit(
      this.currentOperations.map(operation =>
        this.cloneOperation(operation)
      )
    );
  }

  reset(): DeformationResult {
    try {
      const attribute = this.geometry.getAttribute(
        'position'
      ) as THREE.BufferAttribute;

      if (attribute !== this.positionAttribute) {
        throw new Error('Geometry position attribute was replaced.');
      }

      if (attribute.array.length !== this.baseline.length) {
        throw new Error('Geometry position structure changed unexpectedly.');
      }

      attribute.array.set(this.baseline);
      attribute.needsUpdate = true;

      this.currentOperations = [];
      this.modified = false;

      this.updateGeometryBounds();

      return {
        success: true,
        topologyEffect: 'preserving',
        appliedOperations: 0
      };
    } catch (error) {
      return this.failure(
        error instanceof Error ? error.message : 'Unknown deformation error.'
      );
    }
  }

  private commit(candidate: DeformationStep[]): DeformationResult {
    try {
      const attribute = this.geometry.getAttribute(
        'position'
      ) as THREE.BufferAttribute;

      if (attribute !== this.positionAttribute) {
        throw new Error('Geometry position attribute was replaced.');
      }

      if (attribute.array.length !== this.baseline.length) {
        throw new Error('Geometry position structure changed unexpectedly.');
      }

      const activeOperations = candidate.filter(
        operation => operation.enabled
      );

      const positions = applyDeformationsToPositions(
        this.baseline,
        activeOperations
      );

      if (positions.length !== this.baseline.length) {
        throw new Error('Deformation changed the position array structure.');
      }

      attribute.array.set(positions);
      attribute.needsUpdate = true;

      this.updateGeometryBounds();

      this.currentOperations = candidate.map(operation =>
        this.cloneOperation(operation)
      );

      this.modified = activeOperations.length > 0;

      return {
        success: true,
        topologyEffect: activeOperations.length > 0
          ? 'conditional'
          : 'preserving',
        appliedOperations: activeOperations.length
      };
    } catch (error) {
      return this.failure(
        error instanceof Error ? error.message : 'Unknown deformation error.'
      );
    }
  }

  private updateGeometryBounds(): void {
    this.geometry.computeVertexNormals();
    this.geometry.computeBoundingBox();
    this.geometry.computeBoundingSphere();
  }

  private cloneOperation(step: DeformationStep): DeformationStep {
    return {
      ...step,
      parameters: {
        ...step.parameters,
        ...('center' in step.parameters
          ? { center: { ...step.parameters.center } }
          : {})
      }
    } as DeformationStep;
  }

  private failure(error: string): DeformationResult {
    return {
      success: false,
      topologyEffect: 'conditional',
      appliedOperations: 0,
      error
    };
  }
}
