'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { buildClassicalArch, W, H, D, SPRING, RI } from './classicalArch';
import { buildFloatingRock, ROCK_DEPTH } from './floatingRock';
export type ArchGate = { slug: string; name: string };
type Rect = { x: number; y: number; w: number; h: number };
type Mode = 'loading' | '3d' | 'flat';

/*
  Three white classical arches in three.js (modelled in classicalArch.ts):
  fluted Ionic columns carrying a moulded arch, on one low step, closed by a
  pair of white double doors that come ajar on hover. Each stands on its own
  small floating rock (floatingRock.ts); there is no floor. A click
  flies the camera through the doorway before the page opens.
  All three are turned to face the camera. The real links are HTML laid over each arch, so
  keyboard, screen readers and right-click all work; the canvas is decoration.
  three.js is imported on demand, so it loads only on the homepage.
*/

// Arch size comes from classicalArch.ts, in scene units
// Each arch stands on its own small floating rock, with no floor below
const ROCK_W = W / 2 + 0.25, ROCK_D = D / 2 + 0.38; // half-width and half-depth of its top
const LOW = -ROCK_DEPTH;                            // lowest point of the rock
const TALL = H - LOW;                               // arch and rock together
// Double doors: each leaf fills half the opening, hinged just inside the columns
const RR = RI - 0.012, GAP = 0.012, DOOR_T = 0.07, DOOR_Z = -0.02, LEAF = RR - GAP;

export function Arches3D({ gates }: { gates: ArchGate[] }) {
  const stage = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gatesRef = useRef(gates);
  const hover = useRef(-1);
  const pointer = useRef({ x: 0, y: 0, inside: false });
  const rectsRef = useRef<Rect[]>([]);
  const kick = useRef<() => void>(() => {});
  const fly = useRef<(i: number, href: string) => void>(() => {});
  const veil = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const arrive = useRef<(href: string) => void>(() => {});
  // Hide the page under paper before leaving, so the next page can fade in
  // (components/ArrivalFade.tsx). The timer is a safety net if navigation fails.
  arrive.current = (href: string) => {
    document.documentElement.classList.add('arriving');
    window.setTimeout(() => document.documentElement.classList.remove('arriving'), 4000);
    router.push(href);
  };
  const [flying, setFlying] = useState(false);
  const [rects, setRects] = useState<Rect[] | null>(null);
  const [column, setColumn] = useState(false);
  const [mode, setMode] = useState<Mode>('loading');

  useEffect(() => {
    let disposed = false;
    let cleanup = () => {};

    (async () => {
      const [THREE, { mergeGeometries, mergeVertices }] = await Promise.all([import('three'), import('three/addons/utils/BufferGeometryUtils.js')]);
      if (disposed || !canvasRef.current || !stage.current) return;
      const canvas = canvasRef.current, host = stage.current;
      const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

      let renderer: InstanceType<typeof THREE.WebGLRenderer>;
      try {
        renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
      } catch {
        setMode('flat');
        return;
      }
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setClearColor(0x000000, 0);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.NoToneMapping;
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;

      const scene = new THREE.Scene();
      // A long lens from further back keeps the outer arches square, not leaning.
      const FOV = 17;
      const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 200);

      // Soft daylight from the front left: front faces read pure white, the
      // reveals and right-hand sides fall into gentle grey.
      scene.add(new THREE.HemisphereLight(0xffffff, 0xe3dac8, 2.0));
      const sun = new THREE.DirectionalLight(0xffffff, 2.1);
      sun.castShadow = true;
      sun.shadow.mapSize.set(2048, 2048);
      sun.shadow.bias = -0.0004;
      sun.shadow.normalBias = 0.03;
      scene.add(sun, sun.target);

      // --- shapes, shared by all three arches
      const archGeo = buildClassicalArch(THREE, g => mergeGeometries(g, false));
      // a different rock under each arch
      const rocks = gatesRef.current.map((_, i) => buildFloatingRock(THREE, { merge: g => mergeGeometries(g, false), weld: g => mergeVertices(g) }, ROCK_W, ROCK_D, 11 + i * 29));
      // One door leaf, drawn in the arch's coordinates then moved so its hinge
      // (the outer edge) sits at x = 0, ready to swing.
      const leafGeo = (side: -1 | 1) => {
        const s = new THREE.Shape();
        const a = Math.acos(GAP / RR), top = SPRING + Math.sqrt(RR * RR - GAP * GAP);
        if (side < 0) {
          s.moveTo(-RR, 0); s.lineTo(-GAP, 0); s.lineTo(-GAP, top);
          s.absarc(0, SPRING, RR, Math.PI - a, Math.PI, false);
          s.lineTo(-RR, 0);
        } else {
          s.moveTo(GAP, 0); s.lineTo(RR, 0); s.lineTo(RR, SPRING);
          s.absarc(0, SPRING, RR, 0, a, false);
          s.lineTo(GAP, 0);
        }
        const g = new THREE.ExtrudeGeometry(s, { depth: DOOR_T, curveSegments: 48, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 2 });
        g.translate(-side * RR, 0, -DOOR_T / 2);
        return g;
      };
      const leftLeafGeo = leafGeo(-1), rightLeafGeo = leafGeo(1);
      // raised panels and a small round knob on each leaf
      const lowPanel = new THREE.BoxGeometry(LEAF - 0.22, 1.45, 0.024);
      const highPanel = new THREE.BoxGeometry(LEAF - 0.22, 0.6, 0.024);
      const knobGeo = new THREE.SphereGeometry(0.036, 24, 14);

      const white = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.88, metalness: 0 });
      // warm pale stone, a shade darker than the arch
      const stone = new THREE.MeshStandardMaterial({ color: 0xe9e2d6, roughness: 1, metalness: 0 });
      type Group = InstanceType<typeof THREE.Group>;
      type Float = { mesh: InstanceType<typeof THREE.Mesh>; y: number; phase: number; speed: number };
      type ArchState = { slot: Group; body: Group; left: Group; right: Group; open: number; floats: Float[] };
      const arches: ArchState[] = gatesRef.current.map((_, i) => {
        const slot = new THREE.Group();
        const body = new THREE.Group();
        const arch = new THREE.Mesh(archGeo, white);
        const rock = new THREE.Mesh(rocks[i].rock, stone);
        // the loose pebbles under the rock, each bobbing and turning on its own
        const floats: Float[] = rocks[i].pebbles.map((pb, j) => {
          const mesh = new THREE.Mesh(pb.geo, stone);
          mesh.position.set(pb.x, pb.y, pb.z);
          mesh.castShadow = true;
          body.add(mesh);
          return { mesh, y: pb.y, phase: i * 2.1 + j * 1.7, speed: 0.75 + j * 0.18 };
        });
        // The arch casts shadows but doesn't take its own: its fine mouldings
        // would speckle (shadow acne). Its shading comes from the light alone.
        arch.castShadow = true;
        rock.castShadow = true; rock.receiveShadow = true;
        const leaves = ([-1, 1] as const).map(side => {
          const hinge = new THREE.Group();
          hinge.position.set(side * RR, 0, DOOR_Z);
          const mid = -side * (RR - GAP - LEAF / 2);
          const part = (geo: ConstructorParameters<typeof THREE.Mesh>[0], x = 0, y = 0, z = 0) => {
            const m = new THREE.Mesh(geo, white);
            m.position.set(x, y, z);
            return m;
          };
          const parts = [
            part(side < 0 ? leftLeafGeo : rightLeafGeo),
            part(lowPanel, mid, 0.3 + 1.45 / 2, DOOR_T / 2 + 0.012),
            part(highPanel, mid, 1.98 + 0.3, DOOR_T / 2 + 0.012),
            part(knobGeo, -side * (LEAF - 0.09), 1.2, DOOR_T / 2 + 0.04),
          ];
          for (const m of parts) { m.castShadow = true; m.receiveShadow = true; hinge.add(m); }
          return hinge;
        });
        body.add(arch, rock, ...leaves);
        slot.add(body);
        scene.add(slot);
        return { slot, body, left: leaves[0], right: leaves[1], open: 0, floats };
      });

      // --- layout: a row on wide screens, a column with labels beside on tall ones
      const camTarget = new THREE.Vector3();
      const camDir = new THREE.Vector3();
      let camDist = 10;
      const cam = { x: 0, y: 0 };
      // Hover: the lens narrows a touch and the view settles a hair toward
      // that arch, slowly, as if you'd stopped to look. The arches stay put.
      const focus = { x: 0, y: 0, d: 0 };
      const aim = new THREE.Vector3();

      const layout = () => {
        const w = host.clientWidth, h = host.clientHeight;
        if (!w || !h) return;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        const tall = w / h < 0.8;
        const tan = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
        if (tall) {
          // A zigzag down the screen: left, right, left, with each name on the
          // free side. Being staggered, the arches can sit closer together
          // vertically, so they fill more of a phone screen.
          const gap = TALL * 0.8, side = 1.32;
          arches.forEach((a, i) => { a.slot.position.set(i % 2 ? side : -side, (1 - i) * gap, 0); });
          camTarget.set(0, (H + LOW) / 2, 0);
          camDir.set(0, 0.22, 1).normalize();
          camDist = Math.max((side + ROCK_W + 0.15) / (tan * camera.aspect), (gap + TALL / 2 + 0.3) / tan);
        } else {
          const gap = 3.6;
          arches.forEach((a, i) => { a.slot.position.set((i - 1) * gap, 0, 0); });
          camTarget.set(0, (H + LOW) / 2 - 0.15, 0);
          camDir.set(0, 0.2, 1).normalize();
          camDist = Math.max((gap + W / 2 + 1.15) / (tan * camera.aspect), (TALL / 2 + 0.75) / tan);
        }
        // Light from the upper left front: the arch's shadow falls on its own
        // rock top; with no floor there are no long shadows.
        if (tall) sun.position.set(-3, 10, 9).add(camTarget);
        else sun.position.set(-6, 10, 8).add(camTarget);
        sun.target.position.copy(camTarget);
        const sc = sun.shadow.camera;
        // fit the shadow map snugly round the arches, for crisper shadows
        const reach = tall ? 15 : 9.5;
        sc.left = -reach; sc.right = reach; sc.top = reach; sc.bottom = -reach; sc.near = 1; sc.far = 60;
        sc.updateProjectionMatrix();
        placeCamera();
        camera.updateProjectionMatrix();
        camera.updateMatrixWorld();

        // Turn every arch to face the camera (at rest, ignoring the mouse drift).
        const eye = camDir.clone().multiplyScalar(camDist).add(camTarget);
        for (const a of arches) {
          const p = a.slot.position;
          a.slot.rotation.y = Math.atan2(eye.x - p.x, eye.z - p.z);
          a.slot.updateMatrixWorld(true);
        }

        // Screen box of each arch at rest, for the link laid over it
        const v = new THREE.Vector3();
        const next = arches.map(a => {
          let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
          for (const cx of [-ROCK_W, ROCK_W]) for (const cy of [LOW, H]) for (const cz of [-ROCK_D, ROCK_D]) {
            v.set(cx, cy, cz).applyMatrix4(a.slot.matrixWorld).project(camera);
            const sx = (v.x + 1) / 2 * w, sy = (1 - v.y) / 2 * h;
            x0 = Math.min(x0, sx); x1 = Math.max(x1, sx); y0 = Math.min(y0, sy); y1 = Math.max(y1, sy);
          }
          return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
        });
        // In a row, give all three the same top and bottom so the names line up
        if (!tall) {
          const top = Math.min(...next.map(r => r.y)), bottom = Math.max(...next.map(r => r.y + r.h));
          for (const r of next) { r.y = top; r.h = bottom - top; }
        }
        rectsRef.current = next;
        setRects(next);
        setColumn(tall);
      };

      const placeCamera = () => {
        aim.set(camTarget.x + focus.x * 0.012, camTarget.y + focus.y * 0.012, camTarget.z);
        camera.position.copy(camDir).multiplyScalar(camDist).add(camTarget);
        camera.position.x += cam.x;
        camera.position.y += cam.y;
        const fov = FOV * (1 - 0.02 * focus.d);
        if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
        camera.lookAt(aim);
      };

      // --- animation, which runs only while something is still moving
      const born = still ? -1e9 : performance.now();
      // Click: the doors open and the camera flies through the doorway, the
      // screen softens to paper, then the page opens.
      const FLY_MS = 1400;
      type Flight = { i: number; href: string; start: number; from: InstanceType<typeof THREE.Vector3>; fromFov: number; done: boolean };
      let flight: Flight | null = null;
      const front = new THREE.Vector3(), through = new THREE.Vector3(), lookAt = new THREE.Vector3(), look = new THREE.Vector3();
      const inOut = (t: number) => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      fly.current = (i, href) => {
        if (flight) return;
        flight = { i, href, start: performance.now(), from: camera.position.clone(), fromFov: camera.fov, done: false };
        kick.current();
      };
      let raf = 0, running = false, last = 0;
      const ease = (t: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);

      const frame = (now: number) => {
        const dt = Math.min(64, now - last || 16);
        last = now;
        const k = 1 - Math.exp(-dt / 130);
        let moving = false;
        const step = (from: number, to: number) => {
          const d = to - from;
          if (Math.abs(d) > 1e-4) moving = true;
          return from + d * k;
        };

        const p = pointer.current;
        if (flight) {
          const t = Math.min(1, (now - flight.start) / FLY_MS), e = inOut(t);
          // A curve from where the camera is to a point in front of the arch,
          // ending straight through the middle of the doorway.
          const slot = arches[flight.i].slot;
          slot.localToWorld(front.set(0, 1.45, 3.6));
          slot.localToWorld(through.set(0, 1.4, -2.4));
          slot.localToWorld(lookAt.set(0, 1.4, -9));
          const u = 1 - e;
          camera.position.set(0, 0, 0)
            .addScaledVector(flight.from, u * u)
            .addScaledVector(front, 2 * u * e)
            .addScaledVector(through, e * e);
          look.copy(aim).lerp(lookAt, Math.min(1, e * 1.5));
          camera.lookAt(look);
          // the lens widens as it speeds up, for a rush through the door
          camera.fov = flight.fromFov + (46 - flight.fromFov) * e * e;
          camera.updateProjectionMatrix();
          if (veil.current) veil.current.style.opacity = String(Math.min(1, Math.max(0, (t - 0.6) / 0.32)));
          moving = true;
          if (t >= 1 && !flight.done) { flight.done = true; arrive.current(flight.href); }
          if (flight.done) moving = false;
        } else {
          const tx = !still && p.inside ? (p.x / host.clientWidth - 0.5) * 0.9 : 0;
          const ty = !still && p.inside ? -(p.y / host.clientHeight - 0.5) * 0.5 : 0;
          cam.x = step(cam.x, tx);
          cam.y = step(cam.y, ty);
          // follows hover even with "reduce motion" on: it is small and only
          // answers the visitor's own pointer
          const fa = hover.current >= 0 ? arches[hover.current]?.slot.position : null;
          // eased about three times slower than the doors, so it drifts rather than jumps
          const slow = (from: number, to: number) => { const d = to - from; if (Math.abs(d) > 1e-4) moving = true; return from + d * (1 - Math.exp(-dt / 420)); };
          focus.x = slow(focus.x, fa ? fa.x - camTarget.x : 0);
          focus.y = slow(focus.y, fa ? fa.y - camTarget.y : 0);
          focus.d = slow(focus.d, fa ? 1 : 0);
          placeCamera();
        }

        arches.forEach((a, i) => {
          const going = flight?.i === i;
          const on = flight ? false : hover.current === i;
          a.open = step(a.open, going ? 1.5 : on ? 0.6 : 0); // hover: just ajar
          a.left.rotation.y = a.open;
          a.right.rotation.y = -a.open;
          // rise in on arrival, one after another
          const rise = ease((now - born - i * 140) / 900);
          if (rise < 1) moving = true;
          a.body.position.set(0, -0.5 * (1 - rise), 0);
          // pebbles drift up and down a little and turn slowly, all the time
          const ts = now / 1000;
          for (const f of a.floats) {
            f.mesh.position.y = f.y + Math.sin(ts * f.speed + f.phase) * 0.035;
            f.mesh.rotation.set(Math.sin(ts * 0.4 + f.phase) * 0.3, ts * 0.35 * f.speed + f.phase, 0);
          }
          if (a.floats.length) moving = true;
        });

        renderer.render(scene, camera);
        if (moving) raf = requestAnimationFrame(frame);
        else running = false;
      };
      kick.current = () => {
        if (running || disposed) return;
        running = true;
        last = performance.now();
        raf = requestAnimationFrame(frame);
      };

      const ro = new ResizeObserver(() => { layout(); kick.current(); });
      ro.observe(host);
      layout();
      kick.current();
      setMode('3d');

      cleanup = () => {
        cancelAnimationFrame(raf);
        ro.disconnect();
        kick.current = () => {};
        fly.current = () => {};
        for (const g of [archGeo, ...rocks.flatMap(r => [r.rock, ...r.pebbles.map(p => p.geo)]), leftLeafGeo, rightLeafGeo, lowPanel, highPanel, knobGeo]) g.dispose();
        for (const m of [white, stone]) m.dispose();
        renderer.dispose();
      };
    })().catch(err => { console.error('3D arches unavailable, showing flat ones', err); if (!disposed) setMode('flat'); });

    return () => { disposed = true; cleanup(); };
  }, []);

  const placed = mode === '3d' && rects;
  return <div
    ref={stage}
    className={`arches is-${placed ? '3d' : mode === 'flat' ? 'flat' : 'loading'}${column ? ' is-column' : ''}${flying ? ' is-flying' : ''}`}
    onPointerMove={e => { const b = e.currentTarget.getBoundingClientRect(); pointer.current = { x: e.clientX - b.left, y: e.clientY - b.top, inside: true }; kick.current(); }}
    onPointerLeave={() => { pointer.current.inside = false; kick.current(); }}
  >
    <canvas ref={canvasRef} aria-hidden="true" />
    <div ref={veil} className="arch-veil" aria-hidden="true" />
    <nav className="arch-links" aria-label="Choose a gate">
      {gates.map((gate, i) => {
        const r = placed ? rects[i] : null;
        return <Link
          key={gate.slug}
          href={`/${gate.slug}/`}
          className={`arch-link${column && i % 2 ? ' is-left' : ''}`}
          style={r ? { left: r.x, top: r.y, width: r.w, height: r.h } : undefined}
          onMouseEnter={() => { hover.current = i; kick.current(); }}
          onMouseLeave={() => { if (hover.current === i) hover.current = -1; kick.current(); }}
          onFocus={() => { hover.current = i; kick.current(); }}
          onBlur={() => { if (hover.current === i) hover.current = -1; kick.current(); }}
          onClick={e => {
            // Fly through the door, then open the page. This plays even with
            // "reduce motion" on, because the visitor starts it with a click;
            // only the ambient motion (rise-in, drift) follows that setting.
            // New-tab clicks go straight there.
            if (!placed || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
            e.preventDefault();
            if (flying) return;
            const href = `/${gate.slug}/`;
            router.prefetch(href);
            setFlying(true);
            fly.current(i, href);
          }}
        >
          {/* shown only when 3D isn't available */}
          <span className="arch-flat" />
          <span className="arch-name">{gate.name}</span>
        </Link>;
      })}
    </nav>
  </div>;
}
