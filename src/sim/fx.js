/**
 * [INPUT]: 依赖 three；依赖 render/world 的 groundAt（粒子落地高度）。
 * [OUTPUT]: 导出 Effects（puff 扬尘、update、clear）。
 * [POS]: sim 的特效。纯表现：粒子用 Math.random，不占用对局的种子随机流，也不影响任何状态。
 *        show 决定什么时候放什么，这里只管放得好看。围棋只有落子和提子扬起的一点尘。
 * [PROTOCOL]: Update this header on change, then check CLAUDE.md
 */
import * as THREE from "three";
import { groundAt } from "../render/world.js";

function softDot() {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d");
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.5, "rgba(255,255,255,0.45)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const up = (y) => new THREE.Vector3(0, y, 0);

export class Effects {
  constructor(scene, camera) {
    this.scene = scene;
    this.camera = camera;
    this.dot = softDot();
    this.parts = [];
    // 扬尘：实例化的公告板小方片。没有尘时整个不画，省一次绘制
    this.dustMax = 400;
    this.dust = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.dot, transparent: true, depthWrite: false, color: "#d9c3a0", opacity: 0.55 }), this.dustMax);
    this.dust.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.dust.count = 0;
    this.dust.visible = false;
    this.dust.frustumCulled = false;
    scene.add(this.dust);
    this.m = new THREE.Matrix4();
    this.s = new THREE.Vector3();
  }

  puff(at, count = 26, power = 1) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = (0.6 + Math.random() * 1.4) * power;
      this.parts.push({ p: at.clone().add(up(0.05)), v: new THREE.Vector3(Math.cos(a) * sp, 0.4 + Math.random() * 0.9 * power, Math.sin(a) * sp), age: 0, life: 0.9 + Math.random() * 0.7, size: 0.25 + Math.random() * 0.35 });
    }
  }

  update(dt) {
    let nd = 0;
    const camQ = this.camera.quaternion;
    this.parts = this.parts.filter((pt) => (pt.age += dt) < pt.life);
    for (const pt of this.parts) {
      const t = pt.age / pt.life;
      // 扬尘：受阻力减速、受重力下沉，不钻进桌面
      pt.v.multiplyScalar(1 - 2.2 * dt);
      pt.v.y -= 0.6 * dt;
      pt.p.addScaledVector(pt.v, dt);
      const g = groundAt(pt.p.x, pt.p.z) + 0.05;
      if (pt.p.y < g) pt.p.y = g;
      if (nd >= this.dustMax) continue;
      this.s.setScalar(pt.size * (1 + t * 2.2) * (1 - t * 0.3));
      this.m.compose(pt.p, camQ, this.s);
      this.dust.setMatrixAt(nd++, this.m);
    }
    this.dust.count = nd;
    this.dust.visible = nd > 0;
    this.dust.instanceMatrix.needsUpdate = true;
  }

  clear() {
    this.parts = [];
  }
}
