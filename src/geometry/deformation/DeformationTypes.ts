import type { TopologyEffect } from '../transform/TransformTypes';

export type DeformationOperation =
  | 'twist'
  | 'bend'
  | 'stretch'
  | 'radial';

export type DeformationAxis = 'x' | 'y' | 'z';

export type DeformationFalloff = 'smooth' | 'gaussian';

export interface DeformationVector {
  x: number;
  y: number;
  z: number;
}

export interface TwistParameters {
  axis: DeformationAxis;
  angleDegreesPerUnit: number;
  center: DeformationVector;
}

export interface BendParameters {
  axis: DeformationAxis;
  angleDegrees: number;
  length: number;
  direction: 1 | -1;
  center: DeformationVector;
}

export interface StretchParameters {
  axis: DeformationAxis;
  factor: number;
  radius: number;
  center: DeformationVector;
  falloff: DeformationFalloff;
}

export interface RadialParameters {
  center: DeformationVector;
  radius: number;
  strength: number;
  falloff: DeformationFalloff;
}

export type DeformationStep =
  | {
      id: string;
      operation: 'twist';
      parameters: TwistParameters;
      enabled: boolean;
    }
  | {
      id: string;
      operation: 'bend';
      parameters: BendParameters;
      enabled: boolean;
    }
  | {
      id: string;
      operation: 'stretch';
      parameters: StretchParameters;
      enabled: boolean;
    }
  | {
      id: string;
      operation: 'radial';
      parameters: RadialParameters;
      enabled: boolean;
    };

export interface DeformationState {
  baseline: Float32Array;
  operations: DeformationStep[];
  isModified: boolean;
}

export interface DeformationResult {
  success: boolean;
  topologyEffect: TopologyEffect;
  appliedOperations: number;
  error?: string;
}
