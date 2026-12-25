import * as THREE from 'three';
import './styles/main.css';

const viewport = document.querySelector<HTMLDivElement>('#viewport');
const status = document.querySelector<HTMLDivElement>('#render-status');

if (!viewport) throw new Error('Viewport not found');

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

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(viewport.clientWidth, viewport.clientHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;

viewport.appendChild(renderer.domElement);

scene.add(new THREE.AmbientLight('#b8b5ff', 1.8));

const light = new THREE.PointLight('#70eaff', 35);
light.position.set(3, 4, 4);
scene.add(light);

const violet = new THREE.PointLight('#a66cff', 30);
violet.position.set(-4, -2, 2);
scene.add(violet);

const geometry = new THREE.TorusKnotGeometry(1.25, 0.38, 220, 32, 2, 3);

const material = new THREE.MeshPhysicalMaterial({
  color: '#b7a6ff',
  metalness: 0.45,
  roughness: 0.19,
  clearcoat: 1,
  iridescence: 1,
  iridescenceIOR: 1.8,
  iridescenceThicknessRange: [100, 700]
});

const surface = new THREE.Mesh(geometry, material);
scene.add(surface);

const grid = new THREE.GridHelper(12, 24, '#5b5487', '#302d50');
grid.position.y = -1.8;
scene.add(grid);

let dragging = false;
let previousX = 0;
let previousY = 0;
let rotationX = 0;
let rotationY = 0;

renderer.domElement.addEventListener('pointerdown', (event) => {
  dragging = true;
  previousX = event.clientX;
  previousY = event.clientY;
  renderer.domElement.setPointerCapture(event.pointerId);
});

renderer.domElement.addEventListener('pointermove', (event) => {
  if (!dragging) return;

  rotationY += (event.clientX - previousX) * 0.008;
  rotationX += (event.clientY - previousY) * 0.008;

  previousX = event.clientX;
  previousY = event.clientY;
});

renderer.domElement.addEventListener('pointerup', () => {
  dragging = false;
});

renderer.domElement.addEventListener('pointercancel', () => {
  dragging = false;
});

renderer.domElement.addEventListener('wheel', (event) => {
  event.preventDefault();
  camera.position.multiplyScalar(event.deltaY > 0 ? 1.08 : 0.92);
  camera.position.clampLength(2.5, 12);
}, { passive: false });

document.querySelector('#wireframe')?.addEventListener('click', () => {
  material.wireframe = !material.wireframe;
});

document.querySelector('#reset')?.addEventListener('click', () => {
  rotationX = 0;
  rotationY = 0;
  camera.position.set(4, 3, 5);
  camera.lookAt(0, 0, 0);
});

const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);

  if (!dragging) rotationY += 0.0015;

  surface.rotation.x = rotationX;
  surface.rotation.y = rotationY;

  renderer.render(scene, camera);
}

const observer = new ResizeObserver(() => {
  camera.aspect = viewport.clientWidth / viewport.clientHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(viewport.clientWidth, viewport.clientHeight);
});

observer.observe(viewport);

if (status) status.textContent = 'WEBGL RENDERER READY';

animate();
