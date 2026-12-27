
import * as THREE from 'three';
import './styles/main.css';

import {
  createSurface,
  getParameterDefinitions,
  getDefaultParameters,
  type SurfaceType,
  type SurfaceParameters
} from './geometry/SurfaceFactory';

import { inspectGeometry } from './geometry/GeometryInspector';
import { TransformationEngine } from './geometry/transform/TransformationEngine';
import { visualizeTransformMatrix } from './geometry/transform/TransformVisualization';

import type {
  TransformOperation,
  TransformStep,
  TransformVector,
  TransformShear
} from './geometry/transform/TransformTypes';

// ============================================================
// DOM REFERENCES
// ============================================================

const viewport = document.querySelector<HTMLDivElement>('#viewport');
const status = document.querySelector<HTMLDivElement>('#render-status');

if (!viewport) {
  throw new Error('Viewport not found');
}

// ============================================================
// THREE.JS SCENE
// ============================================================

const scene = new THREE.Scene();
scene.background = new THREE.Color('#101024');

const camera = new THREE.PerspectiveCamera(
  45,
  viewport.clientWidth / viewport.clientHeight,
  0.1,
  100
);

camera.position.set(4, 3, 5);
camera.lookAt(0, 0, 0);

let renderer: THREE.WebGLRenderer;

try {
  renderer = new THREE.WebGLRenderer({ antialias: true });
} catch (error) {
  if (status) {
    status.textContent = 'WEBGL INITIALIZATION FAILED';
    status.setAttribute('data-state', 'error');
  }

  console.error('WebGL initialization failed:', error);
  throw error;
}

renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(viewport.clientWidth, viewport.clientHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;

viewport.appendChild(renderer.domElement);

// ============================================================
// WEBGL CONTEXT
// ============================================================

renderer.domElement.addEventListener('webglcontextlost', event => {
  event.preventDefault();

  if (status) {
    status.textContent = 'WEBGL CONTEXT LOST';
    status.setAttribute('data-state', 'error');
  }
});

renderer.domElement.addEventListener('webglcontextrestored', () => {
  if (status) {
    status.textContent = 'WEBGL CONTEXT RESTORED';
    status.setAttribute('data-state', 'ready');
  }
});

// ============================================================
// LIGHTING
// ============================================================

scene.add(new THREE.AmbientLight('#b8b5ff', 1.8));

const light = new THREE.PointLight('#70eaff', 35);
light.position.set(3, 4, 4);
scene.add(light);

const violet = new THREE.PointLight('#a66cff', 30);
violet.position.set(-4, -2, 2);
scene.add(violet);

// ============================================================
// MATERIAL
// ============================================================

const material = new THREE.MeshPhysicalMaterial({
  color: '#b7a6ff',
  metalness: 0.45,
  roughness: 0.19,
  clearcoat: 1,
  iridescence: 1,
  iridescenceIOR: 1.8,
  iridescenceThicknessRange: [100, 700],
  side: THREE.DoubleSide
});

// ============================================================
// INITIAL GEOMETRY
// ============================================================

const initial = createSurface('torus');

const surface = new THREE.Mesh(
  initial.geometry,
  material
);

let transformationEngine = new TransformationEngine(
  surface.geometry
);

let operationSequence = 0;

scene.add(surface);

// ============================================================
// CAMERA SYSTEM
// ============================================================

const cameraTarget = new THREE.Vector3(0, 0, 0);
const spherical = new THREE.Spherical();

spherical.setFromVector3(camera.position);

function updateCamera() {
  camera.position
    .setFromSpherical(spherical)
    .add(cameraTarget);

  camera.lookAt(cameraTarget);
}

function fitCameraToGeometry(
  geometry: THREE.BufferGeometry
) {
  geometry.computeBoundingSphere();

  const sphere = geometry.boundingSphere;
  if (!sphere) return;

  cameraTarget.copy(sphere.center);

  const distance =
    sphere.radius /
    Math.sin(THREE.MathUtils.degToRad(camera.fov / 2)) * 1.35;

  spherical.radius = THREE.MathUtils.clamp(
    distance,
    2.5,
    12
  );

  spherical.phi = Math.PI / 2.8;
  spherical.theta = Math.PI / 4;

  updateCamera();
}

// ============================================================
// GRID AND AXES
// ============================================================

const grid = new THREE.GridHelper(
  12,
  24,
  '#5b5487',
  '#302d50'
);

grid.position.y = -1.8;
scene.add(grid);

const axes = new THREE.AxesHelper(2.5);
axes.visible = false;
scene.add(axes);

// ============================================================
// DOM ELEMENTS
// ============================================================

const selector =
  document.querySelector<HTMLSelectElement>('#surface-selector');

const equation =
  document.querySelector<HTMLDivElement>('#geometry-equation');

const description =
  document.querySelector<HTMLParagraphElement>('#geometry-description');

const stats =
  document.querySelector<HTMLParagraphElement>('#geometry-stats');

const parameterPanel =
  document.querySelector<HTMLDivElement>('#geometry-parameters');

const topologyProperties =
  document.querySelector<HTMLDivElement>('#topology-properties');

const transformSelector =
  document.querySelector<HTMLSelectElement>('#transform-operation');

const transformParameters =
  document.querySelector<HTMLDivElement>('#transform-parameters');

const addTransformButton =
  document.querySelector<HTMLButtonElement>('#add-transform');

const transformList =
  document.querySelector<HTMLDivElement>('#transform-operation-list');

const transformMatrixPanel =
  document.querySelector<HTMLDivElement>('#transform-matrix');

const transformStatus =
  document.querySelector<HTMLDivElement>('#transform-status');

const resetTransformButton =
  document.querySelector<HTMLButtonElement>('#reset-transform');

// ============================================================
// APPLICATION STATE
// ============================================================

let currentType: SurfaceType = 'torus';

let currentParameters: SurfaceParameters =
  getDefaultParameters(currentType);

// ============================================================
// SURFACE PARAMETER CONTROLS
// ============================================================

function renderParameterControls() {
  if (!parameterPanel) return;

  parameterPanel.replaceChildren();

  for (const definition of getParameterDefinitions(currentType)) {
    const wrapper = document.createElement('div');
    wrapper.className = 'parameter-control';

    const heading = document.createElement('div');
    heading.className = 'parameter-heading';

    const label = document.createElement('label');
    label.textContent = definition.label;
    label.htmlFor = `parameter-${definition.key}`;

    const value = document.createElement('output');
    value.className = 'parameter-value';
    value.textContent = String(
      currentParameters[definition.key]
    );

    heading.append(label, value);

    const input = document.createElement('input');

    input.type = 'range';
    input.id = `parameter-${definition.key}`;
    input.min = String(definition.min);
    input.max = String(definition.max);
    input.step = String(definition.step);
    input.value = String(
      currentParameters[definition.key]
    );

    input.className = 'parameter-slider';

    input.addEventListener('input', () => {
      const nextValue = Number(input.value);

      currentParameters[definition.key] = nextValue;
      value.textContent = String(nextValue);

      updateGeometry(currentType, false);
    });

    wrapper.append(heading, input);
    parameterPanel.appendChild(wrapper);
  }
}

// ============================================================
// TRANSFORMATION STATUS
// ============================================================

function setTransformStatus(
  message: string,
  isError = false
) {
  if (!transformStatus) return;

  transformStatus.textContent = message;

  transformStatus.dataset.state =
    isError ? 'error' : 'ready';
}

// ============================================================
// TRANSFORMATION CONTROLS
// ============================================================

function renderTransformControls() {
  if (!transformParameters || !transformSelector) return;

  transformParameters.replaceChildren();

  const operation =
    transformSelector.value as TransformOperation;

  // ----------------------------------------------------------
  // REFLECTION CONTROLS
  // ----------------------------------------------------------

  if (operation === 'reflection') {
    for (const axis of ['x', 'y', 'z'] as const) {
      const wrapper = document.createElement('div');
      wrapper.className = 'transform-parameter';

      const label = document.createElement('label');
      label.textContent = axis.toUpperCase();
      label.htmlFor = `transform-${axis}`;

      const input = document.createElement('select');

      input.id = `transform-${axis}`;
      input.dataset.axis = axis;
      input.className = 'transform-input';

      const normal = document.createElement('option');
      normal.value = '1';
      normal.textContent = 'Normal (+1)';

      const reflected = document.createElement('option');
      reflected.value = '-1';
      reflected.textContent = 'Reflected (-1)';

      input.append(normal, reflected);
      wrapper.append(label, input);
      transformParameters.appendChild(wrapper);
    }

    return;
  }

  // ----------------------------------------------------------
  // SHEAR CONTROLS
  // ----------------------------------------------------------

  if (operation === 'shear') {
    const parameters = [
      { key: 'xy', label: 'XY' },
      { key: 'xz', label: 'XZ' },
      { key: 'yx', label: 'YX' },
      { key: 'yz', label: 'YZ' },
      { key: 'zx', label: 'ZX' },
      { key: 'zy', label: 'ZY' }
    ] as const;

    for (const parameter of parameters) {
      const wrapper = document.createElement('div');
      wrapper.className = 'transform-parameter';

      const label = document.createElement('label');
      label.textContent = parameter.label;
      label.htmlFor = `transform-${parameter.key}`;

      const input = document.createElement('input');
      input.type = 'number';
      input.id = `transform-${parameter.key}`;
      input.dataset.shear = parameter.key;
      input.className = 'transform-input';
      input.min = '-3';
      input.max = '3';
      input.step = '0.1';
      input.value = '0';

      wrapper.append(label, input);
      transformParameters.appendChild(wrapper);
    }

    return;
  }

  // ----------------------------------------------------------
  // TRANSLATION / ROTATION / SCALING CONTROLS
  // ----------------------------------------------------------

  const defaults =
    operation === 'scaling' ? 1 : 0;

  const limits =
    operation === 'rotation'
      ? { min: -360, max: 360, step: 1 }
      : operation === 'scaling'
        ? { min: 0.1, max: 3, step: 0.1 }
        : { min: -3, max: 3, step: 0.1 };

  for (const axis of ['x', 'y', 'z'] as const) {
    const wrapper = document.createElement('div');
    wrapper.className = 'transform-parameter';

    const label = document.createElement('label');
    label.textContent = axis.toUpperCase();
    label.htmlFor = `transform-${axis}`;

    const input = document.createElement('input');

    input.type = 'number';
    input.id = `transform-${axis}`;
    input.dataset.axis = axis;
    input.className = 'transform-input';

    input.min = String(limits.min);
    input.max = String(limits.max);
    input.step = String(limits.step);
    input.value = String(defaults);

    wrapper.append(label, input);
    transformParameters.appendChild(wrapper);
  }
}

// ============================================================
// TRANSFORMATION VECTOR READER
// ============================================================

function readTransformVector(): TransformVector | null {
  const values: number[] = [];

  for (const axis of ['x', 'y', 'z'] as const) {
    const input =
      transformParameters?.querySelector<HTMLInputElement>(
        `[data-axis="${axis}"]`
      );

    if (!input || input.value.trim() === '') {
      return null;
    }

    const value = input.valueAsNumber;

    if (!Number.isFinite(value)) {
      return null;
    }

    values.push(value);
  }

  return {
    x: values[0],
    y: values[1],
    z: values[2]
  };
}

// ============================================================
// REFLECTION VECTOR READER
// ============================================================

function readReflectionVector(): TransformVector | null {
  const values: number[] = [];

  for (const axis of ['x', 'y', 'z'] as const) {
    const input =
      transformParameters?.querySelector<HTMLSelectElement>(
        `[data-axis="${axis}"]`
      );

    if (!input || !['1', '-1'].includes(input.value)) {
      return null;
    }

    values.push(Number(input.value));
  }

  return {
    x: values[0],
    y: values[1],
    z: values[2]
  };
}

// ============================================================
// SHEAR PARAMETER READER
// ============================================================

function readShearParameters(): TransformShear | null {
  const keys = ['xy', 'xz', 'yx', 'yz', 'zx', 'zy'] as const;

  const values = {} as TransformShear;

  for (const key of keys) {
    const input =
      transformParameters?.querySelector<HTMLInputElement>(
        `[data-shear="${key}"]`
      );

    if (!input || input.value.trim() === '') {
      return null;
    }

    const value = input.valueAsNumber;

    if (!Number.isFinite(value)) {
      return null;
    }

    values[key] = value;
  }

  return values;
}

// ============================================================
// TRANSFORMATION PARAMETER FORMATTER
// ============================================================

function formatTransformParameters(
  step: TransformStep
): string {
  if (step.operation === 'shear') {
    const shear = step.parameters.shear;

    if (!shear) return '';

    return [
      `XY ${shear.xy}`,
      `XZ ${shear.xz}`,
      `YX ${shear.yx}`,
      `YZ ${shear.yz}`,
      `ZX ${shear.zx}`,
      `ZY ${shear.zy}`
    ].join(' · ');
  }

  if (step.operation === 'reflection') {
    const reflection = step.parameters.reflection;

    if (!reflection) return '';

    const formatAxis = (value: number) =>
      value === -1 ? 'Reflected' : 'Normal';

    return [
      `X ${formatAxis(reflection.x)}`,
      `Y ${formatAxis(reflection.y)}`,
      `Z ${formatAxis(reflection.z)}`
    ].join(' · ');
  }

  const vector =
    step.parameters.translation ??
    step.parameters.rotation ??
    step.parameters.scaling;

  if (!vector) return '';

  const suffix =
    step.operation === 'rotation' ? '°' : '';

  return (
    `X ${vector.x}${suffix} · ` +
    `Y ${vector.y}${suffix} · ` +
    `Z ${vector.z}${suffix}`
  );
}

// ============================================================
// TRANSFORMATION OPERATION LIST
// ============================================================

function renderTransformMatrix() {
  if (!transformMatrixPanel) return;

  const display = visualizeTransformMatrix(
    transformationEngine.matrix
  );

  transformMatrixPanel.replaceChildren();

  const grid = document.createElement('div');
  grid.className = 'transform-matrix-grid';

  for (const row of display.rows) {
    for (const value of row) {
      const cell = document.createElement('div');
      cell.className = 'transform-matrix-cell';
      cell.textContent = value.toFixed(3);
      grid.appendChild(cell);
    }
  }

  const metadata = document.createElement('div');
  metadata.className = 'transform-matrix-metadata';

  const determinant = document.createElement('span');
  determinant.textContent =
    `Determinant: ${display.determinant.toFixed(3)}`;

  const identity = document.createElement('span');
  identity.textContent = display.isIdentity
    ? 'Identity Matrix'
    : 'Modified Matrix';

  metadata.append(determinant, identity);
  transformMatrixPanel.append(grid, metadata);
}

// ============================================================
// TRANSFORMATION OPERATION LIST
// ============================================================

function renderOperationList() {
  renderTransformMatrix();

  if (!transformList) return;

  transformList.replaceChildren();

  const operations = transformationEngine.operations;

  if (operations.length === 0) {
    const empty = document.createElement('p');

    empty.className = 'transform-empty';
    empty.textContent = 'No operations applied.';

    transformList.appendChild(empty);
    return;
  }

  for (const step of operations) {
    const item = document.createElement('div');

    item.className = 'transform-operation-item';

    if (!step.enabled) {
      item.classList.add('is-disabled');
    }

    // --------------------------------------------------------
    // OPERATION INFORMATION
    // --------------------------------------------------------

    const info = document.createElement('div');

    info.className = 'transform-operation-info';

    const name = document.createElement('strong');

    name.className = 'transform-operation-name';

    name.textContent =
      step.operation.charAt(0).toUpperCase() +
      step.operation.slice(1);

    const detail = document.createElement('span');

    detail.className = 'transform-operation-detail';
    detail.textContent = formatTransformParameters(step);

    info.append(name, detail);

    // --------------------------------------------------------
    // OPERATION ACTIONS
    // --------------------------------------------------------

    const actions = document.createElement('div');

    actions.className = 'transform-operation-actions';

    // ENABLE / DISABLE

    const toggleLabel = document.createElement('label');

    toggleLabel.textContent = 'On';

    const toggle = document.createElement('input');

    toggle.type = 'checkbox';
    toggle.checked = step.enabled;

    toggle.setAttribute(
      'aria-label',
      `Enable ${step.operation}`
    );

    toggle.addEventListener('change', () => {
      const result =
        transformationEngine.setOperationEnabled(
          step.id,
          toggle.checked
        );

      setTransformStatus(
        result.success
          ? `${step.operation} ${
              toggle.checked ? 'enabled' : 'disabled'
            }.`
          : result.error ?? 'Unable to update operation.',
        !result.success
      );

      renderOperationList();
    });

    toggleLabel.prepend(toggle);

    // REMOVE

    const remove = document.createElement('button');

    remove.type = 'button';
    remove.className = 'control-button';
    remove.textContent = 'Remove';

    remove.addEventListener('click', () => {
      const result =
        transformationEngine.removeOperation(step.id);

      setTransformStatus(
        result.success
          ? `${step.operation} removed.`
          : result.error ?? 'Unable to remove operation.',
        !result.success
      );

      renderOperationList();
    });

    actions.append(toggleLabel, remove);

    item.append(info, actions);

    transformList.appendChild(item);
  }
}

// ============================================================
// ADD TRANSFORMATION OPERATION
// ============================================================

function addTransformOperation() {
  const operation =
    transformSelector?.value as TransformOperation | undefined;

  if (!operation) {
    setTransformStatus(
      'Select a valid transformation operation.',
      true
    );

    return;
  }

  const parameters: TransformStep['parameters'] = {};

  if (operation === 'reflection') {
    const reflection = readReflectionVector();

    if (!reflection) {
      setTransformStatus(
        'Select a valid reflection for each axis.',
        true
      );
      return;
    }

    parameters.reflection = reflection;

  } else if (operation === 'shear') {
    const shear = readShearParameters();

    if (!shear) {
      setTransformStatus(
        'Enter valid finite values for all six shear parameters.',
        true
      );
      return;
    }

    parameters.shear = shear;

  } else {
    const vector = readTransformVector();

    if (!vector) {
      setTransformStatus(
        'Enter valid finite values for X, Y and Z.',
        true
      );
      return;
    }

    switch (operation) {
      case 'translation':
        parameters.translation = vector;
        break;

      case 'rotation':
        parameters.rotation = vector;
        break;

      case 'scaling':
        if (
          [vector.x, vector.y, vector.z]
            .some(value => value === 0)
        ) {
          setTransformStatus(
            'Scaling factors must be nonzero.',
            true
          );
          return;
        }

        parameters.scaling = vector;
        break;

      default:
        setTransformStatus(
          'This transformation is not available yet.',
          true
        );
        return;
    }
  }

  // CREATE TRANSFORMATION STEP
  // ----------------------------------------------------------

  const step: TransformStep = {
    id: `transform-${++operationSequence}`,
    operation,
    parameters,
    topologyEffect: 'preserving',
    enabled: true
  };

  const result =
    transformationEngine.addOperation(step);

  if (!result.success) {
    setTransformStatus(
      result.error ?? 'Transformation failed.',
      true
    );

    return;
  }

  setTransformStatus(
    `${operation} applied. ` +
    `${result.appliedOperations} operation(s) active.`
  );

  renderOperationList();
}

// ============================================================
// GEOMETRY UPDATE
// ============================================================

function updateGeometry(
  type: SurfaceType,
  fitCamera = true
) {
  const result = createSurface(
    type,
    currentParameters
  );

  surface.geometry.dispose();
  surface.geometry = result.geometry;

  // Recreate the engine whenever surface geometry changes.
  transformationEngine =
    new TransformationEngine(result.geometry);

  renderOperationList();

  setTransformStatus('Transformation engine ready.');

  if (fitCamera) {
    fitCameraToGeometry(result.geometry);
  }

  if (equation) {
    equation.textContent = result.equation;
  }

  if (description) {
    description.textContent = result.description;
  }

  // ----------------------------------------------------------
  // GEOMETRY INSPECTION
  // ----------------------------------------------------------

  const data = inspectGeometry(
    result.geometry,
    type
  );

  if (stats) {
    stats.textContent =
      `Vertices: ${data.vertices} | ` +
      `Triangles: ${data.triangles} | ` +
      `Mesh edges: ${data.edges}`;
  }

  // ----------------------------------------------------------
  // TOPOLOGY PROPERTIES
  // ----------------------------------------------------------

  if (topologyProperties) {
    const topology = data.topology;

    const rows: [string, string][] = [
      [
        'Euler characteristic',
        `χ = ${topology.eulerCharacteristic}`
      ],
      [
        'Orientability',
        topology.orientable
          ? 'Orientable'
          : 'Non-orientable'
      ],
      [
        'Boundary',
        topology.boundaryComponents === 0
          ? 'Closed · No boundary'
          : `${topology.boundaryComponents} component(s)`
      ],
      [
        topology.genus !== undefined
          ? 'Genus'
          : 'Cross-cap number',
        String(
          topology.genus ??
          topology.crosscapNumber
        )
      ],
      [
        'Classification',
        topology.classification
      ]
    ];

    topologyProperties.replaceChildren();

    for (const [label, value] of rows) {
      const row = document.createElement('div');

      row.className = 'topology-row';

      const labelElement =
        document.createElement('span');

      labelElement.className = 'topology-label';
      labelElement.textContent = label;

      const valueElement =
        document.createElement('strong');

      valueElement.className = 'topology-value';
      valueElement.textContent = value;

      row.append(labelElement, valueElement);

      topologyProperties.appendChild(row);
    }
  }
}

// ============================================================
// SURFACE SELECTOR
// ============================================================

selector?.addEventListener('change', () => {
  currentType = selector.value as SurfaceType;

  currentParameters =
    getDefaultParameters(currentType);

  renderParameterControls();

  updateGeometry(currentType);
});

// ============================================================
// INITIAL UI RENDER
// ============================================================

renderParameterControls();
renderTransformControls();
renderOperationList();

// ============================================================
// TRANSFORMATION EVENT LISTENERS
// ============================================================

transformSelector?.addEventListener(
  'change',
  renderTransformControls
);

addTransformButton?.addEventListener(
  'click',
  addTransformOperation
);

// ============================================================
// RESET TRANSFORMATION
// ============================================================

resetTransformButton?.addEventListener('click', () => {
  const result = transformationEngine.reset();

  setTransformStatus(
    result.success
      ? 'Transform reset. Original geometry restored.'
      : result.error ?? 'Unable to reset transformation.',
    !result.success
  );

  renderOperationList();
});

// ============================================================
// RENDER MODE CONTROLS
// ============================================================

const solidButton =
  document.querySelector<HTMLButtonElement>('#display-solid');

const wireframeButton =
  document.querySelector<HTMLButtonElement>('#display-wireframe');

const gridButton =
  document.querySelector<HTMLButtonElement>('#toggle-grid');

const axesButton =
  document.querySelector<HTMLButtonElement>('#toggle-axes');

function setRenderMode(
  mode: 'solid' | 'wireframe'
) {
  const wireframe = mode === 'wireframe';

  material.wireframe = wireframe;

  solidButton?.classList.toggle(
    'active',
    !wireframe
  );

  wireframeButton?.classList.toggle(
    'active',
    wireframe
  );

  solidButton?.setAttribute(
    'aria-pressed',
    String(!wireframe)
  );

  wireframeButton?.setAttribute(
    'aria-pressed',
    String(wireframe)
  );
}

solidButton?.addEventListener(
  'click',
  () => setRenderMode('solid')
);

wireframeButton?.addEventListener(
  'click',
  () => setRenderMode('wireframe')
);

// ============================================================
// GRID CONTROL
// ============================================================

gridButton?.addEventListener('click', () => {
  grid.visible = !grid.visible;

  gridButton.classList.toggle(
    'active',
    grid.visible
  );

  gridButton.textContent =
    `Grid: ${grid.visible ? 'On' : 'Off'}`;

  gridButton.setAttribute(
    'aria-pressed',
    String(grid.visible)
  );
});

// ============================================================
// AXES CONTROL
// ============================================================

axesButton?.addEventListener('click', () => {
  axes.visible = !axes.visible;

  axesButton.classList.toggle(
    'active',
    axes.visible
  );

  axesButton.textContent =
    `Axes: ${axes.visible ? 'On' : 'Off'}`;

  axesButton.setAttribute(
    'aria-pressed',
    String(axes.visible)
  );
});

// ============================================================
// RESET CAMERA
// ============================================================

document.querySelector('#reset')?.addEventListener(
  'click',
  () => {
    cameraTarget.set(0, 0, 0);

    spherical.set(
      6.5,
      Math.PI / 2.8,
      Math.PI / 4
    );

    surface.rotation.set(0, 0, 0);

    updateCamera();
  }
);

// ============================================================
// POINTER AND CAMERA INTERACTION
// ============================================================

let previousX = 0;
let previousY = 0;
let pinchDistance = 0;

type DragMode = 'orbit' | 'pan' | null;

let dragMode: DragMode = null;

const activePointers =
  new Map<number, { x: number; y: number }>();

renderer.domElement.style.touchAction = 'none';

// ============================================================
// POINTER DISTANCE
// ============================================================

function getPointerDistance(): number {
  const points =
    Array.from(activePointers.values());

  if (points.length < 2) return 0;

  return Math.hypot(
    points[1].x - points[0].x,
    points[1].y - points[0].y
  );
}

// ============================================================
// CAMERA PAN
// ============================================================

function panCamera(
  dx: number,
  dy: number
) {
  const scale = spherical.radius * 0.0015;

  const right =
    new THREE.Vector3().setFromMatrixColumn(
      camera.matrix,
      0
    );

  const up =
    new THREE.Vector3().setFromMatrixColumn(
      camera.matrix,
      1
    );

  cameraTarget.addScaledVector(
    right,
    -dx * scale
  );

  cameraTarget.addScaledVector(
    up,
    dy * scale
  );

  updateCamera();
}

// ============================================================
// POINTER DOWN
// ============================================================

renderer.domElement.addEventListener(
  'pointerdown',
  event => {
    activePointers.set(event.pointerId, {
      x: event.clientX,
      y: event.clientY
    });

    renderer.domElement.setPointerCapture(
      event.pointerId
    );

    if (activePointers.size === 1) {
      previousX = event.clientX;
      previousY = event.clientY;

      dragMode =
        event.button === 2 ||
        event.button === 1 ||
        event.shiftKey
          ? 'pan'
          : 'orbit';
    } else {
      dragMode = null;
      pinchDistance = getPointerDistance();
    }
  }
);

// ============================================================
// POINTER MOVE
// ============================================================

renderer.domElement.addEventListener(
  'pointermove',
  event => {
    if (!activePointers.has(event.pointerId)) {
      return;
    }

    activePointers.set(event.pointerId, {
      x: event.clientX,
      y: event.clientY
    });

    // TWO-FINGER PINCH ZOOM

    if (activePointers.size === 2) {
      const currentDistance =
        getPointerDistance();

      if (
        pinchDistance > 0 &&
        currentDistance > 0
      ) {
        spherical.radius =
          THREE.MathUtils.clamp(
            spherical.radius *
              pinchDistance /
              currentDistance,
            2.5,
            12
          );

        updateCamera();
      }

      pinchDistance = currentDistance;

      return;
    }

    const dx = event.clientX - previousX;
    const dy = event.clientY - previousY;

    // ORBIT

    if (dragMode === 'orbit') {
      spherical.theta -= dx * 0.005;

      spherical.phi =
        THREE.MathUtils.clamp(
          spherical.phi - dy * 0.005,
          0.05,
          Math.PI - 0.05
        );

      updateCamera();
    }

    // PAN

    else if (dragMode === 'pan') {
      panCamera(dx, dy);
    }

    previousX = event.clientX;
    previousY = event.clientY;
  }
);

// ============================================================
// POINTER END
// ============================================================

function endPointer(event: PointerEvent) {
  activePointers.delete(event.pointerId);

  if (activePointers.size === 1) {
    const remaining =
      Array.from(activePointers.values())[0];

    previousX = remaining.x;
    previousY = remaining.y;

    dragMode = 'orbit';
  } else {
    dragMode = null;
    pinchDistance = 0;
  }
}

renderer.domElement.addEventListener(
  'pointerup',
  endPointer
);

renderer.domElement.addEventListener(
  'pointercancel',
  endPointer
);

// ============================================================
// CONTEXT MENU
// ============================================================

renderer.domElement.addEventListener(
  'contextmenu',
  event => {
    event.preventDefault();
  }
);

// ============================================================
// WHEEL ZOOM
// ============================================================

renderer.domElement.addEventListener(
  'wheel',
  event => {
    event.preventDefault();

    spherical.radius =
      THREE.MathUtils.clamp(
        spherical.radius *
          (event.deltaY > 0 ? 1.08 : 0.92),
        2.5,
        12
      );

    updateCamera();
  },
  { passive: false }
);

// ============================================================
// RENDER LOOP
// ============================================================

function animate() {
  requestAnimationFrame(animate);

  renderer.render(
    scene,
    camera
  );
}

// ============================================================
// RESPONSIVE VIEWPORT
// ============================================================

const observer = new ResizeObserver(() => {
  camera.aspect =
    viewport.clientWidth /
    viewport.clientHeight;

  camera.updateProjectionMatrix();

  renderer.setSize(
    viewport.clientWidth,
    viewport.clientHeight
  );
});

observer.observe(viewport);

// ============================================================
// APPLICATION INITIALIZATION
// ============================================================

updateGeometry(currentType);

if (status) {
  status.textContent =
    'WEBGL ACTIVE · GEOMETRY ENGINE READY';

  status.setAttribute(
    'data-state',
    'ready'
  );
}

animate();
