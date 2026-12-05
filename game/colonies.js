// colonies.js — the six colonies of the star map: where they sit, what is
// cheap there, what is dear there, and how risky the run is.
// One job: colony data. Prices live in market.js, drawing in render.js.

// Cheap good = base price x0.7, dear good = base price x1.6, far colonies
// pay more for everything. Positions are screen coordinates on 1280x720.
export const COLONIES = [
  { id: 'padi',   name: 'KOLONI PADI',      short: 'Padi',   x: 250,  y: 470, r: 44,  color: '#e8b64c', cheap: 'BERAS', dear: null,     risk: 0, ring: false },
  { id: 'garam',  name: 'STASIUN GARAM',    short: 'Garam',  x: 170,  y: 170, r: 38,  color: '#c9ced6', cheap: 'GARAM', dear: null,     risk: 0, ring: false },
  { id: 'nusa',   name: 'PELABUHAN NUSA',   short: 'Nusa',   x: 430,  y: 360, r: 110, color: '#4a90d9', cheap: 'OBAT',  dear: null,     risk: 0, ring: false },
  { id: 'teratai',name: 'KOLONI TERATAI',   short: 'Teratai',x: 955,  y: 140, r: 46,  color: '#b678e0', cheap: 'MESIN', dear: null,     risk: 0, ring: false },
  { id: 'embun',  name: 'STASIUN EMBUN',    short: 'Embun',  x: 1080, y: 470, r: 82,  color: '#6fbf7f', cheap: null,    dear: 'REMPAH', risk: 1, ring: true  },
  { id: 'rimba',  name: 'KOLONI RIMBA JAUH',short: 'Rimba',  x: 1160, y: 300, r: 42,  color: '#d95f4a', cheap: null,    dear: 'ALL',    risk: 2, ring: false },
];

export function colonyById(id) {
  return COLONIES.find((c) => c.id === id) || null;
}

export function colonyByShort(short) {
  return COLONIES.find((c) => c.short === short) || null;
}

// Distance in pixels between two points on the map.
export function mapDistance(ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  return Math.round(Math.sqrt(dx * dx + dy * dy));
}

// The nearest colony within `radius` px of a point, or null.
export function nearestColony(x, y, radius) {
  let best = null;
  let bestD = radius;
  for (const c of COLONIES) {
    const d = mapDistance(x, y, c.x, c.y) - c.r;
    if (d < bestD) { bestD = d; best = c; }
  }
  return best;
}
