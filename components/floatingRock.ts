import type * as Three from 'three';

/*
  The small floating island each arch stands on: a flat-topped slab of stone
  with a shallow, rounded cluster of weathered rocks under it (no sharp
  point), plus two little pebbles drifting below.
  Built from finely divided, smooth-shaded shapes bent by soft bumps, with a
  fixed seed, so every visit looks the same. Top surface is at y = 0.
*/

export const ROCK_DEPTH = 1.26; // from the top surface down to the lowest pebble

type T = typeof Three;
type Geo = Three.BufferGeometry;

export type Pebble = { geo: Geo; x: number; y: number; z: number };

type Utils = { merge: (g: Geo[]) => Geo | null; weld: (g: Geo) => Geo };

export function buildFloatingRock(THREE: T, { merge, weld }: Utils, halfW: number, halfD: number, seed = 7): { rock: Geo; pebbles: Pebble[] } {
  let s = seed;
  const rand = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  const parts: Geo[] = [];

  // Smooth shading: join the corners that share a spot, then average the
  // normals across them, so the stones read as rounded, not faceted.
  const smooth = (g: Geo) => {
    g.deleteAttribute('uv');
    g.deleteAttribute('normal');
    const w = g.index ? g : weld(g);
    if (w !== g) g.dispose();
    w.computeVertexNormals();
    return w;
  };
  // The slab keeps its own top face apart from its sides, so the top edge
  // stays crisp while the sides are smooth.
  const smoothSides = (g: Geo) => { g.deleteAttribute('uv'); g.computeVertexNormals(); return g; };

  // Bend a shape's corners with smooth bumps (a few overlapping waves) plus a
  // little grain, so a dense shape reads as weathered stone, not a ball.
  const weather = (g: Geo, bump: number, grain: number, keepTop = false) => {
    const p = g.attributes.position;
    const f = [1.7 + rand() * 1.4, 2.3 + rand() * 1.6, 3.1 + rand() * 1.8], o = [rand() * 9, rand() * 9, rand() * 9];
    const key = (x: number, y: number, z: number) => `${x.toFixed(3)},${y.toFixed(3)},${z.toFixed(3)}`;
    const moved = new Map<string, number>();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = key(x, y, z);
      if (!moved.has(k)) {
        const wave = Math.sin(x * f[0] + o[0]) * Math.sin(y * f[1] + o[1]) + 0.6 * Math.sin(z * f[2] + o[2] + x * 1.3) + 0.4 * Math.sin((x + y + z) * 4.1 + o[0]);
        moved.set(k, 1 + bump * wave / 2 + (rand() - 0.5) * grain);
      }
      const m = moved.get(k)!;
      if (keepTop && y > -1e-3) p.setXYZ(i, x * m, y, z * m);
      else p.setXYZ(i, x * m, y * (keepTop ? 1 : m), z * m);
    }
  };

  // the slab the arch stands on: an irregular, slightly tapered disc with a
  // dead flat top and a rough rim
  {
    const g = new THREE.CylinderGeometry(1, 0.84, 0.3, 64, 4);
    g.translate(0, -0.15, 0);
    weather(g, 0.08, 0.006, true);
    g.scale(halfW, 1, halfD);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) if (p.getY(i) > -0.01) p.setY(i, 0);
    parts.push(smoothSides(g));
  }

  // the rocky underside: a shallow, rounded mound of stones, widest under the
  // slab and closing to a soft, blunt base
  const stone = (r: number, sy: number) => {
    const g = new THREE.IcosahedronGeometry(1, 3);
    weather(g, 0.16, 0.008);
    // Shave off a few flat faces at random angles, like split stone. With
    // smooth shading the cut edges come out softly rounded.
    const p = g.attributes.position, cuts = 6 + Math.floor(rand() * 3);
    for (let c = 0; c < cuts; c++) {
      const u = rand() * 2 - 1, a = rand() * Math.PI * 2, q = Math.sqrt(1 - u * u);
      const nx = q * Math.cos(a), ny = u, nz = q * Math.sin(a), d = 0.62 + rand() * 0.2;
      for (let i = 0; i < p.count; i++) {
        const t = p.getX(i) * nx + p.getY(i) * ny + p.getZ(i) * nz;
        if (t > d) p.setXYZ(i, p.getX(i) - nx * (t - d), p.getY(i) - ny * (t - d), p.getZ(i) - nz * (t - d));
      }
    }
    g.rotateY(rand() * Math.PI * 2);
    g.rotateX((rand() - 0.5) * 0.4);
    g.scale(r * 1.15, r * sy, r);
    return smooth(g);
  };
  const chunk = (r: number, x: number, y: number, z: number, sy = 0.7) => {
    const g = stone(r, sy);
    g.translate(x, y, z);
    parts.push(g);
  };
  const ring = (n: number, rx: number, rz: number, y: number, r: number, sy?: number) => {
    const a0 = rand() * Math.PI * 2;
    for (let i = 0; i < n; i++) {
      const a = a0 + (i / n) * Math.PI * 2 + (rand() - 0.5) * 0.4;
      chunk(r * (0.85 + rand() * 0.3), Math.cos(a) * rx, y + (rand() - 0.5) * 0.06, Math.sin(a) * rz, sy);
    }
  };
  ring(8, halfW * 0.7, halfD * 0.56, -0.28, 0.34, 0.62);
  ring(5, halfW * 0.38, halfD * 0.32, -0.46, 0.34, 0.66);
  chunk(0.5, 0, -0.5, 0, 0.62);
  chunk(0.3, halfW * 0.05, -0.72, 0, 0.6);

  // loose pebbles drifting below; kept separate so they can float on their own
  const pebbles: Pebble[] = [
    { geo: stone(0.075, 0.85), x: halfW * 0.36, y: -1.02, z: 0.1 },
    { geo: stone(0.048, 0.85), x: -halfW * 0.3, y: -1.14, z: -0.05 },
    { geo: stone(0.035, 0.9), x: -halfW * 0.58, y: -0.82, z: 0.16 },
  ];

  const merged = merge(parts);
  for (const g of parts) g.dispose();
  if (!merged) throw new Error('could not merge the rock geometry');
  return { rock: merged, pebbles };
}
