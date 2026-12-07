# 围起来 - 会自己下完一整盘 9 路围棋的 3D 桌面对战
three 0.186.1 + vite 8.3.8 + 原生 ES 模块（无框架、无构建期代码生成）+ Node 直接跑测试（CI 用 Node 22）

<directory>
src/engine/ - 裁判：9 路围棋规则、提子、打劫、数子、终局。纯逻辑，一个文件
src/ai/ - 棋手：种子随机数、势力图估值、候选打分与温度抽选、儿童版解说
src/game/ - 一盘棋：串起裁判与棋手。commit() 是唯一能改变对局状态的入口
src/sim/ - 演出：把已判定的一手棋演出来（协程、落子弹跳、提子飞盒、扬尘）
src/render/ - 画面：桌子与棋盘、木盒、云子与合批、自动导播
src/ui/ - 覆盖在画布上的界面：只有样式
src/main.js - 总控：回合流程、人类落子、界面绑定
test/ - 规则关卡、AI 关卡
</directory>

<config>
package.json - 脚本：dev、build、preview、test
vite.config.js - 打包时站点路径为 /weiqi/（可用 BASE_PATH 覆盖），开发时为根路径
index.html - 页面骨架：画布、胜率条、左侧设置、右侧战报、解说牌、终局弹窗
.github/workflows/deploy.yml - 推送 main 后：跑测试 → 构建 → 发布到 GitHub Pages
PRODUCT.md - 产品事实：给谁用、做什么、必须守住的约束、没定下来的事。做产品取舍前先读它
</config>

<law>
依赖严格单向：engine ← ai ← game ← main；engine ← render ← sim ← main。render、sim 不引用 ai、game。ui 只有样式，不含逻辑。
没有暗棋：棋盘对双方全公开。电脑读的是对局状态本身，文字和胜率只有一份。
演出不改对局：sim、render 只读走法记录。胜负永远由 engine 判定。
随机可复现：选步只从 game/match 的种子流（种子派生的 choice 流）取数。同一种子加同一份对局脚本，复现同一盘棋。粒子、木纹用 Math.random，不影响对局。
</law>

## 与姊妹作的对照

沙场点兵是系列的代码标准。下面是有意保留的差别，一条一行：

- 没有 sim/physics.js：围棋子不会倒，被提的子按补间动画飞进木盒。
- fx 只有 puff 扬尘：没有爆炸、火球、黑烟、冲击环和闪光。
- 导播没有入座机位、点兵构图和镜头抖动，只有 auto/free/top 三种模式；要求机位的焦点只有 attack（落子、提子），idle、settle、over 用固定构图。
- 导播的 BOUND/IDLE/TOP 数值按围棋桌调过，不与军棋共用。
- calm 管得更宽：落子、提子演出直接到位；沙场点兵的 calm 只管点兵挪子。
- 静止的子由 render/stones 的 StoneBatch 合批，黑白各画一次；沙场点兵是把人偶零件烘成一个网格。
- 木盒是圆盒，收子按一圈 6 颗叠放（traySlot）；不是 3 × 9 的格子托盘。
- 选步的种子流是整盘一条 choice 流，不按步派生：电脑只在思考的最后一步取一次随机数。
- 没有 `.dock`、开局牌和 `body[data-mode]`：解说牌自己定位，没有入座流程。
- 规则说明用 `.rules .roles` 的五个圆牌，没有 `.rank` 等级表；设置主区四个选项，排成两列两行。
- 「停一手」在暂停那一行里，人类执子时才起作用。
- 黑白两方沿用 `.red`/`.black` 的类名：黑方用 `.red` 那一侧，白方用 `.black` 那一侧。
- ai/rng.js 的代码与标准一字不差；L3 头里只写「选步」，因为围棋没有布阵和抽样。

[PROTOCOL]: Update this header on change, then check CLAUDE.md
