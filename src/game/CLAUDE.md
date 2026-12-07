# game/
> L2 | Parent: ../../CLAUDE.md

对局层。它把裁判（engine）和棋手（ai）串成一盘棋。仍然是纯逻辑。
依赖方向：game → ai → engine。

## 成员清单

match.js: 一盘对局的全部状态和唯一的落子入口 commit()。commit 再查一遍合法性，非法就抛错；它调引擎走这一手，配上解说和胜率，记进 log。startTurn 在回合开始时定下这一手用的设置：重放时按脚本，平时按界面当前值，有变化就记进脚本。decide 是 AI 思考的生成器，main 按时间片推进它。branch 让重放途中被用户改动的对局从此按现在的玩法走。runSync 一口气下完整盘，给测试用。

## 约定

- 对局脚本 = 种子 + 初始设置 + 事件。事件只有两种：设置改动 settings（temperature、depth）和人类落子 human（落点或停一手）。传回 createMatch 就能精确重放。
- 设置从下一回合生效，记在那一手的 ply 上。
- 选步的随机流是 makeRng(seed).fork("choice")，整盘一条。
- 重放到人类落子时，若那一点已不合法，就不按脚本走，交回给这一方的控制者。
- 胜率：终局时按胜负取 1、0 或 0.5；否则取电脑给的值，夹在 0.02..0.98 之间。

[PROTOCOL]: Update this header on change, then check CLAUDE.md
