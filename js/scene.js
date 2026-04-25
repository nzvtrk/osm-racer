// ─── SCENE SETUP ───────────────────────────────────────────────────────────
const canvas = document.getElementById('canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x1a1410);
scene.fog = new THREE.Fog(0x1a1410, 80, 300);

const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.1, 600);

function resize() {
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
resize();
window.addEventListener('resize', resize);

// ─── LIGHTING ──────────────────────────────────────────────────────────────
const ambient = new THREE.AmbientLight(0x4a3828, 1.0);
scene.add(ambient);

const sun = new THREE.DirectionalLight(0xffeedd, 1.2);
sun.position.set(50, 100, 50);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.near = 1;
sun.shadow.camera.far = 400;
sun.shadow.camera.left = -200;
sun.shadow.camera.right = 200;
sun.shadow.camera.top = 200;
sun.shadow.camera.bottom = -200;
scene.add(sun);

// Streetlight glow
const hemi = new THREE.HemisphereLight(0x6a5040, 0x2a2010, 0.4);
scene.add(hemi);

// ─── MATERIALS ─────────────────────────────────────────────────────────────
const roadMat = new THREE.MeshLambertMaterial({ color: 0x1a1a2e });
const sidewalkMat = new THREE.MeshLambertMaterial({ color: 0x252535 });
// Armenian tuff stone palette — warm pink/beige/cream tones
const buildingMats = [
  new THREE.MeshLambertMaterial({ color: 0xc8a882 }), // warm beige tuff
  new THREE.MeshLambertMaterial({ color: 0xd4a882 }), // salmon-pink tuff
  new THREE.MeshLambertMaterial({ color: 0xbfa070 }), // darker ochre tuff
  new THREE.MeshLambertMaterial({ color: 0xcdb08a }), // light honey tuff
  new THREE.MeshLambertMaterial({ color: 0xe0c09a }), // pale cream tuff
];
const roofMat = new THREE.MeshLambertMaterial({ color: 0x8a7060 }); // dark warm grey roof
const groundMat = new THREE.MeshLambertMaterial({ color: 0x4a4035 }); // warm asphalt
const carBodyMat = new THREE.MeshLambertMaterial({ color: 0xff3300 });
const carGlassMat = new THREE.MeshLambertMaterial({ color: 0x88ccff, transparent: true, opacity: 0.6 });
const wheelMat = new THREE.MeshLambertMaterial({ color: 0x111111 });
const rimMat = new THREE.MeshLambertMaterial({ color: 0xcccccc });
