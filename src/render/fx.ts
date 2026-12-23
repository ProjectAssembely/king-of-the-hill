// Puffs, sparks, confetti and shock rings. One instanced mesh, so hundreds cost one draw call.

import * as THREE from 'three';

const MAX = 700;
interface Bit { x: number; y: number; z: number; vx: number; vy: number; vz: number; s: number; grow: number; life: number; max: number; g: number }

export class Fx {
  root = new THREE.Group();
  private bits: Bit[] = [];
  private next = 0;
  private mesh: THREE.InstancedMesh;
  private rings: { m: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>; t: number; r: number }[] = [];
  private o = new THREE.Object3D();
  private col = new THREE.Color();
  private torus = new THREE.TorusGeometry(1, 0.07, 6, 40);

  constructor() {
    this.mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(2.6, 2.6), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, 
      vertexShader: `varying vec2 u; varying vec3 c; varying float a; void main() {
        u = uv * 2.0 - 1.0; c = instanceColor; float s = length(instanceMatrix[0].xyz); a = instanceMatrix[0].x < 0.0 ? 0.0 : 1.0;
        vec4 p = modelViewMatrix * vec4(instanceMatrix[3].xyz, 1.0); a *= smoothstep(0.6, 2.5, -p.z); p.xy += position.xy * s; gl_Position = projectionMatrix * p; }`,
      // A lit ball of smoke with a soft edge.
      fragmentShader: `varying vec2 u; varying vec3 c; varying float a; void main() {
        float r = length(u); if (r > 1.0) discard; float l = 0.72 + 0.34 * clamp(u.y * 0.8 + u.x * 0.3, -1.0, 1.0);
        gl_FragColor = vec4(c * l, smoothstep(1.0, 0.25, r) * 0.8 * a);
        #include <colorspace_fragment>
      }`,
    }), MAX);
    this.mesh.frustumCulled = false;
    for (let i = 0; i < MAX; i++) {
      this.bits.push({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, s: 0, grow: 0, life: 0, max: 1, g: 0 });
      this.mesh.setColorAt(i, this.col.set(0xffffff));
    }
    this.root.add(this.mesh);
  }

  puff(n: number, x: number, y: number, z: number, speed: number, size: number, colors: number[], o: { up?: number; g?: number; life?: number; dir?: [number, number, number]; grow?: number } = {}): void {
    for (let k = 0; k < n; k++) {
      const i = this.next = (this.next + 1) % MAX, b = this.bits[i];
      const a = Math.random() * 6.283, u = Math.random() * 2 - 1, h = Math.sqrt(1 - u * u), v = speed * (0.4 + Math.random() * 0.8), d = o.dir;
      b.x = x; b.y = y; b.z = z;
      b.vx = Math.cos(a) * h * v + (d ? d[0] : 0); b.vy = u * v + (o.up ?? 0) + (d ? d[1] : 0); b.vz = Math.sin(a) * h * v + (d ? d[2] : 0);
      b.s = size * (0.6 + Math.random() * 0.8); b.max = b.life = (o.life ?? 0.6) * (0.7 + Math.random() * 0.6); b.g = o.g ?? 0; b.grow = o.grow ?? 0;
      this.mesh.setColorAt(i, this.col.set(colors[(Math.random() * colors.length) | 0]));
    }
    this.mesh.instanceColor!.needsUpdate = true;
  }

  ring(x: number, y: number, z: number, r: number, c: number): void {
    const m = new THREE.Mesh(this.torus as THREE.BufferGeometry, new THREE.MeshBasicMaterial({ color: c, transparent: true, depthWrite: false }));
    m.position.set(x, y, z);
    m.rotation.x = Math.PI / 2;
    this.root.add(m);
    this.rings.push({ m, t: 0, r });
  }

  update(dt: number): void {
    const o = this.o;
    this.bits.forEach((b, i) => {
      if (b.life <= 0) o.scale.setScalar(0);
      else {
        b.life -= dt;
        b.vy -= b.g * dt;
        const k = Math.exp(-2.2 * dt);
        b.vx *= k; b.vz *= k; if (!b.g) b.vy *= k;
        b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
        const t = Math.max(0, b.life / b.max);
        o.position.set(b.x, b.y, b.z);
        o.scale.setScalar(b.s * Math.min(1, t * 2.2) * (1 + b.grow * (1 - t)));
      }
      o.updateMatrix();
      this.mesh.setMatrixAt(i, o.matrix);
    });
    this.mesh.instanceMatrix.needsUpdate = true;
    this.rings = this.rings.filter((r) => {
      r.t += dt * 2.6;
      const s = r.r * (1 - (1 - r.t) ** 3);
      r.m.scale.set(s, s, 2);
      r.m.material.opacity = 1 - r.t;
      if (r.t < 1) return true;
      r.m.removeFromParent();
      r.m.material.dispose();
      return false;
    });
  }
}
