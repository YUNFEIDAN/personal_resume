# 你来啦 · 个人简介单页

一个黑底暗红主色的个人简介单页，首屏以青蓝色「你来啦」开场，向下滚动依次进入：

1. 首屏
2. 关于我
3. 技能爱好
4. 项目作品
5. 联系方式

页面使用原生 HTML / CSS / JavaScript 编写，没有框架、没有外部字体，也不加载任何网络图片。头像和项目封面都是仓库自带的本地占位素材。

---

## 目录结构

```text
wo/
├── index.html
├── style.css
├── script.js
├── README.md
└── assets/
    ├── avatar.jpg
    └── project-01.png
```

## 预览

直接双击 `index.html` 即可浏览。

如果希望「复制邮箱」按钮在所有浏览器里都使用 Clipboard API，建议在项目目录启动一个本地静态服务器：

```bash
python -m http.server 8000
```

然后打开 <http://localhost:8000>。复制按钮在没有安全上下文时会自动退回旧式复制方式。

---

## 修改内容

所有文案都集中在 `index.html`，每个章节前都写了注释，搜索章节名旁边的中文提示即可。

### 首屏

- 改标题：`.hero-title` 里的「你来啦」。
- 改下方短句：`.hero-lead`、`.hero-desc`。
- 改坐标：`.hero-location` 里的「[ 城市 ]」。
- 首屏标题颜色由 `style.css` 中的 `--cyan` 控制。

### 关于我

- 红框里的姓名、介绍和三个信息项，都在 `<article class="ink-box about-copy">` 内。
- 把 `[ 你的名字 ]`、`[ 你的城市 ]`、`[ 职业 / 学生 ]` 换成自己的内容。
- 头像替换：用你的照片覆盖 `assets/avatar.jpg`，保持文件名不变。建议使用 **4:5 竖图**（例如 800 × 1000），会自动裁切为同样的框。
- 同时修改 `img` 的 `alt` 文字。

### 技能爱好

- 三条技能：`.skill-list` 中的 `.skill-item`。
- 四个爱好：`.hobby-grid` 中的 `.hobby-item`。
- 每条只保留一句短描述会更清爽；如果删除技能，记得让章节编号仍连贯。

### 项目作品

- 主项目封面：用你的图片覆盖 `assets/project-01.png`，建议 16:10 或 4:3；文件名可改，但要同步修改 `img` 的 `src`。
- 主项目文案：`.project-copy` 内的标题、段落和 `.project-tags` 标签。
- 按钮链接：把 `.project-link` 的 `href="#contact"` 改成真实项目地址。
- 「项目名称待补充」两条：复制或修改 `.project-row` 即可继续添加，把 `href` 指向真实页面。
- 也可以删除下方不需要的空项目位，只保留主项目。

### 联系方式

- 邮箱需要同时修改两处：
  1. `a.contact-email` 的 `href`：`mailto:hello@example.com`
  2. 同一个链接的显示文字：`hello@example.com`

  复制按钮会自动读取 `href` 里的邮箱，因此不需要再改 JavaScript。
- GitHub、即刻 / 小红书、微信目前是纯文本占位。需要跳转时，把对应的 `<span class="social-name">…</span>` 包成链接，例如：

  ```html
  <li>
    <a class="social-name" href="https://github.com/yourname" target="_blank" rel="noreferrer">GitHub</a>
    <span class="social-handle">@yourname</span>
  </li>
  ```

- 页脚年份由 JavaScript 自动更新，无需每年手动改。

---

## 样式调整

`style.css` 顶部集中了所有设计变量：

```css
:root {
  --bg: #050505;       /* 页面黑底 */
  --red: #8d1424;      /* 暗红主色 */
  --red-hi: #c22c42;   /* 红色高亮 */
  --cyan: #74f3ff;     /* 首屏青蓝色 */
  --paper: #f0ece5;    /* 主要文字 */
  --serif: …;          /* 标题字体栈（系统中文字体） */
  --sans: …;           /* 正文字体栈 */
}
```

- 红色细框来自 `.ink-box`，改 `--line` 和 `--red-hi` 就能统一调整线框。
- 章节编号、导航、暗红光晕相互独立；不需要动画时可保留结构、只删 `.js [data-reveal]` 相关规则。
- 响应式断点：
  - `≤ 1250px`：隐藏右侧章节导航，给内容留出空间。
  - `≤ 900px`：主要布局切为单列。
  - `≤ 640px`：手机排版、字号和间距专门调整。
  - `≤ 360px`：小屏兜底，隐藏次要标签。

## 交互说明

- **首屏滚轮**：桌面端在页面最顶部向下滚动时，会直接进入「关于我」；之后恢复浏览器原生滚动，不会锁死页面。触屏、键盘和减少动态偏好下不拦截滚轮。
- **章节导航**：宽屏右侧编号对应五个章节，当前章节会高亮；窄屏与手机端自动隐藏。
- **滚动显现**：内容进入视口时淡入，使用 `IntersectionObserver`。
- **复制邮箱**：优先使用 Clipboard API；浏览器限制剪贴板时会自动选中邮箱文本，方便手动复制。
- **减少动态**：尊重系统 `prefers-reduced-motion`，动画和滚轮接管会自动关闭，所有内容仍然可见。
- **无 JavaScript**：页面文案、图片与锚点导航仍然可用。

## 兼容性

- 面向现代 Chrome / Edge / Firefox / Safari。
- 使用 `svh`、`aspect-ratio`、`IntersectionObserver` 和 CSS 变量；过旧的浏览器会退化为可读的普通页面。
- 所有图片、图标和字体都不来自网络请求。

---

## 说明

`assets/avatar.jpg` 与 `assets/project-01.png` 是为这个模板生成的本地占位图，可以自由替换成你的照片与作品截图。替换后建议同时更新 `index.html` 中的 `alt` 文字。
