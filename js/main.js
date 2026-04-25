// ─── LOAD FLOW ─────────────────────────────────────────────────────────────
function setLoad(pct, msg) {
  document.getElementById('loadbar').style.width = pct + '%';
  document.getElementById('load-status').textContent = msg;
}

async function loadLocation(query) {
  const loading = document.getElementById('loading');
  const errEl = document.getElementById('error-msg');
  errEl.style.display = 'none';
  loading.style.display = 'flex';
  setLoad(5, 'GEOCODING...');
  try {
    const { lat, lon } = await geocode(query);
    setLoad(20, `FOUND: ${lat.toFixed(4)}, ${lon.toFixed(4)}`);
    const data = await fetchOSM(lat, lon);
    setLoad(70, 'BUILDING WORLD...');
    buildWorld(data, lat, lon);
    carPos.copy(spawnPos);
    carAngle = 0;
    carSpeed = 0;
    buildCar();
    updateCarTransform();
    setTimeout(() => { loading.style.display = 'none'; }, 500);
  } catch(e) {
    loading.style.display = 'none';
    errEl.textContent = '⚠ ' + e.message;
    errEl.style.display = 'block';
    setTimeout(() => { errEl.style.display = 'none'; }, 3000);
  }
}

// ─── ANIMATE ───────────────────────────────────────────────────────────────
let lastTime = 0;
let minimapTick = 0;
function animate(t) {
  requestAnimationFrame(animate);
  const dt = Math.min((t - lastTime) / 16.67, 3);
  lastTime = t;
  if (carGroup) updateCar(dt);
  minimapTick++;
  if (minimapTick % 10 === 0) drawMinimap();
  renderer.render(scene, camera);
}
requestAnimationFrame(animate);

// ─── INPUT ─────────────────────────────────────────────────────────────────
document.getElementById('loc-btn').addEventListener('click', () => {
  loadLocation(document.getElementById('loc-input').value.trim());
});
document.getElementById('loc-input').addEventListener('keydown', e => {
  if (e.key === 'Enter') loadLocation(e.target.value.trim());
});

// ─── INIT ──────────────────────────────────────────────────────────────────
loadLocation('Republic Square, Yerevan');
