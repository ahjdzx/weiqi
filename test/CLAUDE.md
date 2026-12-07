# test/
> L2 | Parent: ../CLAUDE.md

测试。全部用 Node 直接运行，不需要浏览器，不依赖测试框架。只覆盖 engine、ai、game 三层纯逻辑；画面在浏览器里人工或用 playwright-cli 验证。`npm test` 先跑规则关卡，再跑 AI 关卡；CI 部署前也跑这两关。

## 成员清单

engine.test.mjs: 规则关卡。自检与记谱、提子（单子、连成一体的两子）、自杀与「能提子就不算自杀」、打劫与停一手解劫、数子（中间的空地不算）、停一手的计数与终局。
ai.test.mjs: AI 关卡。整盘下得完、步数在保底内、终局有数子结果、一整盘 30 秒内；同一种子复现同一盘；换几个种子都能下完；按脚本重放 10 步后局面一致。

[PROTOCOL]: Update this header on change, then check CLAUDE.md
