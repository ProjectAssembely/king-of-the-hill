// Turns lists of coloured primitives into a few merged meshes with physically based shading.
// Brick, planks, concrete, stone, tiles and leaves are drawn by the shader itself, so there are
// no texture files and nothing ever looks stretched.

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { Builder, type Piece } from '../sim/kit';
import type { Part, Surface } from '../sim/types';

const ID: Record<Surface, number> = { plain: 0, brick: 1, wood: 2, concrete: 3, stone: 4, metal: 5, glass: 6, leaf: 7, tile: 8, ground: 9 };

const GLSL = `
  varying vec3 vP; varying vec3 vN; varying float vM;
  float sH, sR, sK;
  float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
  float fbm(vec2 p) { return vn(p) * 0.55 + vn(p * 2.13 + 7.1) * 0.29 + vn(p * 4.37 + 3.3) * 0.16; }
  // Height is in metres; the bump step turns it into light and shade.
  vec3 surface(vec3 c) {
    vec3 n = abs(vN); vec2 u = n.y > 0.75 ? vP.xz : n.x > n.z ? vP.zy : vP.xy;
    float px = max(length(dFdx(u)), length(dFdy(u)));
    float near = 1.0 - smoothstep(0.02, 0.12, px), mid = 1.0 - smoothstep(0.12, 0.6, px);
    float m = floor(vM + 0.5), blot = fbm(u * 0.45);
    sH = 0.0; sR = 0.62; sK = 0.0;
    if (m == 1.0) {
      vec2 b = u / vec2(0.62, 0.24); b.x += 0.5 * mod(floor(b.y), 2.0);
      vec2 f = abs(fract(b) - 0.5); float mortar = max(smoothstep(0.455, 0.49, f.x), smoothstep(0.40, 0.47, f.y)) * mid;
      c *= mix(1.0, 0.72 + 0.5 * h21(floor(b)), mid); c = mix(c, vec3(0.62, 0.59, 0.55), mortar * 0.75);
      sH = -mortar * 0.012 + vn(u * 26.0) * 0.004 * near; sR = 0.9;
    } else if (m == 2.0) {
      float row = u.y / 0.34, id = h21(vec2(floor(row), 3.0)), gap = smoothstep(0.44, 0.49, abs(fract(row) - 0.5)) * mid;
      float grain = fbm(vec2(u.x * 1.3 + id * 20.0, u.y * 24.0));
      c *= (0.72 + 0.34 * id) * mix(1.0, 0.72 + 0.56 * grain, near) * (1.0 - 0.6 * gap);
      sH = -gap * 0.012 + grain * 0.004 * near; sR = 0.8;
    } else if (m == 3.0) {
      vec2 f = abs(fract(u / vec2(3.4, 3.6)) - 0.5); float seam = max(smoothstep(0.488, 0.497, f.x), smoothstep(0.488, 0.497, f.y)) * mid;
      c *= 0.82 + 0.3 * blot; c *= 1.0 - 0.3 * seam; c *= 0.95 + 0.1 * vn(u * 30.0) * near;
      sH = -seam * 0.01 + vn(u * 34.0) * 0.0025 * near; sR = 0.88;
    } else if (m == 4.0) {
      float r = fbm(u * 1.5), s = fbm(u * 7.0); c *= 0.6 + 0.5 * r + 0.28 * s * mid; sH = (r * 0.09 + s * 0.03 * mid); sR = 0.95;
    } else if (m == 5.0) { c *= 0.92 + 0.14 * blot; sR = 0.32; sK = 0.55; }
    else if (m == 6.0) { c = mix(c * 0.28, vec3(0.05, 0.08, 0.11), 0.45); sR = 0.06; sK = 0.35; }
    else if (m == 7.0) {
      vec3 q = vP * 7.0; float l = vn(q.xy + q.z) * 0.5 + vn(q.zy * 1.7 - q.x) * 0.5; c *= mix(0.95, 0.42 + 1.15 * l, mid); sH = l * 0.07 * mid; sR = 0.85;
    } else if (m == 8.0) {
      vec2 t = vec2(u.x / 0.42, vP.y / 0.24); t.x += 0.5 * mod(floor(t.y), 2.0); vec2 f = fract(t);
      float edge = smoothstep(0.82, 1.0, f.y) * mid; c *= mix(1.0, 0.75 + 0.45 * h21(floor(t)), mid) * (1.0 - 0.45 * edge); sH = (1.0 - f.y) * 0.02 * mid; sR = 0.75;
    } else if (m == 9.0) {
      float g = fbm(u * 3.2), s = fbm(u * 15.0); c *= 0.66 + 0.36 * blot + 0.26 * g * mid + 0.16 * s * near; sH = g * 0.03 * mid + s * 0.012 * near; sR = 0.96;
    } else { c *= 0.96 + 0.07 * vn(u * 40.0) * near; sH = vn(u * 60.0) * 0.0006 * near; }
    return c;
  }
  vec3 bumped(vec3 n, vec3 p, float face) {
    vec3 sx = dFdx(p), sy = dFdy(p), r1 = cross(sy, n), r2 = cross(n, sx); float det = dot(sx, r1) * face;
    vec3 g = sign(det) * (dFdx(sH) * r1 + dFdy(sH) * r2);
    return normalize(abs(det) * n - clamp(g, -abs(det) * 1.2, abs(det) * 1.2));
  }`;

/** Adds the procedural surfaces to a standard material. */
export function surfaced(m: THREE.MeshStandardMaterial): THREE.MeshStandardMaterial {
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float mat; varying vec3 vP; varying vec3 vN; varying float vM;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = position; vN = normal; vM = mat;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${GLSL}`)
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = surface(diffuseColor.rgb);')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = sR;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = sK;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = bumped(normal, -vViewPosition, faceDirection);');
  };
  return m;
}

export const solidMat = surfaced(new THREE.MeshStandardMaterial({ vertexColors: true }));
const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true });

const wobble = (x: number, y: number, z: number) => Math.sin(x * 3.1 + y * 1.7) * 0.5 + Math.sin(y * 4.3 + z * 2.9) * 0.3 + Math.sin(z * 5.7 - x * 4.1) * 0.35;
function lumpy(g: THREE.BufferGeometry, p: Part, amount: number): THREE.BufferGeometry {
  g.deleteAttribute('uv'); g.deleteAttribute('normal');
  g = mergeVertices(g, 1e-4);
  const a = g.getAttribute('position');
  for (let i = 0; i < a.count; i++) {
    const x = a.getX(i), y = a.getY(i), z = a.getZ(i), k = 1 + wobble(x * 1.6 + p.x, y * 1.6 + p.y, z * 1.6 + p.z) * amount;
    a.setXYZ(i, x * k, y * k, z * k);
  }
  g.computeVertexNormals();
  return g;
}

function shape(p: Part, kind: Surface, big: boolean): THREE.BufferGeometry {
  if (p.g === 'box') {
    const least = Math.min(p.sx, p.sy, p.sz);
    return least > (big ? 0.28 : 0.1) ? new RoundedBoxGeometry(p.sx, p.sy, p.sz, 1, Math.min(0.07, least * 0.14)) : new THREE.BoxGeometry(p.sx, p.sy, p.sz);
  }
  if (p.g === 'cyl') return new THREE.CylinderGeometry(p.sx * (p.top ?? 1), p.sx, p.sy, p.seg ?? 20);
  if (p.g === 'cap') return new THREE.CapsuleGeometry(p.sx, Math.max(0.01, p.sy - 2 * p.sx), 5, 16).scale(1, 1, p.sz / p.sx);
  if (p.g === 'torus') return new THREE.TorusGeometry(p.sx, p.sy, 8, 24);
  if (p.g === 'ball') {
    const g = kind === 'leaf' ? lumpy(new THREE.IcosahedronGeometry(1, 5), p, 0.13) : p.seg ? lumpy(new THREE.IcosahedronGeometry(1, 3), p, 0.16) : new THREE.SphereGeometry(1, 20, 14);
    return g.scale(p.sx, p.sy, p.sz);
  }
  const x = p.sx / 2, y = p.sy / 2, z = p.sz / 2, g = new THREE.BufferGeometry();
  const v = [[-x, -y, -z], [x, -y, -z], [x, -y, z], [-x, -y, z], [-x, y, 0], [x, y, 0]];
  const f = [3, 2, 5, 3, 5, 4, 1, 0, 4, 1, 4, 5, 0, 3, 4, 2, 1, 5, 0, 1, 2, 0, 2, 3];
  g.setAttribute('position', new THREE.Float32BufferAttribute(f.flatMap((i) => v[i]), 3));
  g.computeVertexNormals();
  return g;
}

const GLASS = new Set([0xbfe9ff, 0x6fb7d8, 0x7fd8ff]);
const hsl = { h: 0, s: 0, l: 0 };

/** What a piece of scenery is made of, when the map does not say. */
function guess(p: Part): Surface {
  if (GLASS.has(p.c)) return 'glass';
  new THREE.Color(p.c).getHSL(hsl, THREE.SRGBColorSpace);
  const { h, s, l } = hsl, deg = h * 360;
  if (p.seg === 6) return 'stone';
  if (p.g === 'ball' && !p.noLine && (p.sx > 0.5 && ((deg > 75 && deg < 170 && s > 0.2) || p.c === 0xff9ec4 && p.sx > 0.7))) return 'leaf';
  if (p.g === 'wedge' || (p.g === 'cyl' && p.seg === 4)) return 'tile';
  if (deg > 14 && deg < 42 && s > 0.22 && l < 0.64) return 'wood';
  if (s < 0.16 && l < 0.8) return p.g === 'cyl' && p.sx < 0.6 ? 'metal' : 'concrete';
  return p.g === 'box' && p.sx > 2.4 && p.sy > 2 ? 'concrete' : 'plain';
}

/** Takes the edge off cartoon colours, so light and material do more of the work. */
export function mute(c: number, k = 0.7): THREE.Color {
  const o = new THREE.Color(c);
  o.getHSL(hsl, THREE.SRGBColorSpace);
  return o.setHSL(hsl.h, hsl.s * k, hsl.l > 0.9 ? hsl.l * 0.93 : hsl.l * 0.95, THREE.SRGBColorSpace);
}

const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1);
const place = (p: Part) => m4.compose(new THREE.Vector3(p.x, p.y, p.z), q.setFromEuler(e.set(p.rx, p.ry, p.rz, 'YXZ')), one);

function textMesh(p: Part): THREE.Mesh {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = Math.max(64, Math.round((512 * p.sy) / p.sx));
  const g = c.getContext('2d')!;
  let size = c.height * 0.9;
  g.font = `${size}px "Lilita One"`;
  size *= Math.min(1, 490 / g.measureText(p.text!).width);
  g.font = `${size}px "Lilita One"`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = `#${p.c.toString(16).padStart(6, '0')}`;
  g.fillText(p.text!, 256, c.height / 2 + size * 0.04);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(p.sx, p.sy), p.glow
    ? new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false })
    : new THREE.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: 0.7 }));
  mesh.applyMatrix4(place(p));
  mesh.userData.own = true;
  return mesh;
}

/** Merges parts into at most two meshes (plus one per sign). `big` is scenery. */
export function buildParts(parts: Part[], big = false): THREE.Group {
  const solid: THREE.BufferGeometry[] = [], glow: THREE.BufferGeometry[] = [], out = new THREE.Group();
  for (const p of parts) {
    if (p.g === 'text') { out.add(textMesh(p)); continue; }
    const kind = p.m ?? (big && !p.glow ? guess(p) : 'plain'), base = shape(p, kind, big);
    base.applyMatrix4(place(p));
    const g = base.index ? base.toNonIndexed() : base;
    g.deleteAttribute('uv');
    const col = p.glow ? new THREE.Color(p.c) : mute(p.c, big ? 0.68 : 0.85);
    const n = g.getAttribute('position').count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) col.toArray(a, i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    if (!p.glow) g.setAttribute('mat', new THREE.BufferAttribute(new Float32Array(n).fill(ID[kind]), 1));
    (p.glow ? glow : solid).push(g);
  }
  if (solid.length) {
    const m = new THREE.Mesh(mergeGeometries(solid), solidMat);
    m.castShadow = m.receiveShadow = true;
    out.add(m);
  }
  if (glow.length) out.add(new THREE.Mesh(mergeGeometries(glow), glowMat));
  return out;
}

export function buildPiece(...pieces: Piece[]): THREE.Group {
  const b = new Builder(() => 0);
  b.at(0, 0, 0, ...pieces);
  return buildParts(b.parts);
}

/** Tags a whole geometry with one surface. */
export function setSurface(g: THREE.BufferGeometry, s: Surface): void {
  g.setAttribute('mat', new THREE.BufferAttribute(new Float32Array(g.getAttribute('position').count).fill(ID[s]), 1));
}

/** Frees geometry and one-off textures; shared materials stay. */
export function dispose(o: THREE.Object3D): void {
  o.traverse((c) => {
    if (!(c instanceof THREE.Mesh)) return;
    c.geometry.dispose();
    if (c instanceof THREE.InstancedMesh) c.dispose();
    if (c.userData.own) { (c.material.map as THREE.Texture | null)?.dispose(); c.material.dispose(); }
  });
  o.removeFromParent();
}
