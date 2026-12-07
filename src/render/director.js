/**
 * [INPUT]: 依赖 three 与 OrbitControls；读取演出层给的 focus（只读）和相机当前的视野、宽高比。不引用本项目的其他模块，桌面尺寸以常量 BOUND/IDLE/TOP 写在本文件。
 * [OUTPUT]: 导出 Director（setMode 三种模式 auto/free/top、calm 减少动态效果、update、obstacles 回调、onUserTakeover 回调）
 * [POS]: render 的摄影师。演出层只说「现在发生什么」（focus），机位怎么摆由它决定；用临界阻尼弹簧平滑推拉。
 *        机位是照 16:10 横屏调的；竖屏时俯视按屏宽算高度，待机只在观众这一侧左右摆，跟拍沿视线拉远。
 *        与姊妹作「沙场点兵」同一套弹簧、选机位、俯视扶正和触屏接管；入座机位、点兵构图和镜头抖动是军棋特有的，这里没有。
 * [PROTOCOL]: Update this header on change, then check CLAUDE.md
 */
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

// 机位活动范围：桌面上空
const BOUND = { x: 10.5, z: 12 };
const IDLE = { radius: 13.5, height: 11.5, squash: 0.55 }; // 待机环绕：椭圆，长轴朝向观众
// 俯视：高度按画面算，刚好装下。纵向连上下界面留的边一起装（横屏下与原先固定的 19 高相同）；横向在宽屏上连两侧木盒一起装，竖屏上只保棋盘
const TOP = { depth: 13.1, wide: 17.4, narrow: 10.2, lean: 0.105, look: new THREE.Vector3(0, 0, 0.2) };
const WIDE = Math.tan((19 * Math.PI) / 180) * 1.6; // 调机位时（16:10、38° 视野）水平半视角的正切

class Spring3 {
  constructor(v) {
    this.x = v.clone();
    this.v = new THREE.Vector3();
  }
  step(target, dt, time) {
    const w = 1 / time;
    const a = target.clone().sub(this.x).multiplyScalar(w * w).addScaledVector(this.v, -2 * w);
    this.v.addScaledVector(a, dt);
    this.x.addScaledVector(this.v, dt);
    return this.x;
  }
  snap(v) {
    this.x.copy(v);
    this.v.set(0, 0, 0);
  }
}

export class Director {
  constructor(camera, dom) {
    this.camera = camera;
    this.mode = "auto";
    this.eye = new Spring3(new THREE.Vector3(0, 13, 13));
    this.look = new Spring3(new THREE.Vector3(0, 0, 0));
    this.orbit = 0.6;
    this.tilt = 0; // 0 = 画面上方是天，1 = 画面上方是棋盘远端（俯视）
    this.controls = new OrbitControls(camera, dom);
    this.controls.enableDamping = true;
    this.controls.maxPolarAngle = Math.PI * 0.47;
    this.controls.minDistance = 4;
    this.controls.maxDistance = 30;
    this.controls.enabled = false;
    this.onUserTakeover = null;
    this.calm = false; // 系统要求减少动态效果：固定机位（俯视）直接到位，不滑过去
    dom.addEventListener("pointerdown", (e) => {
      if (this.mode === "auto" && e.button === 2) this.setMode("free");
    });
    dom.addEventListener("wheel", () => {
      if (this.mode === "auto") this.setMode("free");
    });
    // 触屏没有右键和滚轮：双指一碰就交给自由视角（单指留给点棋子）
    dom.addEventListener("touchstart", (e) => {
      if (this.mode === "auto" && e.touches.length >= 2) this.setMode("free");
    }, { passive: true });
  }

  setMode(mode) {
    this.mode = mode;
    this.controls.enabled = mode === "free";
    if (mode === "free") {
      // OrbitControls 假定上方是天
      this.tilt = 0;
      this.camera.up.set(0, 1, 0);
      this.controls.target.copy(this.look.x);
      this.camera.position.copy(this.eye.x);
    }
    this.onUserTakeover?.(mode);
  }

  // 机位求解：在主体周围 24 个方位里挑一个——不出桌面、视线不被棋子挡、构图合适、尽量少转
  solve(subject, { dist, elev, prefer = null, sideways = false, weight = 4, exclude = [] }) {
    const here = this.eye.x.clone().sub(subject).setY(0);
    const hereAz = Math.atan2(here.x, here.z);
    const obstacles = (this.obstacles?.() || []).filter((a) => !exclude.includes(a));
    let best = null;
    for (let k = 0; k < 24; k++) {
      const az = (k / 24) * Math.PI * 2;
      const dir = new THREE.Vector3(Math.sin(az), 0, Math.cos(az));
      const eye = subject.clone().addScaledVector(dir, dist * Math.cos(elev)).setY(subject.y + dist * Math.sin(elev));
      let score = 0;
      // 出界
      const ex = Math.max(0, Math.abs(eye.x) - (BOUND.x - 0.5)) + Math.max(0, Math.abs(eye.z) - (BOUND.z - 0.5));
      score += ex * 40;
      // 遮挡：视线上有别的棋子
      for (const o of obstacles) {
        for (let i = 2; i < 12; i++) {
          const p = subject.clone().lerp(eye, i / 12);
          if (p.y > o.position.y + 1.05) break;
          if (Math.hypot(p.x - o.position.x, p.z - o.position.z) < 0.5) {
            score += 5;
            break;
          }
        }
      }
      // 构图偏好
      if (prefer) {
        const d = dir.dot(prefer);
        score += (sideways ? Math.abs(d) : 1 - d) * weight;
      }
      // 连续性：少转动
      let turn = Math.abs(az - hereAz) % (Math.PI * 2);
      if (turn > Math.PI) turn = Math.PI * 2 - turn;
      score += turn * 1.5;
      if (!best || score < best.score) best = { score, eye, dir, az };
    }
    return best;
  }

  // 事件变化时重新定镜；离当前机位太远就直接切过去
  frame(f) {
    const up = new THREE.Vector3(0, 0.45, 0);
    if (f.kind === "attack" && f.at) {
      // 落子与提子：取侧面，把落点和周围的子一起框进来
      const shot = this.solve(f.at, { dist: 6.6, elev: 0.6, prefer: f.dir, sideways: true, weight: 6, exclude: [f.actor] });
      return { eye: shot.eye, look: f.at.clone().add(up), time: 0.45 };
    }
    return null;
  }

  // 每帧：按当前镜头推拉
  update(dt, focus, playing) {
    if (this.mode === "free") {
      this.controls.update();
      this.eye.snap(this.camera.position);
      this.look.snap(this.controls.target);
      return;
    }
    let eye, look, time = 1.1;
    // 水平、垂直半视角的正切。竖屏比调机位时窄：特写沿视线拉远一些（封顶 1.25 倍），免得主体挤出画面
    const tanV = Math.tan((this.camera.fov * Math.PI) / 360), tanH = tanV * this.camera.aspect;
    const pullBack = Math.min(1.25, Math.max(1, WIDE / tanH));
    let pull = 1;
    if (this.mode === "top") {
      const height = Math.max(TOP.depth / (2 * tanV), (this.camera.aspect > 1 ? TOP.wide : TOP.narrow) / (2 * tanH));
      eye = new THREE.Vector3(0, height, TOP.look.z + height * TOP.lean);
      look = TOP.look;
      time = 0.6;
    } else {
      this.orbit += dt * (playing ? 0.05 : 0.12);
      const f = focus || { kind: "idle" };
      if (f !== this.lastFocus) {
        this.lastFocus = f;
        this.current = this.frame(f);
        if (this.current) {
          if (this.current.eye.distanceTo(this.eye.x) > 9) {
            // 切镜：像剪辑一样直接跳到新机位
            this.eye.snap(this.current.eye);
            this.look.snap(this.current.look);
          }
        }
      }
      const c = this.current;
      if (c && c.eye) {
        eye = c.eye;
        look = c.look;
        time = c.time;
        pull = pullBack;
      } else if (f.kind === "over" && f.at) {
        const r = 6;
        eye = new THREE.Vector3(f.at.x + Math.sin(this.orbit * 3) * r, 4.2, f.at.z + Math.cos(this.orbit * 3) * r);
        look = f.at.clone().add(new THREE.Vector3(0, 0.5, 0));
        time = 1.2;
      } else {
        // 横屏绕桌一圈；竖屏只在观众这一侧左右摆：转到侧面，棋盘就只剩一小条
        const az = this.camera.aspect < 1 ? Math.sin(this.orbit) * 0.5 : this.orbit;
        eye = new THREE.Vector3(Math.sin(az) * IDLE.radius * IDLE.squash, IDLE.height, Math.cos(az) * IDLE.radius);
        look = new THREE.Vector3(0, 0, 0);
        time = f.kind === "settle" ? 1.6 : 1.3;
      }
      // 机位始终留在桌面上空，并保持足够的俯角
      eye = look.clone().addScaledVector(eye.clone().sub(look), pull);
      eye.x = Math.max(-BOUND.x, Math.min(BOUND.x, eye.x));
      eye.z = Math.max(-BOUND.z, Math.min(BOUND.z, eye.z));
      const horiz = Math.hypot(eye.x - look.x, eye.z - look.z);
      eye.y = Math.max(eye.y, look.y + horiz * 0.5, 3);
      // 被夹回桌面范围后若离看点太近，就沿视线往后、往上退
      const away = eye.clone().sub(look);
      if (away.length() < 5.5) eye.copy(look).addScaledVector(away.normalize(), 5.5);
    }
    if (this.calm && this.mode !== "auto") {
      this.eye.snap(eye);
      this.look.snap(look);
    }
    // 俯视时画面的「上」是棋盘远端，不是天：否则机位在收敛途中稍偏一点，整个画面就会歪
    this.tilt += ((this.mode === "top" ? 1 : 0) - this.tilt) * (1 - Math.exp(-dt * 6));
    this.camera.up.set(0, 1 - this.tilt, -this.tilt).normalize();
    this.camera.position.copy(this.eye.step(eye, dt, time));
    this.camera.lookAt(this.look.step(look, dt, time * 0.8));
  }
}
