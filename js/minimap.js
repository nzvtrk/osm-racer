// ─── STREET DETECTION ──────────────────────────────────────────────────────
function distToSegment(px, pz, x1, z1, x2, z2) {
  const dx = x2 - x1, dz = z2 - z1;
  const lenSq = dx * dx + dz * dz;
  if (lenSq === 0) return Math.hypot(px - x1, pz - z1);
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (pz - z1) * dz) / lenSq));
  return Math.hypot(px - (x1 + t * dx), pz - (z1 + t * dz));
}

function getCurrentStreet() {
  let best = null, bestDist = Infinity;
  for (const seg of roadSegments) {
    if (!seg.name) continue;
    const d = distToSegment(carPos.x, carPos.z, seg.x1, seg.z1, seg.x2, seg.z2);
    if (d < bestDist) { bestDist = d; best = seg.name; }
  }
  return bestDist < 20 ? best : null;
}

// ─── MINIMAP ───────────────────────────────────────────────────────────────
function drawMinimap() {
  const mc = document.getElementById('minimap-canvas');
  const ctx = mc.getContext('2d');
  ctx.fillStyle = '#05050f';
  ctx.fillRect(0, 0, 160, 160);

  if (!roadSegments.length) return;
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  roadSegments.forEach(s => {
    minX = Math.min(minX, s.x1, s.x2); maxX = Math.max(maxX, s.x1, s.x2);
    minZ = Math.min(minZ, s.z1, s.z2); maxZ = Math.max(maxZ, s.z1, s.z2);
  });
  const scale = 140 / Math.max(maxX - minX, maxZ - minZ, 1);
  const ox = 10 - minX * scale, oz = 10 - minZ * scale;

  ctx.strokeStyle = 'rgba(255,200,0,0.4)';
  ctx.lineWidth = 1;
  roadSegments.forEach(s => {
    ctx.beginPath();
    ctx.moveTo(s.x1 * scale + ox, s.z1 * scale + oz);
    ctx.lineTo(s.x2 * scale + ox, s.z2 * scale + oz);
    ctx.stroke();
  });

  // Car arrow
  const cx2 = carPos.x * scale + ox;
  const cz2 = carPos.z * scale + oz;
  ctx.save();
  ctx.translate(cx2, cz2);
  ctx.rotate(-carAngle);
  ctx.beginPath();
  ctx.moveTo(0, 7);    // tip (forward)
  ctx.lineTo(-5, -5);  // back left
  ctx.lineTo(0, -2);   // back notch
  ctx.lineTo(5, -5);   // back right
  ctx.closePath();
  ctx.fillStyle = '#ff3300';
  ctx.fill();
  ctx.restore();
}
