# 酒途 · Sommelier Path

「红酒师自我养成计划」：把喝酒的喜欢，变成懂酒的体系。

一个离线优先的个人成长系统：每日修行 + 间隔复习 + 盲品训练 + 结构化品鉴笔记 + 技能树 + 等级/成就。数据只存本机，可导出 JSON。

目标平台：Android APK（Capacitor）、可安装 PWA、手表窄屏模式（含指环/手杖传感器输入，真机未验证）。

## 当前状态

- [x] M0 设计定稿与数据表
- [x] M1 手机端闭环
- [x] M2 手表模式 + 传感器输入 + PWA 离线
- [x] M3 Android APK + 文档三格式（md / docx / pdf）

验收证据：`docs/MILESTONES.md` · 架构与扩展点：`docs/ARCHITECTURE.md` · 交付说明：`docs/交付说明.md`（同目录有 docx / pdf）。

## 已实测

| 项目 | 结果 |
|------|------|
| 纯逻辑测试 | `npm test` → 19 / 19 pass |
| 静态构建 | `npm run build` → www/ 14 files，入口与 Service Worker 资源自检通过 |
| 浏览器闭环 | 建档 → 8 张复习 → 5 题盲品全对 → 品鉴笔记 → 领 3 个任务 → 解锁技能 → 刷新持久化 |
| 离线 | 断网刷新仍由 Service Worker 打开 |
| 响应式 | 390 / 360 / 280 宽度无横向溢出；280×280 手表可答题 |
| Android | APK 4.3 MB，包名 `com.avahh.sommelierpath`，compileSdk / targetSdk 35，minSdk 23 |
| 未验证 | 真实指环 / 手杖硬件传感器；无 Android 真机安装冒烟（本机无连接设备） |

## 功能

- **今日**：个人酒标、连续天数、到期卡片、盲品正确率、笔记数、每日 3–4 个任务与今日一句。
- **训练**：SM-2 简化版间隔复习（忘记 / 困难 / 记得 / 简单）、5 题盲品、六维掌握度、可筛选知识库；解锁「酒标解码」有酒标速查。
- **笔记**：酒名 / 酒庄 / 年份 / 类型 / 产区 / 品种 / 评分 / 香气词表 / 结构滑杆 / 配餐 / 手记。
- **成长**：六阶称号、18 节点技能树、14 个成就；升级 +1 技能点，部分成就奖励技能点。
- **数据**：累计数据、14 天经验图、导出 / 复制 / 导入 / 清空、手表模式、传感器授权。
- **内容**：65 张知识卡、16 道盲品题；全部离线，无外部字体、图片或网络请求。

## 运行

```bash
npm install
npm test
npm run build
npm run serve        # http://127.0.0.1:4173
```

浏览器预览也可：`npm run build && python3 -m http.server 4173 -d www`。
手表模式：`http://127.0.0.1:4173/?watch=1`。

## Android

```bash
npx cap sync android
export JAVA_HOME=/opt/homebrew/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home
export ANDROID_HOME=/opt/homebrew/share/android-commandlinetools
cd android && ./gradlew assembleDebug
```

本机已写入 `android/local.properties`（`sdk.dir=/opt/homebrew/share/android-commandlinetools`，不提交）。产物：

`android/app/build/outputs/apk/debug/app-debug.apk`

## 分层（单向依赖）

| 文件 | 层 | 职责 | 副作用 |
|------|----|------|--------|
| `js/data.js` | 内容 | 知识卡、盲品题库、技能树、成就、任务模板、配置 | 无 |
| `js/engine.js` | 纯逻辑 | 等级/经验、SRS、每日任务、盲品、笔记、成就、状态迁移 | 不碰 DOM / 存储 / 真实时钟 / 随机 |
| `js/ui.js` | 渲染 | 视图 HTML、图表、格式化 | 无业务规则 |
| `js/store.js` | 持久化 | localStorage 适配 + 内存回退 | 仅存储 |
| `js/main.js` | 组装 | 路由、事件、真实时钟/随机数、传感器、导入导出 | 所有接线 |

## 扩展点（主循环不动）

- **知识卡**：`js/data.js` 的 `CARDS` 加 `{id, cat, front, back, tip}`；SRS/任务自动纳入。
- **盲品题**：`WINES` 加 `{id, cat, difficulty, prompt, options, answer, clues, explanation, wine}`；`answer` 必须在 `options` 内。
- **技能**：在 `SKILL_BRANCHES` 对应分支加节点；复用既有 `effect.type`（经验倍率、属性倍率、线索、任务槽、解锁、称号）。
- **成就**：`ACHIEVEMENTS` 加通用 `cond`（stat / level / bestStreak / distinctAromas / skills / allAttrs）。
- **任务**：`QUEST_TEMPLATES` 加模板 + 在 `generateQuests` 的轮换表登记。
- **输入设备**：`js/main.js` 的 `SP.Hardware` 注册监听 → 调 `watchMove()` / `watchConfirm()`，核心逻辑不变。

## 设计

- 视觉：酒标 / 酒窖账本。深酒红、陈纸色、金线、宋体标题；唯一记忆点是「个人酒标 + 火漆等级印」。
- 信息密度：分块、留白、每屏一个主动作；列表用账本行而不是同质卡片堆。
- 无外部字体、图片依赖、网络请求；`prefers-reduced-motion` 生效。

## 已知边界

- 指环/手杖只做了浏览器传感器适配与桌面模拟按钮，未在真实硬件上验证。
- 数据是本机 localStorage；换机需导出/导入 JSON。Android WebView 内下载可能受限，提供「复制存档」兜底。
- 无账号 / 云同步 / 社交 / 酒款数据库；这是个人训练工具，不是电商或社区。
- 内容用于学习与个人记录，不替代 WSET/MW 等认证课程；法规与产区细节以官方资料为准。
- APK 是 debug 签名；正式分发需配置 release keystore。
