'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
export type ArchGate = { slug: string; name: string };
type Rect = { x: number; y: number; w: number; h: number };
type Mode = 'loading' | '3d' | 'flat';

/*
  Three white arches in three.js. Each is a thick round-topped portal on two
  low steps, closed by a pair of white double doors that swing open on hover. A click
  flies the camera through the doorway before the page opens.
  All three are turned to face the camera. The real links are HTML laid over each arch, so
  keyboard, screen readers and right-click all work; the canvas is decoration.
  three.js is imported on demand, so it loads only on the homepage.
*/

// Arch size in scene units
// A round-topped arch with an even band: the outer curve follows the inner one.
const W = 2.1, OW = 1.4, R = OW / 2, SPRING = 2.0, H = SPRING + W / 2, D = 0.5;
const BASE = 0.28; // height of the two steps under each arch
// Double doors: each leaf fills half the opening, hinged at the outer edge
const RR = R - 0.025, GAP = 0.012, DOOR_T = 0.08, DOOR_Z = -0.04, LEAF = RR - GAP;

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
      const THREE = await import('three');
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
      const camera = new THREE.PerspectiveCamera(17, 1, 0.1, 200);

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
      const outline = new THREE.Shape();
      outline.moveTo(-W / 2, 0);
      outline.lineTo(-R, 0);
      outline.lineTo(-R, SPRING);
      outline.absarc(0, SPRING, R, Math.PI, 0, true);
      outline.lineTo(R, 0);
      outline.lineTo(W / 2, 0);
      outline.lineTo(W / 2, SPRING);
      outline.absarc(0, SPRING, W / 2, 0, Math.PI, false);
      outline.closePath();
      const archGeo = new THREE.ExtrudeGeometry(outline, { depth: D, curveSegments: 72, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.035, bevelSegments: 4 });
      archGeo.translate(0, 0, -D / 2);
      const step1 = new THREE.BoxGeometry(W + 0.44, 0.15, D + 0.44);
      step1.translate(0, -0.075, 0);
      const step2 = new THREE.BoxGeometry(W + 0.86, 0.13, D + 0.86);
      step2.translate(0, -0.15 - 0.065, 0);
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
      const lowPanel = new THREE.BoxGeometry(LEAF - 0.2, 1.3, 0.026);
      const highPanel = new THREE.BoxGeometry(LEAF - 0.2, 0.42, 0.026);
      const knobGeo = new THREE.SphereGeometry(0.036, 24, 14);
      const groundGeo = new THREE.PlaneGeometry(1, 1);
      groundGeo.rotateX(-Math.PI / 2);

      const white = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.88, metalness: 0 });
      const shadowMat = new THREE.ShadowMaterial({ color: 0x3b3223, opacity: 0.13 });
      type Group = InstanceType<typeof THREE.Group>;
      type ArchState = { slot: Group; body: Group; ground: InstanceType<typeof THREE.Mesh>; left: Group; right: Group; z: number; ry: number; rx: number; open: number };
      const arches: ArchState[] = gatesRef.current.map(() => {
        const slot = new THREE.Group();
        const body = new THREE.Group();
        const arch = new THREE.Mesh(archGeo, white);
        const s1 = new THREE.Mesh(step1, white);
        const s2 = new THREE.Mesh(step2, white);
        for (const m of [arch, s1, s2]) { m.castShadow = true; m.receiveShadow = true; }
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
            part(lowPanel, mid, 0.3 + 0.65, DOOR_T / 2 + 0.013),
            part(highPanel, mid, 1.8 + 0.21, DOOR_T / 2 + 0.013),
            part(knobGeo, -side * (LEAF - 0.09), 1.12, DOOR_T / 2 + 0.04),
          ];
          for (const m of parts) { m.castShadow = true; m.receiveShadow = true; hinge.add(m); }
          return hinge;
        });
        body.add(arch, s1, s2, ...leaves);
        const ground = new THREE.Mesh(groundGeo, shadowMat);
        ground.position.y = -BASE;
        ground.receiveShadow = true;
        slot.add(ground, body);
        scene.add(slot);
        return { slot, body, ground, left: leaves[0], right: leaves[1], z: 0, ry: 0, rx: 0, open: 0 };
      });

      // --- layout: a row on wide screens, a column with labels beside on tall ones
      const camTarget = new THREE.Vector3();
      const camDir = new THREE.Vector3();
      let camDist = 10;
      const cam = { x: 0, y: 0 };

      const layout = () => {
        const w = host.clientWidth, h = host.clientHeight;
        if (!w || !h) return;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        const tall = w / h < 0.8;
        const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
        if (tall) {
          const gap = 4.4;
          arches.forEach((a, i) => { a.slot.position.set(-1.15, (1 - i) * gap, 0); a.ground.scale.set(4.8, 1, 3.2); });
          camTarget.set(0, H / 2 - 0.1, 0);
          camDir.set(0, 0.3, 1).normalize();
          camDist = Math.max(2.6 / (tan * camera.aspect), (gap + H / 2 + 0.6) / tan);
        } else {
          const gap = 3.55;
          arches.forEach((a, i) => { a.slot.position.set((i - 1) * gap, 0, 0); a.ground.scale.set(gap, 1, 16); });
          camTarget.set(0, H / 2 - 0.22, 0);
          camDir.set(0, 0.26, 1).normalize();
          camDist = Math.max((gap + W / 2 + 1.15) / (tan * camera.aspect), (H / 2 + 0.95) / tan);
        }
        // In a column, each arch gets a small patch of ground and the light comes
        // more from the front, so an upper arch's shadow lands behind the next
        // arch's patch instead of on it, and nothing falls under the names.
        if (tall) sun.position.set(-3, 10, 9).add(camTarget);
        else sun.position.set(-6, 10, 8).add(camTarget);
        sun.target.position.copy(camTarget);
        const sc = sun.shadow.camera;
        sc.left = -16; sc.right = 16; sc.top = 16; sc.bottom = -16; sc.near = 1; sc.far = 60;
        sc.updateProjectionMatrix();
        placeCamera();
        camera.updateProjectionMatrix();
        camera.updateMatrixWorld();

        // Turn every arch to face the camera (at rest, ignoring the mouse
        // drift). The shadow ground under each one turns back, so the
        // patches still line up with each other.
        const eye = camDir.clone().multiplyScalar(camDist).add(camTarget);
        for (const a of arches) {
          const p = a.slot.position;
          a.slot.rotation.y = Math.atan2(eye.x - p.x, eye.z - p.z);
          a.ground.rotation.y = -a.slot.rotation.y;
          a.slot.updateMatrixWorld(true);
        }

        // Screen box of each arch at rest, for the link laid over it
        const v = new THREE.Vector3();
        const next = arches.map(a => {
          let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
          for (const cx of [-(W + 0.86) / 2, (W + 0.86) / 2]) for (const cy of [-BASE, H + 0.04]) for (const cz of [-(D + 0.86) / 2, (D + 0.86) / 2]) {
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
        camera.position.copy(camDir).multiplyScalar(camDist).add(camTarget);
        camera.position.x += cam.x;
        camera.position.y += cam.y;
        camera.lookAt(camTarget);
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

        const p = pointer.current, rs = rectsRef.current;
        if (flight) {
          const t = Math.min(1, (now - flight.start) / FLY_MS), e = inOut(t);
          // A curve from where the camera is to a point in front of the arch,
          // ending straight through the middle of the doorway.
          const slot = arches[flight.i].slot;
          slot.localToWorld(front.set(0, 1.2, 3.4));
          slot.localToWorld(through.set(0, 1.15, -2.4));
          slot.localToWorld(lookAt.set(0, 1.15, -9));
          const u = 1 - e;
          camera.position.set(0, 0, 0)
            .addScaledVector(flight.from, u * u)
            .addScaledVector(front, 2 * u * e)
            .addScaledVector(through, e * e);
          look.copy(camTarget).lerp(lookAt, Math.min(1, e * 1.5));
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
          placeCamera();
        }

        arches.forEach((a, i) => {
          const going = flight?.i === i;
          const on = flight ? false : hover.current === i;
          const r = rs[i];
          const rel = on && r && p.inside ? Math.max(-1, Math.min(1, (p.x - (r.x + r.w / 2)) / (r.w / 2))) : 0;
          const relY = on && r && p.inside ? Math.max(-1, Math.min(1, (p.y - (r.y + r.h / 2)) / (r.h / 2))) : 0;
          // a small nudge forward on hover: the doors do most of the talking
          a.z = step(a.z, on ? 0.12 : 0);
          a.open = step(a.open, going ? 1.5 : on ? 0.6 : 0); // hover: just ajar
          a.left.rotation.y = a.open;
          a.right.rotation.y = -a.open;
          a.ry = step(a.ry, on && !still ? rel * 0.12 : 0);
          a.rx = step(a.rx, on && !still ? relY * 0.04 : 0);
          // rise in on arrival, one after another
          const rise = ease((now - born - i * 140) / 900);
          if (rise < 1) moving = true;
          a.body.position.set(0, -0.5 * (1 - rise), a.z);
          a.body.rotation.set(a.rx, a.ry, 0);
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
        for (const g of [archGeo, step1, step2, leftLeafGeo, rightLeafGeo, lowPanel, highPanel, knobGeo, groundGeo]) g.dispose();
        for (const m of [white, shadowMat]) m.dispose();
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
          className="arch-link"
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
