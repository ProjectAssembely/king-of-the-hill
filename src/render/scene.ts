// Draws whatever View it is given, whether that is the host's game or a guest's mirror of it.

import * as THREE from 'three';
import { GUN_SIDE, GUN_UP, makePlayer } from '../sim/game';
import { trace } from '../sim/physics';
import type { Ev, Pickup, Player, View, World } from '../sim/types';
import { SLIPPER, WEAPONS } from '../sim/weapons';
import { mute } from './build';
import { Fx } from './fx';
import { Island } from './island';
import { Fighter3D, heldModel, shotModel } from './models';

/** Soft cumulus: many faint blobs, brighter toward the top. */
function cloudTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 256;
  const g = c.getContext('2d')!;
  let s = 11;
  const rand = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 150; i++) {
    const x = 256 + (rand() + rand() + rand() - 1.5) * 270, h = 1 - Math.abs(x - 256) / 256, y = 182 - rand() * 112 * h, r = 16 + rand() * 40 * h, v = Math.round(110 + (1 - y / 200) * 190);
    const f = g.createRadialGradient(x, y, 0, x, y, r);
    f.addColorStop(0, `rgba(${v},${v},${v},.3)`); f.addColorStop(1, `rgba(${v},${v},${v},0)`);
    g.fillStyle = f; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  return new THREE.CanvasTexture(c);
}

export class Stage {
  private gl: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(62, 1, 0.1, 420);
  private sun = new THREE.DirectionalLight(0xffffff, 2.5);
  private amb = new THREE.HemisphereLight(0xffffff, 0x8888aa, 1.4);
  private sky: THREE.Mesh<THREE.SphereGeometry, THREE.ShaderMaterial>;
  private clouds: THREE.InstancedMesh;
  private world: World | null = null;
  private island: Island | null = null;
  private fighters = new Map<number, Fighter3D>();
  private shots = new Map<number, THREE.Group>();
  private drops = new Map<number, THREE.Group>();
  private fx = new Fx();
  private shake = 0;
  private time = 0;
  private slow = 0;
  private pmrem!: THREE.PMREMGenerator;
  private env: THREE.WebGLRenderTarget | null = null;
  private dt = 0;
  private tooClose = false;
  private ratio = Math.min(2, window.devicePixelRatio || 1);
  private crownId = -1;
  private chuteMat = new THREE.MeshStandardMaterial({ color: 0xe8e2d2, side: THREE.DoubleSide, roughness: 0.9 });
  private disc = new THREE.RingGeometry(0.75, 1, 40).rotateX(-Math.PI / 2);
  private beam = new THREE.CylinderGeometry(0.5, 0.5, 9, 12, 1, true).translate(0, 4.5, 0);
  private beamMats = new Map<number, THREE.MeshBasicMaterial>();
  private chute = new THREE.SphereGeometry(1, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2);

  constructor(canvas: HTMLCanvasElement) {
    this.gl = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.gl.toneMapping = THREE.ACESFilmicToneMapping;
    this.gl.toneMappingExposure = 1.05;
    this.gl.shadowMap.enabled = true;
    this.gl.shadowMap.type = THREE.PCFShadowMap;
    this.pmrem = new THREE.PMREMGenerator(this.gl);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(4096, 4096);
    this.sun.shadow.bias = -0.0006;
    this.sun.shadow.normalBias = 0.06;
    Object.assign(this.sun.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, near: 10, far: 220 });
    this.sun.position.set(62, 88, 48);
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(300, 24, 16), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false,
      uniforms: { top: { value: new THREE.Color() }, bot: { value: new THREE.Color() }, stars: { value: 0 }, sun: { value: new THREE.Vector3(62, 88, 48).normalize() }, sunC: { value: new THREE.Color() } },
      vertexShader: 'varying vec3 d; void main() { d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform vec3 top, bot, sun, sunC; uniform float stars; varying vec3 d;
        float h(vec3 p) { return fract(sin(dot(p, vec3(12.99, 78.23, 37.72))) * 43758.55); }
        void main() { vec3 n = normalize(d); vec3 c = mix(bot, top, smoothstep(-0.12, 0.6, n.y));
          vec3 g = n * 55.0; float s = step(0.986, h(floor(g))) * smoothstep(0.32, 0.05, length(fract(g) - 0.5));
          float a = max(dot(n, sun), 0.0);
          c += sunC * (smoothstep(0.9988, 0.9994, a) * 1.6 + pow(a, 220.0) * 0.5 + pow(a, 12.0) * 0.16);
          gl_FragColor = vec4(c + s * stars, 1.0);
          #include <colorspace_fragment>
        }`,
    }));
    this.sky.renderOrder = -1;
    this.clouds = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { map: { value: cloudTexture() }, tint: { value: new THREE.Color() } },
      // Always faces the camera; the texture carries the shading.
      vertexShader: `varying vec2 u; varying float f; void main() { u = uv; vec4 c = modelViewMatrix * instanceMatrix * vec4(0, 0, 0, 1);
        vec2 s = vec2(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz)); f = smoothstep(8.0, 34.0, -c.z);
        c.xy += position.xy * s; gl_Position = projectionMatrix * c; }`,
      fragmentShader: `uniform sampler2D map; uniform vec3 tint; varying vec2 u; varying float f; void main() { vec4 t = texture2D(map, u);
        gl_FragColor = vec4(tint * mix(0.62, 1.04, t.r), t.a * f * 0.9);
        #include <colorspace_fragment>
      }`,
    }), 170);
    const o = new THREE.Object3D();
    for (let i = 0; i < 170; i++) {
      const low = i < 110, a = i * 2.399, r = low ? 20 + ((i * 37) % 200) : 110 + ((i * 53) % 130), s = low ? 46 + ((i * 13) % 34) : 34 + ((i * 17) % 40);
      o.position.set(Math.cos(a) * r, low ? -44 - ((i * 7) % 18) : 22 + ((i * 29) % 70), Math.sin(a) * r);
      o.scale.set(s, s * 0.5, 1);
      o.updateMatrix();
      this.clouds.setMatrixAt(i, o.matrix);
    }
    this.clouds.frustumCulled = false;
    this.scene.add(this.sky, this.clouds, this.sun, this.sun.target, this.amb, this.fx.root);
    const fit = () => {
      const w = window.innerWidth, h = window.innerHeight;
      this.gl.setPixelRatio(this.ratio);
      this.gl.setSize(w, h, false);
      this.camera.aspect = w / Math.max(1, h);
      this.camera.updateProjectionMatrix();
    };
    window.addEventListener('resize', fit);
    fit();
    this.refit = fit;
  }
  private refit: () => void;

  private model: { f: Fighter3D; p: Player } | null = null;

  /** The menu's close-up of your own fighter, standing in front of the camera. */
  showcase(color: number | null, hat = 0): void {
    if (this.model && (color === null || this.model.p.color !== color || this.model.p.hat !== hat)) { this.model.f.dispose(); this.model = null; }
    if (color === null || this.model) return;
    const p = makePlayer({ id: -5, name: '', color, hat, bot: true, remote: false }, 1);
    p.grounded = true;
    p.weapon = SLIPPER;
    this.model = { p, f: new Fighter3D(p) };
    this.scene.add(this.model.f.root);
  }

  /** Slides the picture sideways so the menu does not cover the middle of it. */
  shift(part: number): void {
    const w = window.innerWidth, h = window.innerHeight;
    if (part) this.camera.setViewOffset(w, h, -w * part, 0, w, h); else this.camera.clearViewOffset();
  }

  setCrown(id: number): void { this.crownId = id; }

  /** Clears the last round. The new island is built on the next draw. */
  private reset(w: World): void {
    this.island?.dispose();
    for (const f of this.fighters.values()) f.dispose();
    for (const m of [this.shots, this.drops]) { for (const o of m.values()) o.removeFromParent(); m.clear(); }
    this.fighters.clear();
    this.world = w;
    this.island = new Island(w);
    this.scene.add(this.island.root);
    const s = w.def.sky, u = this.sky.material.uniforms;
    u.stars.value = s.stars ? 0.9 : 0;
    (this.clouds.material as THREE.ShaderMaterial).uniforms.tint.value.set(s.cloud);
    u.top.value.copy(mute(s.top, 0.72)); u.bot.value.copy(mute(s.bottom, 0.62)); u.sunC.value.set(s.sun);
    this.scene.fog = new THREE.Fog(u.bot.value.getHex(), 110, 460);
    this.sun.color.set(s.sun); this.sun.intensity = s.sunI * 1.45;
    this.amb.color.set(s.amb); this.amb.groundColor.copy(mute(s.bottom, 0.5)).multiplyScalar(0.6); this.amb.intensity = s.ambI * 0.55;
    // Everything reflects this map's own sky.
    const room = new THREE.Scene(), dome = this.sky.clone();
    dome.position.set(0, 0, 0);
    dome.scale.setScalar(0.3);
    room.add(dome);
    this.env?.dispose();
    this.env = this.pmrem.fromScene(room, 0.02, 0.1, 200);
    this.scene.environment = this.env.texture;
    this.scene.environmentIntensity = s.stars ? 0.9 : 0.6;
  }

  /** Effects for things that just happened. Returns nothing the game depends on. */
  events(evs: Ev[], v: View, meId: number): void {
    const by = (id: number) => v.players.find((p) => p.id === id);
    for (const e of evs) {
      if (e.k === 'shot') {
        const p = by(e.id), w = WEAPONS[e.w];
        this.fighters.get(e.id)?.shot();
        if (!p) continue;
        const c = Math.cos(p.pitch), d: [number, number, number] = [Math.sin(p.yaw) * c, Math.sin(p.pitch), Math.cos(p.yaw) * c];
        const x = p.rx + d[0] * 1.1, y = p.ry + 0.95 + d[1], z = p.rz + d[2] * 1.1;
        if (w.cd > 0.2 && e.w) this.fx.puff(5, x, y, z, 2.5, 0.13, [0xffffff, w.color], { life: 0.3, dir: [d[0] * 4, d[1] * 4, d[2] * 4] });
        if (e.id === meId) this.shake = Math.max(this.shake, w.cd > 0.2 ? 0.12 : 0.05);
      } else if (e.k === 'hit') {
        const p = by(e.id);
        if (!p) continue;
        const big = e.f > 40;
        this.fx.puff(e.f < 8 ? 3 : big ? 40 : 11, p.rx, p.ry + 1, p.rz, big ? 13 : 5, big ? 0.24 : 0.15, big ? [0xff5fa2, 0xffd23f, 0xffffff] : [0xffffff, 0xffe14d, WEAPONS[e.w].color], { life: big ? 0.9 : 0.4 });
        if (big) this.fx.ring(p.rx, p.ry + 1, p.rz, 9, 0xff5fa2);
        if (e.id === meId || e.by === meId) this.shake = Math.max(this.shake, Math.min(0.9, e.f * 0.016));
      } else if (e.k === 'boom') {
        const w = WEAPONS[e.w], juice = w.id === 'melon' ? [0xff5f6f, 0x3fae55, 0xff8f9f] : w.id === 'hole' ? [0x7a3cff, 0xb45cff, 0x1a0b38] : [w.color, 0xffffff, 0xfff0c2];
        if (e.r) {
          this.fx.puff(30, e.x, e.y, e.z, e.r * 2.3, 0.42, juice, { up: 2, life: 0.75, g: 5 });
          this.fx.ring(e.x, e.y + 0.1, e.z, e.r, w.color);
          const d = this.camera.position.distanceTo(new THREE.Vector3(e.x, e.y, e.z));
          this.shake = Math.max(this.shake, Math.min(0.5, 5 / d));
        } else this.fx.puff(5, e.x, e.y, e.z, 3, 0.12, juice, { life: 0.35 });
      } else if (e.k === 'out') {
        const p = by(e.id);
        if (p) { this.fx.puff(34, p.rx, -22, p.rz, 9, 0.8, [p.color, 0xffffff, p.color], { up: 17, g: 14, life: 1.5 }); this.fx.ring(p.rx, -20, p.rz, 12, p.color); }
      } else if (e.k === 'pick') {
        const p = by(e.id);
        if (p) this.fx.puff(e.w === SLIPPER ? 40 : 9, p.rx, p.ry + 1, p.rz, 5, 0.12, [WEAPONS[e.w].color, 0xffffff], { up: 2, life: 0.6 });
      } else if (e.k === 'fall' && this.world) {
        const r = (this.world.def.R * (e.ring + 1)) / 6;
        for (let i = 0; i < 26; i++) { const a = (i / 26) * 6.283; this.fx.puff(4, Math.cos(a) * r, -0.5, Math.sin(a) * r, 4, 0.6, [0xe8ddd0, this.world.def.rock, 0xffffff], { up: 2, life: 1.1 }); }
        this.shake = 0.8;
      } else if (e.k === 'over') {
        const p = by(e.id);
        if (p) for (let i = 0; i < 4; i++) this.fx.puff(40, p.rx, p.ry + 2.6, p.rz, 6, 0.13, [0xff5a4f, 0x3fa7ff, 0xffc52e, 0x4fcf6b, 0xff7fc0], { up: 8, g: 11, life: 2.2 });
      }
    }
  }

  private syncDrop(k: Pickup): void {
    let g = this.drops.get(k.id);
    const special = k.w === SLIPPER;
    if (!g) {
      g = new THREE.Group();
      const m = heldModel(k.w);
      m.name = 'item';
      m.scale.setScalar(special ? 1.9 : 1.55);
      let bm = this.beamMats.get(k.w);
      if (!bm) this.beamMats.set(k.w, (bm = new THREE.MeshBasicMaterial({ color: special ? 0xffd23f : WEAPONS[k.w].color, transparent: true, opacity: special ? 0.42 : 0.2, depthWrite: false, side: THREE.DoubleSide })));
      const beam = new THREE.Mesh(this.beam, bm), ring = new THREE.Mesh(this.disc, bm), chute = new THREE.Mesh(this.chute, this.chuteMat);
      beam.name = 'beam'; chute.name = 'chute';
      if (special) beam.scale.set(1.8, 4, 1.8);
      chute.scale.set(1.5, 1, 1.5); chute.position.y = 2.6; chute.castShadow = true;
      ring.position.y = 0.06;
      g.add(m, beam, ring, chute);
      this.drops.set(k.id, g);
      this.scene.add(g);
    }
    g.position.set(k.x, k.y, k.z);
    const item = g.getObjectByName('item')!;
    item.position.y = 0.95 + Math.sin(this.time * 3 + k.id) * 0.12;
    item.rotation.y = this.time * 2 + k.id;
    g.getObjectByName('chute')!.visible = !k.landed;
    g.visible = k.life > 5 || Math.sin(this.time * 14) > -0.3;
    if (special && Math.random() < 24 * this.dt) this.fx.puff(1, k.x, k.y + 1, k.z, 1.6, 0.1, [0xffd23f, 0xff8fc0, 0xffffff], { up: 2.2, life: 0.9 });
  }

  draw(v: View, meId: number, dt: number): void {
    this.time += dt;
    this.dt = dt;
    if (v.world !== this.world) this.reset(v.world);
    this.island!.update(dt, v.world.ringsLeft, v.warn, this.time);

    for (const p of v.players) {
      let f = this.fighters.get(p.id);
      if (!f) { this.fighters.set(p.id, (f = new Fighter3D(p))); this.scene.add(f.root); }
      f.setCrown(p.id === this.crownId);
      f.update(p, dt, p.id === meId, this.time);
      if (p.id === meId && this.tooClose) f.root.visible = false;
      if (p.alive && p.stun > 0.05 && Math.hypot(p.vx, p.vz) > 9) { if (Math.random() < dt * 28) this.fx.puff(1, p.rx, p.ry + 0.8, p.rz, 0.6, 0.2, p.stun > 1.2 ? [0xff5fa2, 0xffd23f] : [0xffffff], { life: 0.45 }); }
      else if (p.alive && p.stun <= 0 && Math.hypot(p.vx, p.vz) > 13 && Math.random() < dt * 60) this.fx.puff(1, p.rx, p.ry + 0.3 + Math.random(), p.rz, 0.4, 0.15, [0xffffff, 0xdfeaf2], { life: 0.4, grow: 1 });
      else if (p.alive && p.grounded && Math.hypot(p.vx, p.vz) > 7 && Math.random() < dt * 9) this.fx.puff(1, p.rx, p.ry + 0.1, p.rz, 0.7, 0.13, [0xffffff], { life: 0.35, up: 0.6 });
    }
    for (const [id, f] of this.fighters) if (!v.players.some((p) => p.id === id)) { f.dispose(); this.fighters.delete(id); }

    const seen = new Set<number>();
    for (const s of v.projs) {
      seen.add(s.id);
      let g = this.shots.get(s.id);
      if (!g) { this.shots.set(s.id, (g = shotModel(s.w))); this.scene.add(g); }
      g.position.set(s.x, s.y, s.z);
      const id = WEAPONS[s.w].id;
      if (s.stuck) {
        const hole = g.getObjectByName('void')!, z = 1.1 + Math.sin(this.time * 18) * 0.12;
        hole.visible = true; hole.scale.setScalar(z);
        if (Math.random() < 70 * dt) { const a = Math.random() * 6.283, r = 4 + Math.random() * 4; this.fx.puff(1, s.x + Math.cos(a) * r, s.y + Math.random() * 2, s.z + Math.sin(a) * r, 0, 0.16, [0xb45cff, 0x7a3cff, 0xffffff], { dir: [-Math.cos(a) * r * 2.4, 0, -Math.sin(a) * r * 2.4], life: 0.5 }); }
      } else {
        const yaw = Math.atan2(s.vx, s.vz);
        g.rotation.order = 'YXZ';
        if (['plunger', 'freeze', 'duck', 'glove', 'boombox', 'blower'].includes(id)) g.rotation.set(-Math.atan2(s.vy, Math.hypot(s.vx, s.vz)), yaw, 0);
        else if (id === 'bowling') g.rotation.set(this.time * 16, yaw, 0);
        else if (id === 'slipper') g.rotation.set(0.2, this.time * 19, 0.3);
        else if (id === 'piano') g.rotation.set(this.time * 3 + s.id, yaw, this.time * 2);
        else if (id === 'tuna') g.rotation.set(Math.sin(this.time * 24) * 0.25, yaw + this.time * 9, 0);
        else if (id !== 'bubble') g.rotation.set(this.time * 13 + s.id, yaw, 0);
        // Sound waves and gusts spread out as they go.
        const age = (g.userData.age = (g.userData.age ?? 0) + dt);
        if (id === 'boombox') g.scale.setScalar(0.35 + age * 3.2);
        if (id === 'blower') { g.scale.setScalar(0.6 + age * 2.4); g.rotation.z = this.time * 9 + s.id; if (Math.random() < 14 * dt) this.fx.puff(1, s.x, s.y, s.z, 0.8, 0.14, [0xffffff], { life: 0.25, grow: 1.5 }); }
        if (id === 'slipper' && Math.random() < 90 * dt) this.fx.puff(2, s.x, s.y, s.z, 1.5, 0.2, [0xff5fa2, 0xffd23f, 0xffffff], { life: 0.6 });
        else if (id === 'duck' || id === 'freeze') { if (Math.random() < 30 * dt) this.fx.puff(1, s.x, s.y, s.z, 0.5, 0.14, [0xffffff, WEAPONS[s.w].color], { life: 0.4 }); }
      }
    }
    for (const [id, o] of this.shots) if (!seen.has(id)) { o.removeFromParent(); this.shots.delete(id); }
    for (const k of v.picks) this.syncDrop(k);
    for (const [id, g] of this.drops) if (!v.picks.some((k) => k.id === id)) { g.removeFromParent(); this.drops.delete(id); }

    if (this.model) {
      const { f, p } = this.model, at = new THREE.Vector3(1.75, -0.95, -6.6).applyQuaternion(this.camera.quaternion).add(this.camera.position);
      p.rx = at.x; p.ry = at.y; p.rz = at.z;
      p.yaw = Math.atan2(this.camera.position.x - at.x, this.camera.position.z - at.z) + Math.sin(this.time * 0.8) * 0.5;
      f.update(p, dt, true, this.time);
    }
    this.fx.update(dt);
    this.clouds.rotation.y += dt * 0.006;
    this.sky.position.copy(this.camera.position);
    this.shake = Math.max(0, this.shake - dt * 1.8);
    const s = this.shake * 0.35, cam = this.camera.position.clone();
    if (s) this.camera.position.add(new THREE.Vector3(Math.sin(this.time * 71) * s, Math.sin(this.time * 83) * s, Math.sin(this.time * 67) * s));
    this.gl.render(this.scene, this.camera);
    this.camera.position.copy(cam);

    // Struggling graphics card: trade sharpness for smoothness, one step at a time.
    this.slow = dt > 0.024 && dt < 0.2 ? this.slow + dt : Math.max(0, this.slow - dt * 2);
    if (this.slow > 2 && this.sun.shadow.mapSize.x > 2048) { this.sun.shadow.mapSize.set(2048, 2048); this.sun.shadow.map?.dispose(); this.sun.shadow.map = null; this.slow = 0; }
    else if (this.slow > 2.5 && this.ratio > 0.6) { this.ratio *= 0.8; this.slow = 0; this.refit(); }
  }

  /** Third-person camera over the right shoulder. Returns the aim that hits the crosshair. */
  follow(v: View, p: Player, yaw: number, pitch: number, dt: number): { yaw: number; pitch: number } {
    const c = Math.cos(pitch), fx = Math.sin(yaw) * c, fy = Math.sin(pitch), fz = Math.cos(yaw) * c;
    const sx = -Math.cos(yaw) * 0.75, sz = Math.sin(yaw) * 0.75, oy = p.ry + 1.95;
    const side = Math.max(0, trace(v.world, p.rx, oy, p.rz, p.rx + sx, oy, p.rz + sz, 0.2) - 0.05), ox = p.rx + sx * side, oz = p.rz + sz * side;
    const far = 5.4, t = trace(v.world, ox, oy, oz, ox - fx * far, oy - fy * far, oz - fz * far, 0.2);
    const back = Math.max(0.6, far * t);
    // Backed into a wall: hide your own fighter rather than fill the screen with their hat.
    this.tooClose = back < 1.9;
    this.camera.position.set(ox - fx * back, Math.max(oy - fy * back, p.ry + 0.3), oz - fz * back);
    this.camera.lookAt(this.camera.position.x + fx, this.camera.position.y + fy, this.camera.position.z + fz);
    const fov = 64 + Math.min(16, Math.hypot(p.vx, p.vz) * 0.35);
    this.camera.fov += (fov - this.camera.fov) * Math.min(1, 6 * dt);
    this.camera.updateProjectionMatrix();

    const cp = this.camera.position, L = 70;
    let hit = L * trace(v.world, cp.x, cp.y, cp.z, cp.x + fx * L, cp.y + fy * L, cp.z + fz * L);
    for (const q of v.players) {
      if (q === p || !q.alive) continue;
      const dx = q.rx - cp.x, dy = q.ry + 0.9 - cp.y, dz = q.rz - cp.z, along = dx * fx + dy * fy + dz * fz;
      if (along > back && along < hit && Math.hypot(dx - fx * along, (dy - fy * along) * 0.6, dz - fz * along) < 0.6) hit = along;
    }
    hit = Math.max(hit, back + 3);
    const ax = cp.x + fx * hit - (p.rx - Math.cos(yaw) * GUN_SIDE), ay = cp.y + fy * hit - (p.ry + GUN_UP), az = cp.z + fz * hit - (p.rz + Math.sin(yaw) * GUN_SIDE);
    return { yaw: Math.atan2(ax, az), pitch: Math.atan2(ay, Math.hypot(ax, az)) };
  }

  orbit(angle: number, dist: number, height: number, tx = 0, ty = 0, tz = 0, ease = 1): void {
    const want = new THREE.Vector3(tx + Math.sin(angle) * dist, ty + height, tz + Math.cos(angle) * dist);
    this.camera.position.lerp(want, ease);
    this.camera.lookAt(tx, ty, tz);
    this.camera.fov = 55;
    this.camera.updateProjectionMatrix();
  }

}
