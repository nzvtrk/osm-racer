// ─── BUILD WORLD ───────────────────────────────────────────────────────────
const ROAD_WIDTHS = {
  motorway: 9, trunk: 8, primary: 7, secondary: 6,
  tertiary: 5, residential: 4, living_street: 3.5,
  service: 3, unclassified: 4
};

function latLonToXZ(lat, lon, originLat, originLon) {
  const x = (lon - originLon) * 111320 * Math.cos(originLat * Math.PI / 180);
  const z = -(lat - originLat) * 110540;
  return { x, z };
}

function buildWorld(data, originLat, originLon) {
  if (worldGroup) scene.remove(worldGroup);
  worldGroup = new THREE.Group();
  roadSegments = [];

  const nodes = {};
  data.elements.forEach(e => { if (e.type === 'node') nodes[e.id] = e; });

  // Ground plane
  const groundGeo = new THREE.PlaneGeometry(1200, 1200);
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  worldGroup.add(ground);

  // Grid lines on ground
  const gridHelper = new THREE.GridHelper(1200, 80, 0x111122, 0x111122);
  worldGroup.add(gridHelper);

  const roads = data.elements.filter(e => e.type === 'way' && e.tags?.highway);
  const buildings = data.elements.filter(e => e.type === 'way' && e.tags?.building);

  let firstRoadPos = null;

  // Roads
  roads.forEach(road => {
    if (!road.nodes || road.nodes.length < 2) return;
    const hw = road.tags.highway;
    const width = ROAD_WIDTHS[hw] || 4;

    const pts = road.nodes.map(nid => {
      const n = nodes[nid];
      if (!n) return null;
      const { x, z } = latLonToXZ(n.lat, n.lon, originLat, originLon);
      return new THREE.Vector3(x, 0, z);
    }).filter(Boolean);

    if (pts.length < 2) return;
    if (!firstRoadPos) firstRoadPos = pts[0].clone();

    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1];
      const dir = b.clone().sub(a);
      const len = dir.length();
      if (len < 0.1) continue;

      dir.normalize();
      const mid = a.clone().add(b).multiplyScalar(0.5);
      const angle = Math.atan2(dir.x, dir.z);

      // Sidewalk (wider, under road)
      const swGeo = new THREE.BoxGeometry(width + 3, 0.05, len);
      const sw = new THREE.Mesh(swGeo, sidewalkMat);
      sw.position.set(mid.x, 0.01, mid.z);
      sw.rotation.y = angle;
      sw.receiveShadow = true;
      worldGroup.add(sw);

      // Road surface
      const roadGeo = new THREE.BoxGeometry(width, 0.08, len);
      const roadMesh = new THREE.Mesh(roadGeo, roadMat);
      roadMesh.position.set(mid.x, 0.02, mid.z);
      roadMesh.rotation.y = angle;
      roadMesh.receiveShadow = true;
      worldGroup.add(roadMesh);

      // Center line
      if (width >= 5) {
        const lineGeo = new THREE.BoxGeometry(0.12, 0.01, len);
        const lineMat = new THREE.MeshBasicMaterial({ color: 0xffd700, opacity: 0.6, transparent: true });
        const line = new THREE.Mesh(lineGeo, lineMat);
        line.position.set(mid.x, 0.09, mid.z);
        line.rotation.y = angle;
        worldGroup.add(line);
      }

      roadSegments.push({ x1: a.x, z1: a.z, x2: b.x, z2: b.z, width, name: road.tags?.['name:en'] || road.tags?.name || '' });
    }
  });

  // Buildings
  const rng = (seed) => { let x = Math.sin(seed) * 10000; return x - Math.floor(x); };
  buildings.forEach((bld, bi) => {
    if (!bld.nodes || bld.nodes.length < 3) return;
    const pts2d = bld.nodes.map(nid => {
      const n = nodes[nid];
      if (!n) return null;
      const { x, z } = latLonToXZ(n.lat, n.lon, originLat, originLon);
      return new THREE.Vector2(x, z);
    }).filter(Boolean);
    if (pts2d.length < 3) return;

    let cx = 0, cz = 0;
    pts2d.forEach(p => { cx += p.x; cz += p.y; });
    cx /= pts2d.length; cz /= pts2d.length;

    let maxR = 0;
    pts2d.forEach(p => {
      const d = Math.sqrt((p.x - cx) ** 2 + (p.y - cz) ** 2);
      if (d > maxR) maxR = d;
    });
    if (maxR < 1 || maxR > 100) return;

    const rawH = parseFloat(bld.tags?.['building:height'] || bld.tags?.height || 0);
    const floors = parseInt(bld.tags?.['building:levels'] || 0);
    const height = rawH || (floors ? floors * 3.2 : 6 + rng(bi * 7 + 1) * 24);

    const shape = new THREE.Shape();
    shape.moveTo(pts2d[0].x - cx, pts2d[0].y - cz);
    for (let i = 1; i < pts2d.length; i++) shape.lineTo(pts2d[i].x - cx, pts2d[i].y - cz);
    shape.closePath();

    const extSettings = { depth: height, bevelEnabled: false };
    try {
      const geo = new THREE.ExtrudeGeometry(shape, extSettings);
      geo.rotateX(-Math.PI / 2);
      const mat = buildingMats[bi % buildingMats.length];
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(cx, 0, cz);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      worldGroup.add(mesh);

      // Roof cap
      const roofGeo = new THREE.BoxGeometry(maxR * 2, 0.3, maxR * 2);
      const roof = new THREE.Mesh(roofGeo, roofMat);
      roof.position.set(cx, height + 0.15, cz);
      worldGroup.add(roof);

      // Window lights (random)
      if (height > 8) {
        const wlMat = new THREE.MeshBasicMaterial({ color: 0xffffaa, transparent: true, opacity: 0.7 });
        const wCount = Math.floor(rng(bi * 3) * 8) + 2;
        for (let w = 0; w < wCount; w++) {
          const wx = cx + (rng(bi * w + 1) - 0.5) * maxR * 1.5;
          const wz = cz + (rng(bi * w + 2) - 0.5) * maxR * 1.5;
          const wy = 2 + rng(bi * w + 3) * (height - 3);
          const wGeo = new THREE.BoxGeometry(0.4, 0.6, 0.1);
          const wm = new THREE.Mesh(wGeo, wlMat);
          wm.position.set(wx, wy, wz);
          worldGroup.add(wm);
        }
      }
    } catch(e) {}
  });

  // Streetlights along roads
  roads.slice(0, 30).forEach(road => {
    if (!road.nodes || road.nodes.length < 2) return;
    const pts = road.nodes.map(nid => {
      const n = nodes[nid];
      if (!n) return null;
      const { x, z } = latLonToXZ(n.lat, n.lon, originLat, originLon);
      return { x, z };
    }).filter(Boolean);
    for (let i = 0; i < pts.length - 1; i += 2) {
      const a = pts[i];
      const poleGeo = new THREE.CylinderGeometry(0.06, 0.06, 5, 6);
      const poleMat = new THREE.MeshLambertMaterial({ color: 0x555566 });
      const pole = new THREE.Mesh(poleGeo, poleMat);
      pole.position.set(a.x + 3, 2.5, a.z);
      worldGroup.add(pole);
      const lampLight = new THREE.PointLight(0xffeeaa, 0.6, 25);
      lampLight.position.set(a.x + 3, 5.2, a.z);
      worldGroup.add(lampLight);
    }
  });

  scene.add(worldGroup);

  // Spawn near Republic Square with offset (800m east, 600m north)
  const offsetX = 800;  // meters east
  const offsetZ = -600; // meters north (negative Z)
  spawnPos.set(offsetX, 0.5, offsetZ);

  // Override if first road is closer to desired spawn area
  if (firstRoadPos) {
    const distToOffset = Math.hypot(firstRoadPos.x - offsetX, firstRoadPos.z - offsetZ);
    if (distToOffset < 300) {
      spawnPos.set(firstRoadPos.x, 0.5, firstRoadPos.z);
    }
  }

  drawMinimap();
  setLoad(100, 'READY');
}
