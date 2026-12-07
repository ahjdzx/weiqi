# sim/
> L2 | Parent: ../../CLAUDE.md

演出层。它把引擎已经判定的一手棋演出来。胜负在记录里，这里只决定怎么演。
依赖方向：sim → render → three；sim 只从 engine 取坐标换算 fileOf/rankOf。sim 不引用 ai、game；它读走法记录，从不写回对局。

## 成员清单

show.js: 导演台 Stage，演出层对外的唯一入口。每一手是一个生成器协程，update(dt) 推进，dt 为 0 时全场静止。落子：棋子从 2.4 高处落下，压扁弹一下，扬一点尘。提子：被吃的子一颗颗沿弧线飞进木盒，边飞边缩小。停一手只留一小段停顿。它把 focus 交给导播：attack（落子、提子）、settle（这一手演完）、idle（停一手、开局）；终局的 over 由 main 给。reset 按棋盘重摆，并撤掉上一局盒子里的子。
fx.js: 特效 Effects，只有 puff 扬尘：实例化的公告板小方片，受阻力减速、受重力下沉，不钻进桌面。没有尘时整个网格不画。粒子用 Math.random，不占用对局的种子随机流。

## 约定

- 合批：子一停稳就 rest（藏起来，交给 render/stones 的 StoneBatch 代画）；要动它时先 lift，动完再 rest。只有 rest/lift 能拨 visible，批次在 update 里按 dirty 重画。
- 木盒按子的颜色分：被提的白子进 trays.w，黑子进 trays.b，一盒里有几颗，这一方就被提了几颗。盒里的子记在 boxed，新一局时一起撤掉。
- 演出里影响观感的随机（落下时转多少角度）用 Stage 的种子随机数 rng；纯粒子抖动用 Math.random。
- calm 为真（系统要求减少动态效果）时，每段补间和停顿时长为 0，子直接画在终点。tween 在时长为 0 时必须直接取终点值。

[PROTOCOL]: Update this header on change, then check CLAUDE.md
