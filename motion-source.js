import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import Lenis from 'lenis';
import cursorAsset from './model/cursor.glb';
import { vertexShader, fragmentShader } from './cursor-shader.js';

const viewport = document.getElementById('main-scroll');
const content = document.querySelector('.page-flow');
const canvas = document.getElementById('model-canvas');
const root = document.documentElement;
const footer = document.getElementById('contact');
const narrative = document.getElementById('narrative-track');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');

const lenis = new Lenis({
  wrapper: viewport,
  content,
  autoRaf: true,
  smoothWheel: !reduceMotion.matches,
  syncTouch: !reduceMotion.matches,
  anchors: true,
  lerp: 0.1,
  wheelMultiplier: 1
});
window.portfolioLenis = lenis;

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setClearColor(0x000000, 0);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
const scene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.add(new THREE.AmbientLight(0x8196ff, 1.25));
const key = new THREE.DirectionalLight(0xffffff, 3.2);
key.position.set(-300, 500, 700);
scene.add(key);
const rim = new THREE.DirectionalLight(0x5365ff, 2.5);
rim.position.set(400, -180, -260);
scene.add(rim);

let camera;
let heroPainted = false;
canvas.addEventListener('webglcontextlost', () => {
  heroPainted = false;
  root.classList.remove('hero-model-ready');
});
const pointer = { x: 0, y: 0, inside: false };
window.addEventListener('pointermove', e => {
  pointer.x = (e.clientX / Math.max(1, innerWidth) - 0.5) * 2;
  pointer.y = (e.clientY / Math.max(1, innerHeight) - 0.5) * 2;
  pointer.inside = e.pointerType !== 'touch';
}, { passive: true });
document.documentElement.addEventListener('pointerleave', () => { pointer.inside = false; });
window.addEventListener('blur', () => { pointer.inside = false; });

const models = {};
window.portfolioThreeReady = { hello: false, taste: false };
const loader = new GLTFLoader();
const transitionScene = new THREE.Scene();
const transitionCamera = new THREE.PerspectiveCamera(75, 1, 0.1, 5000);
transitionCamera.position.z = 32;
const transitionLookAt = new THREE.Vector3();
const lightRay = new THREE.Raycaster();
const lightPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
const lightHit = new THREE.Vector3();
const lightPointer = new THREE.Vector2();
const lightRestAngle = Math.atan2(9, 4);
let lightAngle = lightRestAngle;
const cursorPivot = new THREE.Group();
const cursorSpin = new THREE.Group();
const cursorMount = new THREE.Group();
cursorPivot.rotation.z = Math.PI / 4;
cursorMount.rotation.z = -Math.PI / 4;
cursorPivot.add(cursorSpin);
cursorSpin.add(cursorMount);
transitionScene.add(cursorPivot);

const cursorUniforms = {
  iResolution: { value: new THREE.Vector3(1, 1, 1) },
  iTime: { value: 0 },
  uScrollDuration: { value: 2 },
  uOpacity: { value: 1 },
  uAccentColor: { value: new THREE.Color('#009dff') },
  uStripeColorA: { value: new THREE.Color('#009dff') },
  uStripeColorB: { value: new THREE.Color('#64c3ff') },
  uStripeReveal: { value: 0 },
  uLight: { value: new THREE.Vector3(4, 9, 0.5) },
  uShininess: { value: 100 },
  uDiffuseness: { value: 0.05 },
  uSpecularStrength: { value: 1.2 },
  uFresnelPower: { value: 3 },
  uFresnelStrength: { value: 0.72 },
  uFresnelSideDir: { value: new THREE.Vector3(-1, 1, -1) }
};
const transitionMaterial = new THREE.ShaderMaterial({
  vertexShader,
  fragmentShader,
  uniforms: cursorUniforms,
  transparent: true,
  depthWrite: false,
  toneMapped: false
});

let transitionCursor;
let cursorRadius = 1;
let cursorScale;
let previousFrame;
loader.load(cursorAsset, ({ scene: asset }) => {
  asset.updateMatrixWorld(true);
  const original = asset.getObjectByProperty('isMesh', true);
  if (!original) return;
  const geometry = original.geometry.clone().applyMatrix4(original.matrixWorld);
  geometry.center();
  geometry.computeBoundingSphere();
  cursorRadius = geometry.boundingSphere.radius;
  transitionCursor = new THREE.Mesh(geometry, transitionMaterial);
  transitionCursor.frustumCulled = false;
  cursorMount.add(transitionCursor);
  renderer.compile(transitionScene, transitionCamera);
  window.portfolioThreeReady.transition = true;
}, undefined, error => console.warn('Scroll cursor model failed to load', error));

function renderTransition(now, scroll, width, height) {
  if (!transitionCursor || reduceMotion.matches) return;
  const top = narrative.offsetTop - scroll;
  const sectionHeight = narrative.offsetHeight;
  const bottom = top + sectionHeight;
  const margin = 120;
  if (top > height + 480 || bottom < -height * 0.15) {
    cursorScale = undefined;
    return;
  }
  const dt = Math.min((now - (previousFrame || now)) / 1000, 0.05);
  const middle = height / 2;
  const shrinkEnd = middle + margin - sectionHeight;
  const shrinkStart = Math.min(height, shrinkEnd + height);
  const shrink = 1 - THREE.MathUtils.smoothstep(top, shrinkEnd, shrinkStart);
  const growth = THREE.MathUtils.smoothstep((middle - top - margin) / height, 0, 1);
  const desktop = width >= 1024;
  const pan = desktop && pointer.inside ? 1.4 : 0;
  const lag = desktop && pointer.inside ? 0.18 : 0.05;
  transitionCamera.position.x = THREE.MathUtils.lerp(transitionCamera.position.x, -pointer.x * pan, lag);
  transitionCamera.position.y = THREE.MathUtils.lerp(transitionCamera.position.y, -pointer.y * pan * 0.6, lag);
  const footerDistance = THREE.MathUtils.clamp((footer.offsetTop - scroll) / height, 0, 1);
  transitionCamera.position.z = THREE.MathUtils.lerp(24, 32, footerDistance);
  transitionLookAt.set(-transitionCamera.position.x * 0.12, -transitionCamera.position.y * 0.12, 0);
  transitionCamera.lookAt(transitionLookAt);
  transitionCamera.updateMatrixWorld();
  const worldHeight = 2 * transitionCamera.position.length() * Math.tan(THREE.MathUtils.degToRad(transitionCamera.fov) / 2);
  const screenY = shrink === 0 ? Math.max(middle, top + margin)
    : shrink < 1 ? middle : Math.min(middle, bottom - margin);
  cursorPivot.position.y = (0.5 - screenY / height) * worldHeight;
  const rest = 0.1;
  const peak = Math.hypot(worldHeight * width / height, worldHeight) * 1.64 / cursorRadius;
  const target = THREE.MathUtils.lerp(THREE.MathUtils.lerp(rest, peak, growth), rest, shrink);
  cursorScale = cursorScale === undefined ? target : THREE.MathUtils.damp(cursorScale, target, 32, dt);
  transitionCursor.scale.setScalar(cursorScale);
  const reveal = THREE.MathUtils.clamp((cursorScale - rest) / (peak - rest), 0, 1);
  cursorSpin.rotation.y = Math.PI * (shrink > 0
    ? 1 + THREE.MathUtils.clamp((shrink - 0.6) / 0.4, 0, 1)
    : Math.min(reveal / 0.4, 1));
  const dpr = renderer.getPixelRatio();
  cursorUniforms.iResolution.value.set(width * dpr, height * dpr, 1);
  // The reference maps the warp shader over eight viewports.
  cursorUniforms.iTime.value = 2 * THREE.MathUtils.clamp((height - top) / (height * 9), 0, 1);
  cursorUniforms.uStripeReveal.value = reveal;
  cursorUniforms.uOpacity.value = 1;
  let targetAngle = lightRestAngle;
  if (desktop && pointer.inside) {
    lightPointer.set(pointer.x, -pointer.y);
    lightRay.setFromCamera(lightPointer, transitionCamera);
    if (lightRay.ray.intersectPlane(lightPlane, lightHit) && Math.hypot(lightHit.x, lightHit.y) > 1e-3) {
      targetAngle = Math.atan2(-lightHit.y, -lightHit.x);
    }
  }
  const turn = targetAngle - lightAngle;
  lightAngle += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-6 * dt));
  const lightRadius = Math.hypot(4, 9);
  cursorUniforms.uLight.value.set(lightRadius * Math.cos(lightAngle), lightRadius * Math.sin(lightAngle), 0.5);
  renderer.autoClear = false;
  renderer.clearDepth();
  renderer.render(transitionScene, transitionCamera);
  renderer.autoClear = true;
}

function material() {
  return new THREE.MeshPhysicalMaterial({
    color: 0x091377,
    metalness: 0.2,
    roughness: 0.19,
    clearcoat: 1,
    clearcoatRoughness: 0.06,
    envMapIntensity: 1.25,
    transparent: true,
    side: THREE.DoubleSide
  });
}

function loadModel(name, url) {
  loader.load(url, gltf => {
    const object = gltf.scene;
    const box = new THREE.Box3().setFromObject(object);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    object.position.sub(center);
    const group = new THREE.Group();
    group.add(object);
    const mats = [];
    object.traverse(node => {
      if (node.isMesh) {
        node.material = material();
        mats.push(node.material);
      }
    });
    scene.add(group);
    models[name] = { group, size, mats };
    window.portfolioThreeReady[name] = true;
    resize();
  }, undefined, error => console.warn('Model failed to load', url, error));
}

function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  transitionCamera.aspect = w / h;
  const horizontalFov = THREE.MathUtils.degToRad(w >= 1024 ? 60 : 38);
  transitionCamera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(horizontalFov / 2) / transitionCamera.aspect));
  transitionCamera.updateProjectionMatrix();
  camera = new THREE.OrthographicCamera(-w / 2, w / 2, h / 2, -h / 2, 1, 5000);
  camera.position.z = 1500;
  camera.lookAt(0, 0, 0);
  camera.updateProjectionMatrix();
  for (const [name, model] of Object.entries(models)) {
    const width = name === 'cursor'
      ? Math.min(w * 0.12, 120)
      : Math.min(w * (w < 1024 ? 0.82 : name === 'hello' ? 0.55 : 0.62), 860);
    const height = name === 'taste' ? h * 0.67 : Infinity;
    model.group.scale.setScalar(Math.min(width / model.size.x, height / model.size.y));
  }
}
window.addEventListener('resize', resize);
resize();
if (location.protocol !== 'file:') {
  loadModel('hello', './model/hello.gltf');
  const footerObserver = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    footerObserver.disconnect();
    loadModel('taste', './model/cnt.gltf');
  }, { root: viewport, rootMargin: '900px 0px' });
  footerObserver.observe(footer);
}
loadModel('cursor', cursorAsset);

function frame(now) {
  const h = innerHeight;
  const scroll = viewport.scrollTop;
  const exit = THREE.MathUtils.clamp(scroll / (h * 0.84), 0, 1);
  const heroFade = 1 - THREE.MathUtils.smoothstep(exit, 0.24, 1);
  const footerEntry = (scroll + h - footer.offsetTop) / h;
  const footerFade = THREE.MathUtils.smoothstep(footerEntry, 0.38, 0.96);
  const footerTravel = reduceMotion.matches ? 0 : 1 - footerFade;
  for (const [name, model] of Object.entries(models)) {
    const isHero = name !== 'taste';
    const opacity = isHero ? heroFade : footerFade * 0.9;
    model.group.visible = opacity > 0.01;
    for (const mat of model.mats) mat.opacity = opacity;
    const cursor = name === 'cursor';
    const travel = isHero && !reduceMotion.matches ? exit : 0;
    const driftX = reduceMotion.matches ? 0 : pointer.x * 14;
    const driftY = reduceMotion.matches ? 0 : pointer.y * 10;
    model.group.position.x = (cursor ? 0.34 : 0) * innerWidth + driftX;
    const footerOffset = isHero || reduceMotion.matches ? 0 : Math.max(0, footer.offsetTop - scroll) * 0.65;
    model.group.position.y = (cursor ? -0.18 : isHero ? 0.01 : 0) * h + travel * h * 0.48 - driftY - footerOffset;
    model.group.rotation.x = driftY * -0.004 + (isHero ? travel * 0.28 : footerTravel * 0.95);
    model.group.rotation.y = driftX * 0.004 - (isHero ? travel * 0.72 : footerTravel * 0.42);
    model.group.rotation.z = (cursor ? Math.PI / 4 : -0.035) - travel * 0.15;
  }
  renderer.render(scene, camera);
  if (!heroPainted && models.hello?.group.visible && !renderer.getContext().isContextLost()) {
    heroPainted = true;
    root.classList.add('hero-model-ready');
  }
  renderTransition(now, scroll, innerWidth, h);
  previousFrame = now;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
