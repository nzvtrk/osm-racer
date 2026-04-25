// ─── CAR ───────────────────────────────────────────────────────────────────
function buildCar() {
  if (carGroup) scene.remove(carGroup);
  wheels = [];
  carGroup = new THREE.Group();

  // Body
  const bodyGeo = new THREE.BoxGeometry(1.8, 0.7, 4);
  const body = new THREE.Mesh(bodyGeo, carBodyMat);
  body.position.y = 0.35;
  body.castShadow = true;
  carGroup.add(body);

  // Cabin
  const cabinGeo = new THREE.BoxGeometry(1.5, 0.6, 2.2);
  const cabin = new THREE.Mesh(cabinGeo, carBodyMat);
  cabin.position.set(0, 0.95, -0.1);
  cabin.castShadow = true;
  carGroup.add(cabin);

  // Windshield
  const windGeo = new THREE.BoxGeometry(1.4, 0.5, 0.1);
  const wind = new THREE.Mesh(windGeo, carGlassMat);
  wind.position.set(0, 0.95, 1.0);
  carGroup.add(wind);

  // Wheels
  const wPos = [
    [0.95, 0.28, 1.3], [-0.95, 0.28, 1.3],
    [0.95, 0.28, -1.3], [-0.95, 0.28, -1.3]
  ];
  wPos.forEach((p, i) => {
    const wg = new THREE.Group();
    const tireGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.22, 12);
    const tire = new THREE.Mesh(tireGeo, wheelMat);
    tire.rotation.z = Math.PI / 2;
    const rimGeo = new THREE.CylinderGeometry(0.16, 0.16, 0.24, 8);
    const rim = new THREE.Mesh(rimGeo, rimMat);
    rim.rotation.z = Math.PI / 2;
    wg.add(tire); wg.add(rim);
    wg.position.set(...p);
    wg.castShadow = true;
    carGroup.add(wg);
    wheels.push(wg);
  });

  // Headlights glow
  const hlGeo = new THREE.BoxGeometry(0.3, 0.15, 0.05);
  const hlMat = new THREE.MeshBasicMaterial({ color: 0xffffaa });
  [-0.6, 0.6].forEach(x => {
    const hl = new THREE.Mesh(hlGeo, hlMat);
    hl.position.set(x, 0.4, 2.0);
    carGroup.add(hl);
    const light = new THREE.PointLight(0xffffaa, 0.8, 20);
    light.position.set(x, 0.5, 2.5);
    carGroup.add(light);
  });

  // Taillights
  const tlMat = new THREE.MeshBasicMaterial({ color: 0xff2200 });
  [-0.6, 0.6].forEach(x => {
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.12, 0.05), tlMat);
    tl.position.set(x, 0.4, -2.0);
    carGroup.add(tl);
  });

  carGroup.castShadow = true;
  scene.add(carGroup);
}

// ─── CAR UPDATE ────────────────────────────────────────────────────────────
function updateCarTransform() {
  if (!carGroup) return;
  carGroup.position.copy(carPos);
  carGroup.rotation.y = carAngle;
  // Wheel spin
  const spinAngle = carSpeed * 5;
  wheels.forEach((w, i) => {
    w.rotation.x += spinAngle;
  });
}

function updateCar(dt) {
  const forward = keys['ArrowUp'] || keys['w'] || keys['W'];
  const back = keys['ArrowDown'] || keys['s'] || keys['S'];
  const left = keys['ArrowLeft'] || keys['a'] || keys['A'];
  const right = keys['ArrowRight'] || keys['d'] || keys['D'];
  const reset = keys['r'] || keys['R'];

  if (reset) {
    carPos.copy(spawnPos);
    carAngle = 0; carSpeed = 0;
  }

  if (forward) carSpeed = Math.min(carSpeed + ACCEL, MAX_SPEED);
  else if (back) carSpeed = Math.max(carSpeed - BRAKE, -MAX_SPEED * 0.5);
  else carSpeed *= FRICTION;

  if (Math.abs(carSpeed) > 0.005) {
    const turn = TURN_SPEED * (carSpeed > 0 ? 1 : -1) * Math.sign(carSpeed);
    if (left) carAngle += turn;
    if (right) carAngle -= turn;
  }

  const dx = Math.sin(carAngle) * carSpeed;
  const dz = Math.cos(carAngle) * carSpeed;
  carPos.x += dx;
  carPos.z += dz;
  carPos.y = 0.5;

  // Camera follow
  const camDist = 12;
  const camHeight = 5;
  const targetCamX = carPos.x - Math.sin(carAngle) * camDist;
  const targetCamZ = carPos.z - Math.cos(carAngle) * camDist;
  camera.position.x += (targetCamX - camera.position.x) * 0.08;
  camera.position.y += (carPos.y + camHeight - camera.position.y) * 0.08;
  camera.position.z += (targetCamZ - camera.position.z) * 0.08;
  camera.lookAt(carPos.x, carPos.y + 0.5, carPos.z);

  updateCarTransform();

  // HUD
  const kmh = Math.abs(Math.round(carSpeed * 220));
  document.getElementById('hud-speed').textContent = kmh;
  document.getElementById('hud-gear').textContent = kmh < 30 ? '1' : kmh < 60 ? '2' : kmh < 100 ? '3' : kmh < 140 ? '4' : '5';
  document.getElementById('speedfill').style.height = (kmh / 180 * 100) + '%';
  const street = getCurrentStreet();
  const streetEl = document.getElementById('street-name');
  streetEl.textContent = street || '';
  streetEl.style.opacity = street ? '1' : '0';
}
