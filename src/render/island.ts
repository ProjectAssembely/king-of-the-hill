// The island as six nested rings of painted ground and rock, each carrying its own buildings,
// so a ring can shake and drop away in one piece.

import * as THREE from 'three';
import { coast, ringAt, RINGS } from '../sim/physics';
import type { MapDef, World } from '../sim/types';
import { buildParts, dispose, mute, setSurface, solidMat, surfaced } from './build';

const SEG = 72;
const hash = (n: number) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };

const blade = (() => {
  const v: number[] = [], g = new THREE.BufferGeometry();
  for (let i = 0; i < 6; i++) {
    const a = i * 1.05, x = Math.cos(a * 2.3) * 0.13, z = Math.sin(a * 2.3) * 0.13, dx = Math.cos(a) * 0.028, dz = Math.sin(a) * 0.028, h = 0.2 + (i % 3) * 0.07;
    v.push(x - dx, 0, z - dz, x + dx, 0, z + dz, x * 1.7, h, z * 1.7);
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  // Lit like the ground they stand on, which hides that each blade is one triangle.
  g.setAttribute('normal', new THREE.Float32BufferAttribute(v.map((_, k) => (k % 3 === 1 ? 1 : 0)), 3));
  return g;
})();
const bladeMat = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.9 });

function paintGround(d: MapDef): THREE.CanvasTexture {
  const S = 2048, span = d.R * 2.3, k = S / span, c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d')!;
  const tone = (c: string) => `#${mute(parseInt(c.slice(1), 16), 0.62).getHexString()}`;
  g.fillStyle = tone(d.ground);
  g.fillRect(0, 0, S, S);
  g.translate(S / 2, S / 2);
  g.scale(k, k);
  let n = 1;
  for (const p of d.paint) {
    g.fillStyle = tone(p.c);
    if (p.k === 'circle') { g.beginPath(); g.arc(p.x, p.z, p.r, 0, 7); g.fill(); }
    else if (p.k === 'rect') { g.beginPath(); g.roundRect(p.x - p.w / 2, p.z - p.d / 2, p.w, p.d, p.r ?? 0); g.fill(); }
    else if (p.k === 'dash') {
      const along = p.w > p.d, len = Math.max(p.w, p.d);
      for (let t = -len / 2; t < len / 2; t += 2.4) along ? g.fillRect(p.x + t, p.z - p.d / 2, 1.2, p.d) : g.fillRect(p.x - p.w / 2, p.z + t, p.w, 1.2);
    } else for (let i = 0; i < p.n; i++) {
      const a = hash(n++) * 6.283, r = Math.sqrt(hash(n++)) * d.R * 1.05, s = p.r * (0.5 + hash(n++));
      g.beginPath(); g.ellipse(Math.cos(a) * r, Math.sin(a) * r, s, s * 0.7, a, 0, 7); g.fill();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.flipY = false;
  return t;
}

export class Island {
  root = new THREE.Group();
  private rings: { g: THREE.Group; vy: number; spin: number }[] = [];
  private map: THREE.CanvasTexture;
  private topMat: THREE.MeshStandardMaterial;
  private left = RINGS;

  constructor(world: World) {
    const d = world.def, span = d.R * 2.3;
    this.map = paintGround(d);
    this.topMat = surfaced(new THREE.MeshStandardMaterial({ map: this.map }));
    const at = (i: number, j: number) => { const a = (j / SEG) * Math.PI * 2, r = (d.R * coast(Math.atan2(Math.sin(a), Math.cos(a))) * i) / RINGS; return [Math.cos(a) * r, Math.sin(a) * r]; };
    const depth = (i: number, j: number) => 2.4 + 17 * Math.pow(1 - i / RINGS, 0.85) + (i ? hash(i * 97 + (j % SEG)) * 2.6 : 0);
    const lip = mute(d.lip, 0.6), rock = mute(d.rock, 0.6), rock2 = rock.clone().multiplyScalar(0.72);

    const tufts = this.grass(world, span);
    for (let i = 0; i < RINGS; i++) {
      const g = new THREE.Group(), tp: number[] = [], uv: number[] = [], sp: number[] = [], sc: number[] = [];
      const tri = (c: THREE.Color, ...v: number[][]) => { for (const p of v) { sp.push(...p); sc.push(c.r, c.g, c.b); } };
      const quad = (c: THREE.Color, a: number[], b: number[], e: number[], f: number[]) => tri(c, a, b, e, a, e, f);
      for (let j = 0; j < SEG; j++) {
        const [ax, az] = at(i, j), [bx, bz] = at(i, j + 1), [cx, cz] = at(i + 1, j + 1), [ex, ez] = at(i + 1, j);
        for (const [x, z] of [[ax, az], [bx, bz], [cx, cz], [ax, az], [cx, cz], [ex, ez]]) { tp.push(x, 0, z); uv.push(x / span + 0.5, z / span + 0.5); }
        const o0 = depth(i + 1, j), o1 = depth(i + 1, j + 1), i0 = depth(i, j), i1 = depth(i, j + 1), L = 0.75 + hash(j * 3 + i) * 0.35;
        quad(lip, [ex, 0, ez], [cx, 0, cz], [cx, -L, cz], [ex, -L, ez]);
        quad(hash(j + i * 31) > 0.5 ? rock : rock2, [ex * 0.985, -L, ez * 0.985], [cx * 0.985, -L, cz * 0.985], [cx * 0.94, -o1, cz * 0.94], [ex * 0.94, -o0, ez * 0.94]);
        quad(rock2, [ex * 0.94, -o0, ez * 0.94], [cx * 0.94, -o1, cz * 0.94], [bx * 0.94, -i1, bz * 0.94], [ax * 0.94, -i0, az * 0.94]);
        if (i) quad(rock2, [bx, 0, bz], [ax, 0, az], [ax * 0.94, -i0, az * 0.94], [bx * 0.94, -i1, bz * 0.94]);
      }
      const top = new THREE.BufferGeometry();
      top.setAttribute('position', new THREE.Float32BufferAttribute(tp, 3));
      top.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      top.setAttribute('normal', new THREE.Float32BufferAttribute(tp.map((_, k) => (k % 3 === 1 ? 1 : 0)), 3));
      setSurface(top, 'ground');
      const topMesh = new THREE.Mesh(top, this.topMat);
      topMesh.receiveShadow = true;
      const side = new THREE.BufferGeometry();
      side.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
      side.setAttribute('color', new THREE.Float32BufferAttribute(sc, 3));
      side.computeVertexNormals();
      setSurface(side, 'stone');
      const sideMesh = new THREE.Mesh(side, solidMat);
      sideMesh.castShadow = sideMesh.receiveShadow = true;
      g.add(topMesh, sideMesh, buildParts(world.parts.filter((p) => p.ring === i), true));
      if (tufts[i]) g.add(tufts[i]!);
      this.rings.push({ g, vy: 0, spin: (hash(i + 5) - 0.5) * 0.12 });
      this.root.add(g);
    }
  }

  /** Real blades wherever the ground is painted green, except under buildings. */
  private grass(world: World, span: number): (THREE.InstancedMesh | null)[] {
    const c = this.map.image as HTMLCanvasElement, px = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data, R = world.def.R;
    const spots: number[][][] = Array.from({ length: RINGS }, () => []), col = new THREE.Color(), hsl = { h: 0, s: 0, l: 0 };
    const low = world.boxes.filter((b) => b.y - b.hy < 0.3);
    for (let n = 1; n < 26000; n++) {
      const a = hash(n * 3) * 6.283, r = Math.sqrt(hash(n * 3 + 1)) * R * 1.06, x = Math.cos(a) * r, z = Math.sin(a) * r, ring = ringAt(world.def, x, z);
      if (ring >= RINGS) continue;
      const i = (Math.floor((z / span + 0.5) * c.height) * c.width + Math.floor((x / span + 0.5) * c.width)) * 4;
      col.setRGB(px[i] / 255, px[i + 1] / 255, px[i + 2] / 255, THREE.SRGBColorSpace).getHSL(hsl, THREE.SRGBColorSpace);
      if (hsl.h < 0.2 || hsl.h > 0.4 || hsl.s < 0.09 || low.some((b) => Math.abs(b.x - x) < b.hx + 0.1 && Math.abs(b.z - z) < b.hz + 0.1)) continue;
      const v = 0.75 + hash(n * 3 + 2) * 0.5;
      spots[ring].push([x, z, hash(n) * 3.14, 0.7 + hash(n + 9) * 0.8, col.r * v, col.g * v, col.b * v]);
    }
    const o = new THREE.Object3D();
    return spots.map((s) => {
      if (!s.length) return null;
      const m = new THREE.InstancedMesh(blade.clone(), bladeMat, s.length);
      s.forEach(([x, z, t, k, cr, cg, cb], i) => {
        o.position.set(x, 0, z); o.rotation.y = t; o.scale.set(k, k, k); o.updateMatrix();
        m.setMatrixAt(i, o.matrix);
        m.setColorAt(i, col.setRGB(cr, cg, cb));
      });
      m.receiveShadow = true;
      return m;
    });
  }

  update(dt: number, ringsLeft: number, warn: number, time: number): void {
    this.left = ringsLeft;
    this.rings.forEach((r, i) => {
      if (i >= this.left) {
        r.vy -= 16 * dt;
        r.g.position.y += r.vy * dt;
        r.g.rotation.x += r.spin * dt;
        if (r.g.position.y < -160) r.g.visible = false;
      } else if (i === warn) r.g.position.set(Math.sin(time * 47) * 0.07, Math.sin(time * 61) * 0.06, Math.cos(time * 53) * 0.07);
      else r.g.position.set(0, 0, 0);
    });
  }

  dispose(): void {
    dispose(this.root);
    this.map.dispose();
    this.topMat.dispose();
  }
}
