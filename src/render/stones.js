/**
 * [INPUT]: 依赖 three
 * [OUTPUT]: 导出 STONE_R、createStone（一颗围棋子：扁圆的云子）、StoneBatch（静止棋子的合批绘制）
 * [POS]: render 的棋子工厂。黑子亮黑、白子温润米白，微微高出棋盘一点，落下来会压扁一点点。
 *        几何体与材质全场共用一份。静止的子由 StoneBatch 黑白各画一次；正在演出的子单独画。
 * [PROTOCOL]: Update this header on change, then check CLAUDE.md
 */
import * as THREE from "three";

export const STONE_R = 0.42;

const GEO = new THREE.SphereGeometry(STONE_R, 24, 16).scale(1, 0.52, 1);
const MAT = {
  b: new THREE.MeshStandardMaterial({ color: "#17181c", roughness: 0.22, metalness: 0.08 }),
  w: new THREE.MeshStandardMaterial({ color: "#efeadd", roughness: 0.38, metalness: 0.02 }),
};
// 一方一盘最多落 250 子（引擎 500 手封顶），棋盘上的和盒子里的加起来不会更多
const CAPACITY = 256;

export function createStone(color) {
  const m = new THREE.Mesh(GEO, MAT[color]);
  m.castShadow = true;
  m.receiveShadow = true;
  m.userData.color = color;
  return m;
}

// ---- 合批：一颗子一次绘制太贵，静止的子按颜色并成两个实例网格 ----
// 每颗子仍是独立的 Mesh，位置、缩放都记在它身上；静止时把它藏起来，由批次照它的矩阵代画。
export class StoneBatch {
  constructor(scene) {
    this.mesh = {};
    for (const c of ["b", "w"]) {
      const m = new THREE.InstancedMesh(GEO, MAT[c], CAPACITY);
      m.castShadow = true;
      m.receiveShadow = true;
      m.count = 0;
      m.frustumCulled = false; // 子都在桌上；包围球随子增减而变，不值得每次重算
      scene.add(m);
      this.mesh[c] = m;
    }
  }

  // stones：静止的子（visible 为 false）。装不下的子退回单独绘制
  draw(stones) {
    const n = { b: 0, w: 0 };
    for (const s of stones) {
      const c = s.userData.color;
      if (n[c] >= CAPACITY) {
        s.visible = true;
        continue;
      }
      s.updateMatrix();
      this.mesh[c].setMatrixAt(n[c]++, s.matrix);
    }
    for (const c of ["b", "w"]) {
      this.mesh[c].count = n[c];
      this.mesh[c].visible = n[c] > 0;
      this.mesh[c].instanceMatrix.needsUpdate = true;
    }
  }
}
