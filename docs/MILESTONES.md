# 里程碑与验收记录

> 规则：每个里程碑的 Done 必须可机器或清单判定；未过验收不开下一阶段。

## M0 · 设计定稿（完成）

- [x] 数据表：65 张知识卡、16 道盲品题、18 个技能节点、14 个成就、6 类任务模板、6 个等级称号
- [x] 状态模型与迁移策略
- [x] 纯逻辑契约（engine 注入 now/rng，无 DOM/存储/真实随机）
- [x] 视觉 tokens 与记忆点（个人酒标 + 火漆印）

## M1 · 手机端闭环（完成）

- [x] `npm test` 全绿：19 / 19（5 个数据用例 + 14 个引擎用例）
- [x] `npm run build` 产出 `www/`，入口 / SW / manifest 自检通过（14 files, 14 cached, 3 icons）
- [x] 真实浏览器完成：建档 → 复习 8 张卡 → 盲品 5 题 → 保存笔记 → 领取 3 个任务 → 解锁技能
- [x] 刷新后名字 / 经验 / 笔记 / 技能保留；导出 / 粘贴导入路径可恢复
- [x] 三个视口无横向溢出：390×844、360×780、280×653

## M2 · 手表 / PWA（完成）

- [x] `?watch=1` 显示表盘视图，280×280 可完成选题 / 确认 / 显示答案
- [x] 指环/手杖模拟按钮可操作；传感器全 null / 全 0 不误触
- [x] Service Worker 缓存入口与全部静态资源；断网刷新可开
- [x] iOS 传感器权限按钮存在（真机未验证，已标注）

## M3 · Android 与交付（完成）

- [x] `capacitor.config.json` webDir=www，appId `com.avahh.sommelierpath`
- [x] `./gradlew assembleDebug` → BUILD SUCCESSFUL；APK 4.3 MB
- [x] `unzip -l` 含 web 资源；`sw.js` 内含 `sommelier-path-v1.0.0` 标记
- [x] README / ARCHITECTURE / 交付说明（md + docx + pdf）
- [x] 工程 git 仓库零脏文件；父仓库 `.gitignore` 与 `topic-map.json` 已登记

## 实测记录

| 项目 | 命令 / 方法 | 结果 |
|------|-------------|------|
| 逻辑测试 | `npm test` | 19 / 19 pass |
| 构建 | `npm run build` | 14 files，14 cached，3 icons |
| 浏览器闭环 | Chromium 390×844 | 建档、8 复习、5 盲品（100%）、1 笔记、3 任务、1 技能、刷新持久化 |
| 导入 | 复制存档 → 粘贴导入 | 成功恢复，回到今日 |
| 离线 | CDP Network offline + reload | Service Worker 打开成功 |
| 视口 | 390 / 360 / 280 | `scrollWidth - innerWidth = 0` |
| 手表 | 280×280 `?watch=1` | 4 选项、确认、对错反馈、总高 281px |
| Android | `./gradlew assembleDebug` | BUILD SUCCESSFUL（85 tasks，21 executed / 64 up-to-date） |
| APK | `aapt dump badging` | versionName 1.0、minSdk 23、targetSdk 35、包名正确 |
| 传感器 | 表格/模拟按钮 | 代码守卫存在；真实硬件未验证 |
| 文档 | PDF / DOCX | PDF 7 页，封面 + 速览 + 正文；DOCX 4 表 / 19 标题 |

## 未完成 / 边界

- 真实指环/手杖硬件传感器未验证（无设备）。
- Android 真机安装冒烟未做（`adb devices` 为空）。
- 正式发布需 release keystore 与商店素材。
