# render/
> L2 | Parent: ../../CLAUDE.md

渲染层。它决定桌上的东西长什么样、镜头摆在哪。它只读对局，从不写对局。
依赖方向：render 只依赖 three，不引用 engine、sim、ai、game。

## 成员清单

world.js: 场景地基。定义交叉点间距 CELL 和桌子、棋盘、木盒的尺寸，提供「棋盘坐标 ↔ 世界坐标」的唯一换算 toWorld/fromWorld。棋盘贴图用画布现画：木纹、九路线、星位、四边的坐标字。它还搭低矮漆木桌、灯光、两侧的圆木盒和选点平面。静止零件按材质和阴影设置合并成一个网格，材质按颜色和粗糙度缓存共用。traySlot 给出盒里第 i 颗子的位置：一圈 6 颗，一圈比一圈高。触屏设备降一档像素比和阴影贴图。
stones.js: 棋子工厂。云子的几何体和黑白两种材质全场只有一份。createStone 造一颗子，颜色记在 userData.color。StoneBatch 黑白各一个实例网格，容量 256；draw 把静止的子按各自的矩阵画进去，装不下的子退回单独绘制。
director.js: 自动导播。它读演出层给的 focus，在 24 个方位里求一个不出桌面、不被棋子挡的机位，用临界阻尼弹簧推拉。三种模式：auto 自动、free 自由（OrbitControls）、top 俯视。auto 下，落子和提子（attack）取侧面特写；待机时横屏绕桌一圈，竖屏只在观众这一侧左右摆；终局（over）绕最后一手转。俯视的高度按画面宽高算，画面的「上」渐渐转成棋盘远端。用户右键拖、滚轮或双指一碰，auto 就交出镜头变成 free。

## 约定

- 每颗子都是独立的 Mesh，位置和缩放记在它身上。停稳时它 visible 为 false，由 StoneBatch 照它的矩阵代画；要动它时先让它现身。这个开关只由 sim/show 的 rest/lift 拨动。
- StoneBatch 的容量按引擎的 500 手上限定：一方最多落 250 子，棋盘上和盒子里加起来不会更多。
- 桌子和木盒不动，所以可以合并。会动的东西不能并进 merged()。
- calm 为真时，俯视和自由模式的机位直接到位；auto 照常推拉。
- 棋盘木纹每次加载用 Math.random 重画，两次截图的木纹不同。比较截图时只看棋子和构图。

[PROTOCOL]: Update this header on change, then check CLAUDE.md
