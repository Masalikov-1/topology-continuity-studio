import * as THREE from 'three';

export type TransformOperation =
  | 'translation'
  | 'rotation'
  | 'scaling'
  | 'reflection'
  | 'shear';

export type TopologyEffect =
  | 'preserving'
  | 'conditional'
  | 'changing';

export interface TransformVector {
  x: number;
  y: number;
  z: number;
}

export interface TransformShear {
  xy: number;
  xz: number;
  yx: number;
  yz: number;
  zx: number;
  zy: number;
}

export interface TransformParameters {
  translation?: TransformVector;
  rotation?: TransformVector;
  pivot?: TransformVector;
  scaling?: TransformVector;
  reflection?: TransformVector;
  shear?: TransformShear;
}

export interface TransformStep {
  id: string;
  operation: TransformOperation;
  parameters: TransformParameters;
  topologyEffect: TopologyEffect;
  enabled: boolean;
}

export interface TransformCompositionTraceStep {
  index: number;
  operationId: string;
  operation: TransformOperation;
  operationMatrix: THREE.Matrix4;
  accumulatedMatrix: THREE.Matrix4;
  compositionOrder: string;
}

export interface TransformCompositionTrace {
  steps: TransformCompositionTraceStep[];
  finalMatrix: THREE.Matrix4;
}

export interface TransformState {
  baseline: Float32Array;
  positionAttribute: THREE.BufferAttribute;
  operations: TransformStep[];
  matrix: THREE.Matrix4;
  isModified: boolean;
}

export interface TransformResult {
  success: boolean;
  topologyEffect: TopologyEffect;
  appliedOperations: number;
  error?: string;
}
