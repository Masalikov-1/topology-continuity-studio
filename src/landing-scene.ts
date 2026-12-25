import * as THREE from 'three';
import { createSurface } from './geometry/SurfaceFactory';

const container = document.querySelector<HTMLDivElement>('#hero-canvas');

if (!container) {
  throw new Error('Hero canvas container not found.');
}

const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(
  38,
  container.clientWidth / container.clientHeight,
  0.1,
  100
);

const geometry = createSurface('mobius').geometry;
geometry.computeBoundingSphere();

const radius = geometry.boundingSphere?.radius ?? 2;
const distance = (radius / Math.sin(THREE.MathUtils.degToRad(camera.fov / 2))) * 1.35;

camera.position.set(0, 0, distance);
camera.lookAt(0, 0, 0);

const renderer = new THREE.WebGLRenderer({
  alpha: true,
  antialias: true
});

renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
renderer.setSize(container.clientWidth, container.clientHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;

container.appendChild(renderer.domElement);

const material = new THREE.MeshPhysicalMaterial({
  color: '#c5baff',
  metalness: 0.22,
  roughness: 0.16,
  clearcoat: 1,
  clearcoatRoughness: 0.08,
  iridescence: 1,
  iridescenceIOR: 1.8,
  iridescenceThicknessRange: [100, 700],
  side: THREE.DoubleSide,
  transparent: true,
  opacity: 0.96
});

const surface = new THREE.Mesh(geometry, material);
surface.position.x = 0.7;
scene.add(surface);

scene.add(new THREE.AmbientLight('#e6e4ff', 2.1));

const cyanLight = new THREE.PointLight('#62eaff', 48);
cyanLight.position.set(-3, 2, 4);
scene.add(cyanLight);

const violetLight = new THREE.PointLight('#9870ff', 55);
violetLight.position.set(3, -2, 3);
scene.add(violetLight);

const whiteLight = new THREE.DirectionalLight('#ffffff', 2.2);
whiteLight.position.set(1, 4, 5);
scene.add(whiteLight);

const reducedMotion = window.matchMedia(
  '(prefers-reduced-motion: reduce)'
).matches;

const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);

  const elapsed = clock.getElapsedTime();

  if (!reducedMotion) {
    surface.rotation.y = elapsed * 0.12;
    surface.rotation.x = Math.sin(elapsed * 0.18) * 0.12;
    surface.rotation.z = Math.sin(elapsed * 0.12) * 0.06;
  }

  renderer.render(scene, camera);
}

const resizeObserver = new ResizeObserver(() => {
  const width = container.clientWidth;
  const height = container.clientHeight;

  if (!width || !height) return;

  camera.aspect = width / height;
  camera.updateProjectionMatrix();

  renderer.setSize(width, height);
});

resizeObserver.observe(container);

animate();
