import * as THREE from 'three';

export interface MatrixDisplay {
  rows: number[][];
  determinant: number;
  isIdentity: boolean;
}

export function visualizeTransformMatrix(
  matrix: THREE.Matrix4,
  precision = 3
): MatrixDisplay {
  if (!Number.isInteger(precision) || precision < 0 || precision > 10) {
    throw new Error('Precision must be an integer between 0 and 10.');
  }

  const elements = matrix.elements;

  if (!elements.every(Number.isFinite)) {
    throw new Error('Matrix contains non-finite values.');
  }

  const rows = Array.from({ length: 4 }, (_, row) =>
    Array.from({ length: 4 }, (_, column) => {
      const value = elements[column * 4 + row];
      const rounded = Number(value.toFixed(precision));

      return Object.is(rounded, -0) ? 0 : rounded;
    })
  );

  return {
    rows,
    determinant: matrix.determinant(),
    isIdentity: matrix.equals(new THREE.Matrix4())
  };
}
