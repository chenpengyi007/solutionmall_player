# Solutionmall 国际播放实验室 (International Playback Lab)

国际化视频播放与跨平台适配演示系统。系统通过可交互的播放器舞台、平台 UI Overlay、多语言与 RTL 字幕引擎、画幅安全区网格以及流媒体编码复杂度模拟器，帮助产品、技术与解决方案团队向客户直观演示同一视频内容在全球分发、跨平台适配与流媒体传输过程中面临的技术挑战与解决方案。

---

## 核心功能模块

1. **单屏平台预览 (`single-player`)**：单播放器视角，左侧切换各社交/视频平台及版位配置，对比「原始 / 适配 / 问题」状态，并实时输出平台合规诊断与遮挡提示。
2. **多语言本地化 (`localization`)**：支持多语言字幕管理、双语同屏、SRT/WebVTT 上传解析、RTL（阿拉伯语/希伯来语）双向文本及错误渲染模拟、字体缺失模拟、时间轴偏移与多音轨切换。
3. **画幅与安全区 (`aspect`)**：支持 16:9 / 9:16 / 4:5 / 1:1 / 21:9 等画幅切换，`Contain` / `Cover` / `Stretch` / `智能裁切` 模式，支持前后对比（并排/分屏滑块）以及 SVG **标题安全区 (Title Safe)** 与 **动作安全区 (Action Safe)** 叠加与透明度调节。
4. **社交平台适配 (`platform`)**：模拟 YouTube、TikTok、Instagram、Facebook、LinkedIn、X、Twitch 等多平台及多屏对比展示，直观呈现平台 UI 对画面与字幕的遮挡问题。
5. **流媒体质量 (`streaming`)**：提供分辨率阶梯、编码器（H.264 / H.265 / VP9 / AV1）、音频编码复杂度、网络环境故障模拟，以及**视频编码参数（码率、GOP 帧数、关键帧间隔）与预计文件大小、预估编码难度等级**实时测算。
6. **全球内容交付 (`delivery`)**：面向多区域、多平台交付矩阵进行规格校验与合规审计，支持导出状态快照报告。

---

## 技术栈

- **前端框架**：React 19 + TypeScript
- **构建工具**：Vite 8
- **样式系统**：Tailwind CSS v4 (`@tailwindcss/vite`)
- **状态管理**：Zustand
- **流媒体播放**：HTML5 `<video>` + `hls.js`
- **图标与动效**：`lucide-react`、`motion`

---

## 目录结构

```text
.
├── index.html                  # 页面入口与字体/Meta 配置
├── metadata.json               # 应用元信息与能力声明
├── package.json                # 项目依赖与 npm 脚本
├── tsconfig.json               # TypeScript 编译配置
├── vite.config.ts              # Vite 构建与开发服务器配置
├── .env.example                # 环境变量示例文件
└── src/
    ├── main.tsx                # React 挂载入口
    ├── index.css               # 全局样式与 Tailwind 引入
    ├── App.tsx                 # 顶部导航与三栏工作台布局
    ├── types/                  # TypeScript 类型定义
    ├── store/                  # Zustand 全局实验室状态管理
    ├── data/                   # 平台规范、场景预设与多语言字幕数据
    ├── utils/                  # 实时合规诊断与流媒体复杂度/体积计算
    └── components/             # 舞台播放器、安全区叠加、侧边栏与检查器组件
```

---

## 环境要求

- **Node.js**：建议 `v18.18+` 或 `v20+`（开发环境使用 `@types/node` v22 兼容）
- **包管理器**：`npm`（或 `bun`，仓库包含 `bun.lock`）

---

## 快速启动（本地开发）

### 1. 安装依赖

```bash
npm install
```

> 若使用 Bun，可执行 `bun install`。

### 2. 配置环境变量（可选）

本演示平台的核心播放、字幕、画幅及流媒体模拟均在浏览器端完成，**无需配置任何密钥即可启动本地演示**。如需配置环境变量，可参考 `.env.example` 创建 `.env`：

```bash
cp .env.example .env
```

`.env.example` 中包含以下变量说明：

| 变量名 | 说明 |
| --- | --- |
| `GEMINI_API_KEY` | 可选，服务端 Gemini API 密钥（如后续扩展服务端 AI 能力时使用） |
| `APP_URL` | 可选，应用部署后的访问地址 |
| `DISABLE_HMR` | 可选，设为 `true` 时关闭 Vite 热更新与文件监听（参考 `vite.config.ts`） |

### 3. 启动开发服务器

```bash
npm run dev
```

默认配置（见 `package.json`）：

- 监听主机：`0.0.0.0`
- 服务端口：`3000`
- 本地访问地址：`http://localhost:3000`

### 4. 代码检查

运行 TypeScript 静态类型检查：

```bash
npm run lint
```

---

## 生产构建与部署

本项目为纯前端单页应用（SPA），构建后生成静态资源目录 `dist/`，可直接部署至任意静态 Web 服务器、CDN 或容器环境。

### 1. 构建生产产物

```bash
npm run build
```

构建完成后，所有静态资源将输出至 `./dist` 目录（`vite.config.ts` 会自动将 `src/assets` 同步至 `dist/src/assets`）。

### 2. 本地验证生产构建

```bash
npm run preview
```

默认会在本地启动静态预览服务器（通常为 `http://localhost:4173`，具体端口以终端输出为准；若需指定 3000 端口，可运行 `npx vite preview --host 0.0.0.0 --port 3000`）。

### 3. 常见部署方式

#### 方式 A：Nginx 静态部署

将 `npm run build` 生成的 `dist/` 目录上传至服务器（如 `/var/www/playback-lab`），并配置 Nginx：

```nginx
server {
    listen 80;
    server_name your-domain.com;

    root /var/www/playback-lab;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    # 静态资源长缓存
    location /assets/ {
        expires 30d;
        add_header Cache-Control "public, immutable";
    }
}
```

#### 方式 B：Docker + Nginx 容器部署

可在项目根目录按需创建 `Dockerfile` 进行容器化交付：

```dockerfile
# 构建阶段
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

# 运行阶段
FROM nginx:alpine
COPY --from=builder /app/dist /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
```

构建并启动容器：

```bash
docker build -t international-playback-lab .
docker run -d -p 3000:80 international-playback-lab
```

启动后访问 `http://localhost:3000` 即可。

#### 方式 C：静态托管平台（Vercel / Netlify / Cloudflare Pages / OSS）

- **构建命令**：`npm run build`
- **输出目录**：`dist`
- **SPA 路由回退**：将未知路径重写至 `/index.html`

---

## 常用脚本汇总

| 命令 | 作用 |
| --- | --- |
| `npm run dev` | 启动本地开发服务器（`0.0.0.0:3000`） |
| `npm run build` | 执行 Vite 生产构建，输出至 `dist/` |
| `npm run preview` | 本地预览 `dist/` 生产构建结果 |
| `npm run lint` | 运行 `tsc --noEmit` 类型检查 |
| `npm run clean` | 清理 `dist` 等构建产物 |

---

## 演示与使用注意事项

- **本地视频与外链视频 / HLS 流**：支持上传本地 MP4/WebM 文件或加载外部视频 URL / `.m3u8` HLS 流。加载外部 URL 或 HLS 流时，目标媒体服务器需正确返回 **CORS 跨域响应头**（如 `Access-Control-Allow-Origin: *`），否则浏览器将拦截媒体加载。
- **模拟与真实检测边界**：HDR/SDR 色彩空间对比、码率压测画质退化、平台 UI Overlay、码率与 GOP 预计体积等属于视觉模拟或规则测算；而本地/HLS 视频解码、画幅裁切与字幕渲染为浏览器真实运行效果。
- **字体加载**：页面在 `index.html` 中引用了 Google Fonts（含中文、日文、韩文、阿拉伯文与希伯来文字体），离线内网部署时若无法访问外网字体 CDN，浏览器将自动回退至系统本地字体。
