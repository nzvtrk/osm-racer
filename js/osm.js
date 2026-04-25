// ─── OSM FETCH ─────────────────────────────────────────────────────────────
async function geocode(query) {
  const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=json&limit=1`;
  const r = await fetch(url, { headers: { 'Accept-Language': 'en' } });
  const d = await r.json();
  if (!d.length) throw new Error('Location not found');
  return { lat: parseFloat(d[0].lat), lon: parseFloat(d[0].lon) };
}

const OVERPASS_ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
];

async function fetchWithTimeout(url, options, timeoutMs = 20000) {
  const controller = new AbortController();
  const tid = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const r = await fetch(url, { ...options, signal: controller.signal });
    clearTimeout(tid);
    return r;
  } catch(e) {
    clearTimeout(tid);
    throw e;
  }
}

async function fetchOSM(lat, lon) {
  setLoad(30, 'FETCHING MAP DATA...');
  const R = 0.008; // ~900m radius
  const bbox = `${lat-R},${lon-R},${lat+R},${lon+R}`;
  const query = `
    [out:json][timeout:25];
    (
      way["highway"~"^(motorway|trunk|primary|secondary|tertiary|residential|living_street|service|unclassified)$"](${bbox});
      way["building"](${bbox});
    );
    out body; >; out skel qt;
  `;

  let lastErr;
  for (let i = 0; i < OVERPASS_ENDPOINTS.length; i++) {
    const endpoint = OVERPASS_ENDPOINTS[i];
    setLoad(30 + i * 10, `TRYING SERVER ${i + 1}/${OVERPASS_ENDPOINTS.length}...`);
    try {
      const r = await fetchWithTimeout(endpoint, {
        method: 'POST',
        body: 'data=' + encodeURIComponent(query)
      }, 22000);
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return r.json();
    } catch(e) {
      lastErr = e;
      console.warn(`Overpass endpoint ${i+1} failed:`, e.message);
    }
  }
  throw new Error(`All Overpass servers failed. Try again. (${lastErr?.message})`);
}
