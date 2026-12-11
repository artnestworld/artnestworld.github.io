import type * as Three from 'three';

/*
  A classical Ionic arch, modelled in code: two fluted, tapering columns on
  moulded (Attic) bases, scrolled Ionic capitals with a thin abacus, an impost
  block on each, and a moulded arch band springing between them.
  Everything is merged into one geometry, so each arch is a single mesh.
  Units: the arch stands on y = 0 and faces +z.
*/

export const CX = 0.95;              // column centre, either side of the middle
const SHAFT_R = 0.108;               // shaft radius at the bottom (tapers to 86%)
export const SPRING = 2.4;           // height where the arch springs from the imposts
export const RI = 0.78;              // inner radius of the arch band
const RO = 1.12;                     // outer radius of the arch band
const AD = 0.15;                     // half the depth of the arch band
export const W = 2 * (RO + 0.06);    // overall width
export const H = SPRING + RO + 0.06; // overall height
export const D = 0.48;               // overall depth (the impost slabs)

type T = typeof Three;
type Geo = Three.BufferGeometry;

export function buildClassicalArch(THREE: T, merge: (g: Geo[]) => Geo | null): Geo {
  const parts: Geo[] = [];
  const V2 = (x: number, y: number) => new THREE.Vector2(x, y);
  const add = (g: Geo) => { parts.push(g.index ? g.toNonIndexed() : g); };

  // A turned profile (lathe). `runs` are pieces of the profile: two-point runs
  // become crisp flat faces, longer runs are smooth curves.
  const turned = (runs: [number, number][][], segments = 48, phiStart = 0, phiLength = Math.PI * 2) => {
    const out: Geo[] = [];
    for (const run of runs) out.push(new THREE.LatheGeometry(run.map(([x, y]) => V2(x, y)), segments, phiStart, phiLength));
    return out;
  };
  const arc = (cx: number, cy: number, r: number, a0: number, a1: number, n = 10): [number, number][] =>
    Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });

  // ---------- one column, built at x = 0, then copied to both sides
  const column: Geo[] = [];
  const box = (w: number, h: number, d: number, y: number) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(0, y + h / 2, 0); return g; };

  // square plinth
  column.push(box(0.34, 0.07, 0.34, 0));
  // Attic base: torus, hollow (scotia), smaller torus, fillet
  column.push(...turned([
    [...arc(0.135, 0.1, 0.03, -Math.PI / 2, Math.PI / 2, 12),
      [0.122, 0.134], [0.117, 0.142], [0.119, 0.15],
      ...arc(0.122, 0.166, 0.016, -Math.PI / 2, Math.PI / 2, 10),
      [0.114, 0.19], [0.112, 0.2]],
  ]));

  // fluted shaft: 20 concave flutes separated by narrow fillets, tapering upward
  const shaftBottom = 0.2, shaftTop = 2.05, shaftH = shaftTop - shaftBottom;
  {
    const flutes = 20, steps = 7, fillet = 0.18, depth = 0.014;
    const pts: Three.Vector2[] = [];
    for (let f = 0; f < flutes; f++) {
      const a0 = (f / flutes) * Math.PI * 2, span = (Math.PI * 2) / flutes;
      pts.push(V2(Math.cos(a0) * SHAFT_R, Math.sin(a0) * SHAFT_R));
      for (let s = 0; s <= steps; s++) {
        const u = s / steps, a = a0 + span * (fillet + (1 - fillet) * u);
        const r = SHAFT_R - depth * Math.sin(Math.PI * u);
        pts.push(V2(Math.cos(a) * r, Math.sin(a) * r));
      }
    }
    const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth: shaftH, bevelEnabled: false, steps: 6 });
    g.rotateX(-Math.PI / 2);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const k = 1 - 0.14 * (p.getY(i) / shaftH);
      p.setXYZ(i, p.getX(i) * k, p.getY(i) + shaftBottom, p.getZ(i) * k);
    }
    g.computeVertexNormals();
    column.push(g);
  }
  const topR = SHAFT_R * 0.86;

  // Ionic capital: astragal ring, echinus, the scrolled bolster, abacus
  {
    const ring = new THREE.TorusGeometry(topR + 0.004, 0.013, 10, 40);
    ring.rotateX(Math.PI / 2);
    ring.translate(0, shaftTop + 0.008, 0);
    column.push(ring);
  }
  column.push(...turned([[[topR, shaftTop + 0.02], [topR + 0.02, shaftTop + 0.05], [topR + 0.035, shaftTop + 0.085], [topR + 0.04, shaftTop + 0.11]]]));
  const capY = shaftTop + 0.11;           // underside of the scroll band
  column.push(box(0.36, 0.055, 0.24, capY)); // canalis, the band joining the scrolls
  for (const side of [-1, 1]) {
    const vx = side * 0.186, vy = capY - 0.002;
    // the rolled bolster seen from the side
    const roll = new THREE.CylinderGeometry(0.062, 0.062, 0.24, 32);
    roll.rotateX(Math.PI / 2);
    roll.translate(vx, vy, 0);
    column.push(roll);
    // the spiral (volute) on its front and back faces
    for (const face of [-1, 1]) {
      const turns = 2.3, n = 90, spiral: Three.Vector3[] = [];
      for (let i = 0; i <= n; i++) {
        const t = i / n, a = Math.PI / 2 + side * t * turns * Math.PI * 2;
        const r = 0.057 * (1 - 0.82 * t);
        spiral.push(new THREE.Vector3(vx + Math.cos(a) * r, vy + Math.sin(a) * r, face * 0.122));
      }
      column.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(spiral), 120, 0.0085, 6, false));
      const eye = new THREE.SphereGeometry(0.012, 10, 8);
      eye.translate(vx, vy, face * 0.122);
      column.push(eye);
    }
  }
  const abacusY = capY + 0.055;
  column.push(box(0.42, 0.03, 0.3, abacusY));
  // impost block the arch springs from, with a slim overhanging cap
  const impostY = abacusY + 0.03;
  column.push(box(0.36, SPRING - impostY - 0.045, 0.36, impostY));
  column.push(box(0.44, 0.045, D, SPRING - 0.045));

  for (const side of [-1, 1]) for (const g of column) { const c = g.clone(); c.translate(side * CX, 0, 0); add(c); }
  for (const g of column) g.dispose();

  // ---------- the arch band (archivolt): a moulded profile turned through half a circle
  // Profile points are (radius, depth), walked so the outside of the solid is
  // always on the right, which keeps every face pointing outward. From the
  // opening outward the front steps forward: two flat fascias, then a raised
  // crown with a rounded outer edge, as on the drawing.
  const F1 = RI + 0.1, F2 = RI + 0.21, CR = 0.05;
  const Z1 = AD, Z2 = AD + 0.035, Z3 = AD + 0.08;           // depth of each step
  const band = turned([
    [[RI, Z1], [RI, -AD]],                                   // soffit, under the arch
    [[RI, -AD], [RO, -AD]],                                  // back face
    [[RO, -AD], [RO, Z3 - CR]],                              // top (extrados)
    arc(RO - CR, Z3 - CR, CR, 0, Math.PI / 2, 12),           // rounded crown edge
    [[RO - CR, Z3], [F2, Z3]],                               // crown face
    [[F2, Z3], [F2, Z2]],
    [[F2, Z2], [F1, Z2]],                                    // second fascia
    [[F1, Z2], [F1, Z1]],
    [[F1, Z1], [RI, Z1]],                                    // first fascia
  ], 128, Math.PI / 2, Math.PI);
  for (const g of band) {
    // the lathe turns about y; tip it so the half circle stands upright over
    // the columns, with depth along z
    g.rotateX(Math.PI / 2);
    g.translate(0, SPRING, 0);
    add(g);
  }

  const merged = merge(parts);
  for (const g of parts) g.dispose();
  if (!merged) throw new Error('could not merge the arch geometry');
  return merged;
}
