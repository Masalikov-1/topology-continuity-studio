import * as THREE from 'three';

const container = document.querySelector<HTMLDivElement>('#hero-canvas');

if (!container) {
  throw new Error('Hero canvas container not found.');
}

const heroContainer = container;
const width = heroContainer.clientWidth;
const height = heroContainer.clientHeight;

if (!width || !height) {
  throw new Error('Hero canvas container has no measurable area.');
}

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 100);
camera.position.set(0, 0, 5.25);
camera.lookAt(0, 0, 0);

let renderer: THREE.WebGLRenderer | null = null;

try {
  renderer = new THREE.WebGLRenderer({
    alpha: true,
    antialias: true,
    powerPreference: 'low-power'
  });
} catch (error) {
  heroContainer.classList.add('webgl-unavailable');
  console.warn('Living Matter could not initialize WebGL.', error);
}

function initializeScene(activeRenderer: THREE.WebGLRenderer): void {
  activeRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  activeRenderer.setSize(width, height);
  activeRenderer.outputColorSpace = THREE.SRGBColorSpace;
  activeRenderer.toneMapping = THREE.ACESFilmicToneMapping;
  activeRenderer.toneMappingExposure = 1.05;
  activeRenderer.domElement.setAttribute('aria-label', 'Interactive 3D living matter study');
  heroContainer.appendChild(activeRenderer.domElement);

  const form = new THREE.Group();
  form.position.x = 0.42;
  scene.add(form);

  const coreGeometry = new THREE.IcosahedronGeometry(0.76, 0);
  const coreMaterial = new THREE.MeshPhysicalMaterial({
    color: '#9484df',
    metalness: 0.22,
    roughness: 0.3,
    clearcoat: 0.8,
    clearcoatRoughness: 0.16,
    flatShading: true,
    transparent: false
  });
  const core = new THREE.Mesh(coreGeometry, coreMaterial);
  form.add(core);

  const membraneUniforms = {
    uTime: { value: 0 },
    uPointer: { value: new THREE.Vector2() },
    uInteraction: { value: 0 },
    uCrimson: { value: new THREE.Color('#c82f62') },
    uMagenta: { value: new THREE.Color('#e249cc') },
    uViolet: { value: new THREE.Color('#7656dc') },
    uCyan: { value: new THREE.Color('#42d8d5') }
  };

  const membraneGeometry = new THREE.SphereGeometry(1.48, 96, 72);
  const membraneMaterial = new THREE.MeshPhysicalMaterial({
    color: '#ffffff',
    metalness: 0.12,
    roughness: 0.2,
    clearcoat: 1,
    clearcoatRoughness: 0.12,
    iridescence: 0.82,
    iridescenceIOR: 1.38,
    iridescenceThicknessRange: [180, 520],
    transparent: true,
    opacity: 0.48,
    depthWrite: false
  });

  membraneMaterial.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, membraneUniforms);
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uTime;
        uniform vec2 uPointer;
        uniform float uInteraction;
        varying vec3 vLivingDirection;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vec3 livingDirection = normalize(position);
        float slowWave = sin(dot(livingDirection, vec3(3.1, 2.4, 3.6)) + uTime * 0.62);
        float crossWave = sin(dot(livingDirection, vec3(-2.2, 4.1, 1.7)) - uTime * 0.43);
        float fineWave = sin(dot(livingDirection, vec3(5.3, -3.2, 2.8)) + uTime * 0.31);
        float lobeA = pow(max(dot(livingDirection, normalize(vec3(0.78, 0.24, 0.56))), 0.0), 4.0);
        float lobeB = pow(max(dot(livingDirection, normalize(vec3(-0.62, 0.67, 0.38))), 0.0), 5.0);
        float lobeC = pow(max(dot(livingDirection, normalize(vec3(-0.38, -0.46, 0.8))), 0.0), 4.0);
        float flowingFold = sin(atan(livingDirection.y, livingDirection.x) * 3.0 + livingDirection.z * 4.0 + uTime * 0.24);
        vec2 pointerPosition = uPointer * 0.62;
        float pointerFocus = exp(-8.0 * distance(livingDirection.xy, pointerPosition));
        float displacement =
          slowWave * 0.13 + crossWave * 0.085 + fineWave * 0.028 +
          lobeA * 0.26 + lobeB * 0.2 + lobeC * 0.16 + flowingFold * 0.045;
        displacement += sin(uTime * 0.38) * 0.035;
        displacement += pointerFocus * uInteraction * 0.2;
        transformed += livingDirection * displacement;
        float twistAngle = livingDirection.y * 0.42 + slowWave * 0.1 + sin(uTime * 0.2) * 0.06;
        float twistSine = sin(twistAngle);
        float twistCosine = cos(twistAngle);
        transformed.xz = mat2(twistCosine, -twistSine, twistSine, twistCosine) * transformed.xz;
        vLivingDirection = livingDirection;`
      )
      .replace(
        '#include <beginnormal_vertex>',
        `#include <beginnormal_vertex>
        vec3 livingNormalDirection = normalize(normal);
        vec3 waveGradient =
          0.13 * cos(dot(livingNormalDirection, vec3(3.1, 2.4, 3.6)) + uTime * 0.62) * vec3(3.1, 2.4, 3.6) +
          0.085 * cos(dot(livingNormalDirection, vec3(-2.2, 4.1, 1.7)) - uTime * 0.43) * vec3(-2.2, 4.1, 1.7) +
          0.028 * cos(dot(livingNormalDirection, vec3(5.3, -3.2, 2.8)) + uTime * 0.31) * vec3(5.3, -3.2, 2.8);
        vec3 tangentGradient = waveGradient - livingNormalDirection * dot(livingNormalDirection, waveGradient);
        objectNormal = normalize(objectNormal - tangentGradient / 1.48);
        float normalSlowWave = sin(dot(livingNormalDirection, vec3(3.1, 2.4, 3.6)) + uTime * 0.62);
        float normalTwist = livingNormalDirection.y * 0.42 + normalSlowWave * 0.1 + sin(uTime * 0.2) * 0.06;
        objectNormal.xz = mat2(cos(normalTwist), -sin(normalTwist), sin(normalTwist), cos(normalTwist)) * objectNormal.xz;`
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uTime;
        uniform vec3 uCrimson;
        uniform vec3 uMagenta;
        uniform vec3 uViolet;
        uniform vec3 uCyan;
        varying vec3 vLivingDirection;`
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float paletteAxis = dot(vLivingDirection, normalize(vec3(0.22, 0.88, 0.42)));
        float paletteAngle = (paletteAxis * 0.5 + 0.5 + uTime * 0.1) * 6.2831853;
        float phaseStep = 1.5707963;
        float crimsonWeight = pow(max(cos(paletteAngle), 0.0), 2.0);
        float magentaWeight = pow(max(cos(paletteAngle - phaseStep), 0.0), 2.0);
        float violetWeight = pow(max(cos(paletteAngle - phaseStep * 2.0), 0.0), 2.0);
        float cyanWeight = pow(max(cos(paletteAngle - phaseStep * 3.0), 0.0), 2.0);
        vec3 paletteColor =
          (uCrimson * crimsonWeight + uMagenta * magentaWeight +
          uViolet * violetWeight + uCyan * cyanWeight) /
          max(crimsonWeight + magentaWeight + violetWeight + cyanWeight, 0.001);
        diffuseColor.rgb *= paletteColor;`
      );
  };
  membraneMaterial.customProgramCacheKey = () => 'living-matter-membrane-v1';

  const membrane = new THREE.Mesh(membraneGeometry, membraneMaterial);
  membrane.renderOrder = 1;
  form.add(membrane);

  scene.add(new THREE.AmbientLight('#e6eaff', 0.9));

  const cyanLight = new THREE.PointLight('#62eaff', 22);
  cyanLight.position.set(-3, 2, 4);
  scene.add(cyanLight);

  const violetLight = new THREE.PointLight('#a05cff', 24);
  violetLight.position.set(3, -2, 3);
  scene.add(violetLight);

  const keyLight = new THREE.DirectionalLight('#ffffff', 1.35);
  keyLight.position.set(1, 4, 5);
  scene.add(keyLight);

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const pointerTarget = new THREE.Vector2();
  const pointerCurrent = new THREE.Vector2();
  let interactionTarget = 0;
  let interactionCurrent = 0;
  let frameId = 0;
  let disposed = false;
  let lastFrameTime = 0;

  function updatePointer(event: PointerEvent): void {
    const bounds = heroContainer.getBoundingClientRect();
    pointerTarget.set(
      THREE.MathUtils.clamp(((event.clientX - bounds.left) / bounds.width) * 2 - 1, -1, 1),
      THREE.MathUtils.clamp(1 - ((event.clientY - bounds.top) / bounds.height) * 2, -1, 1)
    );
    interactionTarget = 1;
  }

  function releasePointer(): void {
    interactionTarget = 0;
  }

  function resize(): void {
    const nextWidth = heroContainer.clientWidth;
    const nextHeight = heroContainer.clientHeight;

    if (!nextWidth || !nextHeight) return;

    camera.aspect = nextWidth / nextHeight;
    camera.updateProjectionMatrix();
    activeRenderer.setSize(nextWidth, nextHeight);
  }

  function animate(now: number): void {
    if (disposed) return;
    frameId = window.requestAnimationFrame(animate);

    const delta = lastFrameTime ? Math.min((now - lastFrameTime) / 1000, 0.05) : 0;
    lastFrameTime = now;
    const smoothing = 1 - Math.exp(-delta * 3.5);

    pointerCurrent.lerp(pointerTarget, smoothing);
    interactionCurrent += (interactionTarget - interactionCurrent) * smoothing;
    membraneUniforms.uPointer.value.copy(pointerCurrent);
    membraneUniforms.uInteraction.value = interactionCurrent;

    if (!reducedMotion.matches) {
      membraneUniforms.uTime.value += delta;
      form.rotation.y += delta * 0.12;
      form.rotation.x = Math.sin(membraneUniforms.uTime.value * 0.18) * 0.1;
      form.rotation.z = Math.sin(membraneUniforms.uTime.value * 0.12) * 0.045;
      form.rotation.y += pointerCurrent.x * delta * 0.12;
      form.rotation.x += pointerCurrent.y * delta * 0.08;
    }

    activeRenderer.render(scene, camera);
  }

  heroContainer.addEventListener('pointermove', updatePointer);
  heroContainer.addEventListener('pointerleave', releasePointer);
  heroContainer.addEventListener('pointercancel', releasePointer);
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(heroContainer);

  function cleanup(): void {
    if (disposed) return;
    disposed = true;
    window.cancelAnimationFrame(frameId);
    resizeObserver.disconnect();
    heroContainer.removeEventListener('pointermove', updatePointer);
    heroContainer.removeEventListener('pointerleave', releasePointer);
    heroContainer.removeEventListener('pointercancel', releasePointer);
    coreGeometry.dispose();
    coreMaterial.dispose();
    membraneGeometry.dispose();
    membraneMaterial.dispose();
    activeRenderer.dispose();
    activeRenderer.domElement.remove();
    window.removeEventListener('pagehide', cleanup);
  }

  window.addEventListener('pagehide', cleanup, { once: true });
  frameId = window.requestAnimationFrame(animate);
}

if (renderer) {
  initializeScene(renderer);
}
