# Prime Mark UI 系统规范

> 目标：把现有 8,737 行 `style.css` 里叠加的三套视觉语言收敛成一套——**Codex 式极简排版 + 克制的玻璃材质**，并让玻璃强度完全可调。

## 1. 三层材质模型

| 层 | 覆盖范围 | 材质 | 是否可调 |
| --- | --- | --- | --- |
| **纸面层** | 编辑区、设置内容区、历史面板正文、导出预览 | 实心 `--surface`，永不透明、永不加模糊 | 只跟随主题 |
| **玻璃外壳** | 侧栏、标题栏、底部状态栏 | 玻璃材质 `--glass-*` | 强度可调（见 §3） |
| **瞬时浮层** | 命令面板、确认弹窗、导出下拉、toast、右键菜单 | 玻璃材质 + 更高阴影 | 与外壳共用一套参数 |

铁律：**正文所在的平面不允许出现任何透明或模糊**。玻璃只用来标识"这是容器，不是内容"，这既是 Apple 的使用逻辑，也是中文阅读对比度的底线。

## 2. 令牌

### 2.1 颜色（7 级中性 + 1 强调 + 2 语义）

| 令牌 | 亮色 | 暗色 | 用途 |
| --- | --- | --- | --- |
| `--fg-1` | `#14161a` | `#f2f4f7` | 标题、正文强调 |
| `--fg-2` | `#33373d` | `#d3d7dd` | 正文 |
| `--fg-3` | `#5c626b` | `#a4aab3` | 次要文字 |
| `--fg-4` | `#8a9099` | `#7c838c` | 占位、元信息 |
| `--line-1` | `rgba(0,0,0,.06)` | `rgba(255,255,255,.07)` | 发丝分隔线 |
| `--line-2` | `rgba(0,0,0,.10)` | `rgba(255,255,255,.12)` | 控件描边 |
| `--surface` | `#fbfbfd` | `#16181c` | 纸面 |
| `--surface-sunken` | `#f4f5f7` | `#1b1e23` | 凹陷区（代码块底） |
| `--accent` | `#5b7cfa` | `#7c96ff` | 唯一点击色 |
| `--success` / `--error` | `#3f8f5f` / `#d4544f` | 同色提亮 12% | 语义反馈，禁用大色块 |

淘汰：`--primary`、`--accent-soft`、`--sidebar-*`、`--titlebar-*`、`--tok-*` 之外的零散色。**现状 558 处硬编码色（264 种）全部并入此表**，多出来的色一律视为 bug。

### 2.2 字号（6 档，禁止半像素）

| 令牌 | 值 | 用途 |
| --- | --- | --- |
| `--fs-1` | 11px / 等宽 | 元信息、字数、快捷键提示 |
| `--fs-2` | 12px | 辅助文字、标签 |
| `--fs-3` | 13px | **UI 基准**：按钮、菜单、列表、设置项 |
| `--fs-4` | 15px | 面板标题 |
| `--fs-5` | 17px | 编辑器正文（默认，可调 15–20） |
| `--fs-6` | 22px | 一级标题 |

删除 9 / 10 / 10.5 / 11.5 / 13.5 等 7 个字面量档位。

### 2.3 间距（4pt 网格）

`--sp-1..8` = 4 / 8 / 12 / 16 / 20 / 24 / 32 / 48。禁用 2、5、6、10、14。

### 2.4 圆角（3 档）

`--r-1` 8px（控件、标签）· `--r-2` 12px（卡片、面板）· `--r-3` 16px（窗口、浮层）。
删除 `--radius-lg: 9999px` 这种语义错位，胶囊改用 `--r-pill: 999px` 并仅用于标签与分段控件。

### 2.5 阴影

`--shadow-1`（浮层）`0 8px 28px -8px rgba(16,18,24,.18)` · `--shadow-2`（模态）`0 24px 64px -20px rgba(16,18,24,.28)`。暗色下改用纯黑 + 更强 alpha。单层柔和阴影，禁止现在这种 3–4 层堆叠。

### 2.6 文案克制（硬规则）

界面上不写副标题。层级靠分组间距、对齐轴、发丝线表达，不靠一句话解释。

- 常驻文字只有三类：**标签**（这一项是什么）、**数值**（当前取值）、**状态**（开/关、当前生效）。
- 解释性内容一律收进标签后的 ⓘ 图标，hover / focus 才出现，不放两行小字。
- 只有当"不说就会被误解"时才写提示：影响范围（如"不影响导出 PDF"）、代价（如"需重启"）、下限（如"低于 45% 会锁住"）。这类提示也进 ⓘ，不占版面。
- 禁止的写法：`主题、排版与材质。所有改动即时生效，无需重启。`、`先选一个接近的，再用下面四项微调`。
- 自检：把界面上所有 12px 灰字删掉，如果还能正确操作，就该删。

## 3. 可调玻璃系统（核心）

### 3.1 两种实现，默认走 β

| | α 真玻璃（透出桌面） | β 仿玻璃（默认） |
| --- | --- | --- |
| 实现 | 窗口 `transparent` + `macOSPrivateApi` + `window-vibrancy` 挂 `NSVisualEffectView` | 窗口不透明，玻璃层 = 半透明白底 + 内高光 + 噪点 + 1px 描边 + `backdrop-filter` |
| 壁纸是否透出 | 是，并被系统真实模糊 | 否 |
| 可调性 | **只能离散档位**（材质 thin/regular/thick，滑杆无法连续作用到系统材质上） | **完全连续可调**（滑杆全部生效） |
| 代价 | 窗口圆角与投影要自绘；主题切换有闪烁风险；外接屏色彩管理差异大 | 无原生风险；壁纸不会透出 |

结论：**默认 β，α 作为「透出桌面」开关**，用户打开后才切到原生材质并回落到三档预设。这样"可调"是连续的，又保留了真材质选项。

### 3.2 参数表

| 设置键 | 范围 | 默认 | 作用 |
| --- | --- | --- | --- |
| `appearance.glass.enabled` | bool | `true` | 总开关，关闭后所有玻璃退化为实色 |
| `appearance.glass.mode` | `simulated` \| `native` | `simulated` | β / α |
| `appearance.glass.blur` | 0–40 px | 24 | α 下仅作用于浮层（系统材质固定） |
| `appearance.glass.tint` | 0–100 % | 62 | 玻璃底色不透明度；越低越通透，但会联动抬升文字对比度补偿 |
| `appearance.glass.saturate` | 100–200 % | 150 | 玻璃后的色彩饱和度 |
| `appearance.glass.noise` | 0–8 % | 3 | 噪点强度，压掉大面积渐变的塑料感 |
| `appearance.glass.nativeMaterial` | `off` \| `thin` \| `regular` \| `thick` | `regular` | 仅 α 生效 |

### 3.3 预设（设置里给四个胶囊，比滑杆更好选）

| 预设 | blur | tint | saturate | noise |
| --- | --- | --- | --- | --- |
| 通透 | 12 | 40% | 120% | 2% |
| 标准 | 24 | 62% | 150% | 3% |
| 磨砂 | 36 | 86% | 170% | 5% |
| 关闭 | 0 | 100% | 100% | 0% |

### 3.4 CSS 落地

```css
:root {
  --glass-blur: 24px;
  --glass-tint: 62%;
  --glass-saturate: 150%;
  --glass-noise-opacity: 0.03;
  --glass-fill: color-mix(in srgb, var(--surface) var(--glass-tint), transparent);
  --glass-stroke: color-mix(in srgb, var(--fg-2) 12%, transparent);
  --glass-highlight: rgba(255, 255, 255, 0.5);
}

/* 外壳：侧栏 / 标题栏 / 状态栏 / 设置壳；浮层共用同一套 --glass-fill */
[data-glass="on"] .shell-panel,
[data-glass="on"] .overlay-card {
  position: relative;
  background: var(--glass-fill);
  -webkit-backdrop-filter: blur(var(--glass-blur)) saturate(var(--glass-saturate));
  backdrop-filter: blur(var(--glass-blur)) saturate(var(--glass-saturate));
}

.shell-panel::before,         /* 顶部 sheen：上白下透渐变，替代单条 inset 高光线 */
.overlay-card::before {
  content: ''; position: absolute; inset: 0;
  pointer-events: none; border-radius: inherit;
  background: linear-gradient(180deg, var(--glass-highlight), transparent 42%);
}

.shell-panel::after,          /* 噪点：一片 SVG feTurbulence，全局复用 */
.overlay-card::after {
  content: ''; position: absolute; inset: 0;
  pointer-events: none; border-radius: inherit;
  opacity: var(--glass-noise-opacity);
  background-image: url("data:image/svg+xml,...");
  mix-blend-mode: overlay;
}

/* 内容层浮在高光与噪点之上 */
.shell-panel > *, .overlay-card > * { position: relative; z-index: 1; }
```

浮层（命令面板卡片 / 导出下拉 / 右键菜单 / 字数弹板）模糊取 `blur(var(--glass-blur) * 1.2)`、阴影 `--shadow-1`；命令面板的压暗遮罩保持纯 scrim，玻璃只挂在 `.command-palette-panel` 卡片上。Toast 是不透明深色药丸（`--fg-1` 92% 底、`--bg-page` 字、全圆角，error 走 `--error` 92% 白字），不挂玻璃材质与高光/噪点。

运行时由设置面板直接改 `document.documentElement.style.setProperty('--glass-blur', v + 'px')`，无需重建 DOM；`mode: native` 时通过 Tauri command 调原生材质，并把 `--glass-fill` 压到 30% 以下。

### 3.5 守卫（必须实现，否则会翻车）

- **对比度**：`tint` 每降低 10%，`--fg-1/--fg-2` 向纯黑/纯白反向补偿一档；低于 45% 时禁止再降（滑杆截断并提示"再低会看不清字"）。
- **面积配额**：单帧内 `backdrop-filter` 总面积不超过视口 35%；命令面板打开时暂停外壳模糊（避免双层叠加掉帧）。
- **性能降级**：窗口失焦时去掉模糊只留 tint；`prefers-reduced-transparency: reduce` 或用户开了系统"降低透明度"时强制 `enabled = false`。
- **动效**：`glass` 参数变化用 160ms 过渡，`prefers-reduced-motion` 下取 0。
- **老系统**：不支持 `backdrop-filter` 时（旧 WebKit）整体退回实色 + 1px 描边，不留半透明残影。

### 3.6 设置面板结构（`外观 → 材质`）

```
材质              [ 开 / 关 ]
预设              ( 通透 ) ( 标准 ) ( 磨砂 ) ( 关闭 )
─────────────────────────────
模糊              ●──────────  24 px
底色浓度          ─────●─────  62 %
饱和度            ────●──────  150 %
噪点              ──●────────  3 %
[ ] 透出桌面（原生材质，需重启生效）
─────────────────────────────
预览：一张 160×96 的玻璃卡片，实时反映当前参数
```

需要新增 i18n 键：`settings.appearance.glass.*`（约 12 条），持久化落在 `settings.appearance.glass`，`services/browser-adapter.js` 与 `src-tauri/src/config.rs` 的默认值同步加。

## 4. 迁移映射

| 旧 | 新 | 处理 |
| --- | --- | --- |
| `--primary` / `--accent` / `--accent-soft` | `--accent` | 合并为一个强调色 |
| `--sidebar-*`（5 个） | `--glass-*` + `--fg-*` | 侧栏改玻璃层 |
| `--titlebar-*`（2 个） | `--glass-*` + `--fg-*` | 同上 |
| `--radius-lg: 9999px` | `--r-pill` | 语义拆分 |
| 558 处硬编码色 | 令牌 | 分三批：外壳 → 编辑器 → 设置面板，每批跑一次 4 套主题截图对比 |
| `.settings-workspace .settings-content` ×9 | 单一规则 | 合并后用截图回归 |

## 5. 分期

| 阶段 | 内容 | 验收 |
| --- | --- | --- |
| **P0** | 建令牌表、替换外壳与编辑器硬编码色、字号/间距/圆角收敛 | 4 套主题 × 6 个界面截图无溢出、无破版；`npm test` 294 通过 |
| **P1** | 抽 `Dialog / Popover / Palette` 原语，9 个浮层改用同一套 | 每层 Escape、遮罩点击、焦点陷阱一致 |
| **P2** | 玻璃层 + §3 全部参数 + 设置面板「材质」分组 + 预览 | 滑杆实时生效；对比度守卫生效；失焦降级生效 |
| **P3** | 主界面重排：正文行宽改 `min(46rem, 100%)`、标题层级拉开、首页空状态统一对齐轴、字体子集打包 | 1440 / 1728 / 2560 三种宽度下阅读行宽 30–38 字 |

## 6. 落地状态

| 项 | 状态 | 位置 |
| --- | --- | --- |
| 令牌层（§2 全部） | 已落 | `frontend/src/style.css` 顶部 `:root`，颜色从主题注入变量派生，四套主题自动跟随 |
| 玻璃层（§3.4） | 已落 | `style.css` 末尾 `[data-glass="on"]` 区块；侧栏/标题栏/状态栏/设置壳/浮层 |
| 参数与守卫（§3.2 / §3.5） | 已落 | `frontend/src/modules/glass.js`（钳制、预设匹配、写 CSS 变量），设置里滑杆实时生效 |
| 设置面板「材质」分组（§3.6） | 已落 | `modules/settings.js` 外观页；开关 + 四预设 + 四滑杆 |
| 设置控件去硬编码 | 已落 | 开关的「开」从写死 `#9aa0a8` 改为 `--accent`，下拉/滑杆走令牌 |
| 设置页布局收敛 | 已落 | `style.css` 唯一权威块：左导航 212px + 单列 720 + 44px 发丝线行 + 去卡片 + 窄屏收图标列 |
| 文案克制（§2.6） | 已落 | `.settings-section-desc / .settings-row-desc / .settings-tab-desc` 一律 `display:none`，说明进 ⓘ tooltip |
| 原生控件跟随明暗 | 已落 | `[data-theme-variant] { color-scheme }`，滑杆/下拉/滚动条不再在暗色下发白 |
| 前台令牌化（编辑器/侧栏/状态栏/浮层） | P0 三批已落 | 中性文字灰→`--fg-1/2/3/4`、纸面/凹陷底→`--surface`/`--surface-sunken`、描边→`--line-1/2`、强调→`--accent`/`--accent-soft`、语义→`--success`/`--error`/`--warning`；状态软底/浅描边按 error 参照 `color-mix` 从 success/error/warning 派生；抬高面投影归 `--shadow-1/--shadow-2`（两层堆叠压成单层）；hover/分段/搜索底/滚动条/焦点环转 `--hover-bg`/`--ring-accent`/`--ring-neutral` 主题派生。保留：编辑器内部 Editorial 色、打印/导出独立根、代码块棕调底、活动行深色底、1px 接触阴影与侧栏方向阴影、模态 scrim、`@page` 打印白 |
| 告警态令牌（warning） | 已落 | `--warning`/`--warning-soft` 接入四套主题亮/暗变体（`builtins.js` + `THEME_TOKEN_MAP`），替代此前写死的琥珀簇 |
| 暗色下的白色底残留 | 已修 | 欢迎弹窗、状态栏、toast、文件树浮动按钮、右键菜单、侧栏选中项角标，全部改为 `color-mix(--surface …)` 派生 |
| 设置页二级收敛 | 已落 | 页头 kicker 隐藏；主题工作台收回 720 与图标行/字体行同一条列轴（内部 `1fr 216px`）；主题卡与图标卡去投影、选中只留描边 + 浅底；工作台页脚去小标题与副文案，四操作一行、亮/暗两条状态同一行 |
| 壳层对齐原型 | 已落 | 侧栏选中由实心主色改 14% 主色淡底（新增 `--nav-active-bg`）；正文标题 700→600、22/18/15.5px 收到 1.55/1.25/1.08em；引用条 3px→2px 且半透明；状态栏 28→32 高、等宽 11px |
| 控件语言对齐原型 | 已落 | 分节标题降为 12px /600/`--fg-4`/字距 .06em；滑杆改 `appearance:none` 细轨（3px）+ 13px 圆点，数值等宽 12px；主题卡删掉描述与「内置/亮色变体」标签，只留预览 + 名称，选中卡片高度收到 95 |
| 设置导航选中态 | 已落 | 悬停只提字色（前景 4% 淡底），选中落 前景 10% 混 `--surface` 的底 + 600；暗色下 `--surface-sunken` 与面板底几乎同色，故不用 sunken |
| 设置页列轴对齐 | 已落 | 主题工作台去卡片外壳（去边框/底色/内边距），内容与「应用图标」「字体与排版」同一组边线：左 262 / 右 982；预览列 216 贴右，卡片列让出 20 间隙 |
| 硬编码色总量 | 137（预算 520，余量 383） | `npm run audit:theme`；每批替换后跑一次 |
| 浮层原语 Dialog/Popover/Palette（P1） | 已落 | `frontend/src/ui/overlays/`：`dialog.js`（遮罩/Esc/焦点陷阱/滚动锁定/焦点归还）、`popover.js`（外部点击/Esc/aria-expanded/焦点归还）、`palette.js`（命令面板外壳）、`focus.js`（可聚焦枚举与陷阱）。安全确认弹窗、文件树确认框、历史面板走 Dialog；导出/视图模式/字数统计/右键菜单走 Popover；命令面板走 Palette。设置整窗视图与查找替换条按现状保留 |
| 真玻璃 α（`transparent` + `window-vibrancy`） | 已落 | 窗口 `transparent: true` + `macOSPrivateApi`；`lib.rs` setup 里 `apply_vibrancy(UnderWindowBackground, Active, 12)`；`html/body/#app` 透明，壳层用 `--glass-fill` 半透明露出系统材质；首页与浮层走材质，正文/设置仍是实心纸面（62% 白纱保可读） |
| 首页空状态居中 | 已落 | `.home-center` 保持 `align-items:center`，hero 与按钮行居中；只删掉压在 logo 下的装饰横线，最近文件块收到 `min(392px,100%)` 使标题左缘与按钮行左缘对齐 |
| 设置页交互收敛（搜索跳转 / 恢复默认 / ⓘ 出 Tab） | 已落 | 搜索回车跳到首个命中行并淡蓝闪 1.2s；值偏离默认的行在标签后长出 `恢复默认`，顶栏整页 `恢复默认` 仅在有diff时出现，重绘后还原 `scrollTop`；`ⓘ` 加 `tabindex="-1"`，只留指针与读屏语义 |
| 设置页窄窗口与可读性 | 已落 | 行布局在 820–1200 仍保持「左标签—右控件」单行，只有 ≤560 才上下堆叠（此前 ≤820 就堆叠，「版本 0.0.6」这类短值被推到第二行，一屏 8 行掉到 4 行）；≤1080 不再隐藏顶栏标题；≤820 导航收成 56px 图标列时真把标签藏掉（原选择器写成 `.settings-nav-item-label`，从未命中）；分节标签 `--fg-4`→`--fg-3`、ⓘ 由 38% 占位灰改为 70% 次级灰（亮 3.4:1 / 暗 3.3:1）；ⓘ 气泡改为优先向右空白列展开，不再压住同一行设置名 |
| 设置作为整窗口视图 | 已落 | 设置是应用级视图，不寄生在编辑器壳里：`setWorkspacePanel('settings')` 以 `container: null` 打开 `openSettingsModal`，整窗口铺开，自带 212px 分类导航（搜索钉在导航底部），不再动文件树的折叠/专注模式状态；`×` 或 Esc 退出时 `workspacePanel` 复位为 `files` 并重绘编辑器 |
| 正文行宽 | 已落 | 默认 `--editor-content-width` 70% → 85%，宽度上限按 `736px` 写死（根字号是 14px，`46rem` 只有 644 会误伤）；实测纸页 736、文字列 608，18px 字号约 33–34 汉字/行 |
| 暗色主题回归 | 部分复核 | 暗色（纸张 暗色）逐屏截图已过：首页空状态、编辑器侧栏/纸页/标题栏/状态栏、系统设置、插件与状态（运行状态卡/绿色运行点/详情卡/能力胶囊/筛选 chips）、外观设置（四张主题卡/实时预览/分段控件/滑杆/密度）均无白底残留或反相，令牌 `--bg-page/--surface/--fg-2/--hover-bg/--ring-accent/--warning/--error/--success` 注入为 paper-dark 暗色值。固定定位浮层命令面板（Cmd+K）暗色实机通过：暗色 scrim、面板 `--surface`、输入框蓝焦点环、文件/视图/导出分组、选中项蓝软底、快捷键 dim chips、底部提示，对比正常、无白底。状态栏锚定弹板（导出下拉/视图下拉/字数弹板）已修复：根因是 `.statusbar` 无条件 `backdrop-filter: blur(6px)` 形成隔离的合成/堆叠上下文，把溢出状态栏框的绝对定位后代裁剪到不绘制（DOM 展开、命中、令牌取值均正常，去掉状态栏模糊后即正常显色）；实测开关状态同步，无闭包失步。修复走 file-tree 右键菜单既有做法：`createPopover` 打开时把菜单 teleport 到 `document.body`、`fixed` 定位按触发元素 rect 上/下翻转并右对齐，脱离所有毛玻璃祖先；resize/滚动跟随重定位，Escape/外部点击关闭不变。亮色与暗色实机三个弹板均正常绘制，命令面板（Cmd+K）暗色亦通过。观察项：①首页整面在玻璃模式下是 surface 62% 透明，浏览器无系统材质衬托时显灰，Tauri 由 OS vibrancy 垫底；②侧栏空态「打开文件夹」与库页头主按钮原是反色 CTA（底 `--fg-1`、字 `--surface`，hover 写死 `#2b2e33`），已改走 `--primary` / `--primary-hover`、字 `--accent-contrast`。残留：四套暗色变体（纸张/书页米黄/石墨/深海）均已实机截图核对：米黄暗 bg `#211d18`/surface `#2a251f`/fg `#eee4d3` 暖棕、石墨暗 bg `#17191b`/surface `#202326` 中性灰、深海暗 bg `#111b20`/surface `#18262d`/fg `#deedf3` 青蓝，侧栏/纸页/标题栏/状态栏/主色 CTA 无白底残留或反相，令牌与 builtins 一致。环境备注：本会话重载偶发挂起标签页，残留调试标签需手动关闭。 |
| 字体子集（霞鹜文楷本地化） | 已落 | `index.html` 去掉 CDN webfont；`style.css` 顶部 `@font-face` 引本地子集 300/400/500（7011 字形，常用汉字无缺），`font-display:swap`；全量母稿 woff2 已删。代码字体维持 SF Mono/Menlo/Consolas 栈；未接线的文楷 Mono 三档子集（Light/Regular/Medium）已从资产目录删除，避免死重 |
| 收尾：主按钮配色与危险态 hover 收敛 | 已落 | 两处反色 CTA（侧栏空态、库页头）去 `--fg-1` 反色与写死灰 hover，改走 `--primary`/`--primary-hover`/`--accent-contrast`；安全弹窗危险按钮 hover 去掉 `color-mix(…, #000)` 黑兜底，改混 `--fg-1`（亮色压深、暗色提浅，主题自适应），未新增硬编码黑 |
| 三界面对齐原型 `docs/prototypes/ui-prototype.html` | 已落 | 首页：中心列 560→420、补 22px/600「Prime Mark」标题；首按钮实心主色（`--primary`/`--accent-contrast`），三按钮统一 8px 矩形/34px/去图标，间距 12→8；最近文件标题收为小字距标签。编辑器：纸面 padding `48px 64px`→`48px 48px 64px`（预览/源码同改），状态栏 34→32px；侧栏空态由实心「打开文件夹」按钮改为原型纯文本（新增 `main.sidebarEmpty` 文案，去 `#btn-open-folder` 分支）。设置：主题卡由高卡（迷你窗预览+描述+标签）收敛为 2 列纯色块小卡（40px 预览+名称），移除右侧独立实时预览面板与工作台右栏网格；设置行 padding 10→12px 0。主按钮口径沿用设计系统 `--primary` 蓝，未用原型的 `fg-1` 深色实心 |
| 退役主题卡死规则清理 | 已落 | 移除已无 JS 引用的预览面板/迷你窗/卡片描述标签样式族（`theme-preview*`、`theme-live-preview*`、`theme-card-copy/description/tags/badge`）；同步删除主题卡内联上未被任何 CSS 消费的 `--theme-preview-*` 变量。保留在用的 `.theme-swatch`、`.theme-card-title-row/label/current`、工作台与变体控件规则。测试 299 全绿、审计 128 色值 / 0 旧主题块、构建通过 |
| 补注册缺失 lucide 图标 | 已落 | `icons.js` 补入 `Target`（专注模式）、`AlignCenter`（打字机）、`Lock`（只读）、`ChevronUp`（折叠箭头）；消除控制台 `icon name was not found` 缺图标告警，视图模式下拉三图标实机渲染正常，测试 299 全绿、构建通过 |
| 快捷键分组与键帽、历史空态对齐原型 | 已落 | 快捷键页按「查找与导航 / 文本格式 / 块与列表 / 编辑器操作」四组渲染分组标题（`shortcut.group.*` 中英文案）；键帽由单个合成 chip 拆为外层录制按钮 + 多个独立 `.settings-keycap` span（等宽 11px、padding 3px 9px、底边线 2px、radius 5px、按内容自适应），录制/取消/重置路径重建键帽 span 并切 `.is-capturing`；版本历史无 docKey 时不再只弹 toast，仍打开双栏模态展示空态，清空/恢复按钮禁用。清理旧单键按钮遗留的 `min-width:92px` 等规则与不再引用的 `history.needSaved` 文案。测试 299 全绿、审计 128 色值 / 0 旧主题块、构建通过 |
| 玻璃补齐对照原型 | 已落 | 三处差距收口：①噪点此前定义在未被引用的 `.glass-grain::after`，现挂到外壳条与浮层卡片的 `::after`，noise 滑杆真正生效；②顶部单条 `inset 0 1px 0` 高光线换成上白下透渐变 sheen（`::before`，42% 透明）；③瞬时浮层底色由 `tint+18%`（80%）回到与外壳同一 `--glass-fill`（62% 标准档）。命令面板玻璃目标从压暗遮罩 `.command-palette` 修正到卡片 `.command-palette-panel`，遮罩保持 28% 暗层 + 2px 模糊；删除死类 `.glass-grain`。亮/暗色实机复核，测试 299 全绿、审计 128 色值 / 0 旧主题块、构建通过 |
| 通用控件形制整体对齐原型（路线 A 维持自研） | 已落 | 不引入第三方组件库，对照 `ui-prototype.html` 收敛通用控件：①命令面板输入框去 46px 固定高与全局 2px 主色焦点环，改 12/16 padding、13px、only 底发丝线；②选中项文字由主色蓝回 `--fg-1`（软蓝底保留），键帽去边框、等宽 11px `--fg-4`；③侧栏主导航由蓝色下划线页签改为灰底胶囊分段（track `--surface-sunken`/7px/2px padding，选中白底 + 轻投影 + 600 `--fg-1`）；④底部设置行背景转透明贯通玻璃，item 32px/7px/500；⑤导出下拉与右键菜单项统一 7px 12px/6px/12px/`--fg-2`，hover 软蓝底 + `--fg-1`，图标 13px `--fg-4`，危险项走 `--error`；菜单内 `:focus-visible` 去蓝环、以软底表达选中；⑥侧栏图标按钮 28px/去边框/7px；⑦清理无 JS/HTML 引用的死类 `.sidebar-footer` / `.sidebar-footer-btn` 两处重复覆盖。主按钮沿用 `--primary` 蓝 CTA（未跟随原型深色实心）；Toast 经预览实测对比后采用原型深色药丸：`--fg-1` 92% 底 / `--bg-page` 自适应字色 / 全圆角，error 走 `--error` 92% 白字，已移出玻璃浮层清单（不挂玻璃填充、高光、噪点与回落实色）。测试 299 全绿、审计 128 色值 / 0 旧主题块、构建通过 |
| 文本框焦点改为整盒形制（对齐 AntD/Element） | 已落 | 全局 `input:focus-visible` 不再套 2px 主色外环（外环只留给按钮/选择器/角色按钮）；文本框聚焦由外层整盒表达：`.sidebar-search` 与 `.settings-sidebar-search:focus-within` 为 `--surface` 底、`--primary` 1px 边框、`0 0 0 3px var(--accent-soft)` 软光环；补 `.editor-sidebar-panel .sidebar-search:focus-within` 高优先级规则，压过后出现的同优先级基础覆盖；输入框自身 `outline:none`。设置文本框/查找替换/弹窗输入等沿用各自整盒焦点样式。测试 299 全绿、审计 129 色值 / 0 旧主题块、构建通过 |
| 下拉选择器焦点同样改为整盒形制 | 已落 | 全局 `select:focus-visible` 一并移出主色外环规则（外环只留按钮/角色按钮）；`.settings-select select` 聚焦为 `--primary` 1px 边框 + `0 0 0 3px var(--accent-soft)` 软光环，消除原生 select 自身边框与全局外环叠加的双蓝框；设置工作区 select 沿用既有整盒焦点。测试 299 全绿、审计 129 色值 / 0 旧主题块、构建通过 |

