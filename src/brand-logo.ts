/// <reference types="vite/client" />
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const container = document.querySelector<HTMLDivElement>('#brand-logo');

if (container) {
  const scene = new THREE.Scene();

  const camera = new THREE.PerspectiveCamera(
    32,
    1,
    0.01,
    100
  );

  const renderer = new THREE.WebGLRenderer({
    alpha: true,
    antialias: true
  });

  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;

  container.appendChild(renderer.domElement);

  scene.add(new THREE.AmbientLight('#ffffff', 2));

  const keyLight = new THREE.DirectionalLight('#ffffff', 3);
  keyLight.position.set(3, 4, 5);
  scene.add(keyLight);

  const fillLight = new THREE.PointLight('#7b72ff', 12);
  fillLight.position.set(-3, 1, 3);
  scene.add(fillLight);

  const loader = new GLTFLoader();

  loader.load(
    `${import.meta.env.BASE_URL}models/topology-logo.glb`,
    (gltf) => {
      const model = gltf.scene;

      const bounds = new THREE.Box3().setFromObject(model);
      const center = bounds.getCenter(new THREE.Vector3());
      const size = bounds.getSize(new THREE.Vector3());

      model.position.sub(center);
      scene.add(model);

      const maxDimension = Math.max(size.x, size.y, size.z);
      const distance =
        (maxDimension / 2) /
        Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) *
        1.25;

      camera.position.set(0, 0, distance);
      camera.lookAt(0, 0, 0);

      const renderLogo = () => {
        const width = container.clientWidth;
        const height = container.clientHeight;

        if (!width || !height) return;

        camera.aspect = width / height;
        camera.updateProjectionMatrix();
        renderer.setSize(width, height);
        renderer.render(scene, camera);
      };

      const resizeObserver = new ResizeObserver(renderLogo);
      resizeObserver.observe(container);

      renderLogo();
    },
    undefined,
    (error) => {
      console.error('Topology logo failed to load:', error);
    }
  );
}
