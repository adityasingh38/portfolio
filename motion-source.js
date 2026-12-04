import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import Lenis from 'lenis';

const viewport = document.getElementById('main-scroll');
const content = document.querySelector('.page-flow');
const canvas = document.getElementById('model-canvas');
const footer = document.getElementById('contact');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');

const lenis = new Lenis({
  wrapper: viewport,
  content,
  autoRaf: true,
  smoothWheel: !reduceMotion.matches,
  syncTouch: !reduceMotion.matches,
  lerp: 0.1,
  wheelMultiplier: 0.72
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
const pointer = { x: 0, y: 0 };
window.addEventListener('pointermove', e => {
  pointer.x = (e.clientX / Math.max(1, innerWidth) - 0.5) * 2;
  pointer.y = (e.clientY / Math.max(1, innerHeight) - 0.5) * 2;
}, { passive: true });

const models = {};
window.portfolioThreeReady = { hello: false, taste: false };
const loader = new GLTFLoader();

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
  loadModel('taste', './model/cnt.gltf');
  loadModel('cursor', './model/cursor.glb');
}

function frame() {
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
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
