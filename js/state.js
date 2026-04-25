// ─── STATE ─────────────────────────────────────────────────────────────────
const keys = {};
window.addEventListener('keydown', e => { keys[e.key] = true; if(['ArrowUp','ArrowDown',' '].includes(e.key)) e.preventDefault(); });
window.addEventListener('keyup', e => { keys[e.key] = false; });

let carGroup, wheels = [];
let carPos = new THREE.Vector3(0, 0.5, 0);
let carAngle = 0;
let carSpeed = 0;
let carLateralSpeed = 0;
const MAX_SPEED = 0.8;
const ACCEL = 0.018;
const BRAKE = 0.03;
const FRICTION = 0.97;
const TURN_SPEED = 0.032;
let worldGroup;
let roadSegments = []; // { x1,z1,x2,z2,width } for collision/minimap
let spawnPos = new THREE.Vector3(0, 0.5, 0);
