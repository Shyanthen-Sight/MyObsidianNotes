---
title: 07 Node.js 与现代 JavaScript
tags: [Node.js, 读书总结, JavaScript, 模块系统]
book: Node.js Design Patterns 4e
chapter: 1
section: 07
doc_snapshot: Node.js v26.15.1 LTS (2026-12-22)
---

# 07 · Node.js 与现代 JavaScript

> [!quote] 一句话核心
> 浏览器里的 JS 要迁就**未知的用户环境**，所以离不开转译和 polyfill；Node 的 JS 跑在**你自己掌控的运行时**里——V8 版本随 Node 发布，所以可以放心写新语法，只要用 `engines` 说清你的底线。

⬅️ [[书籍阅读/NodeJs Design Patterns/第1章 Node.js平台/06-Node.js运行机制|06 运行机制]] ｜ 🏠 [[书籍阅读/NodeJs Design Patterns/第1章 Node.js平台/00-第1章导读|本章导读]] ｜ 下一篇 [[书籍阅读/NodeJs Design Patterns/第1章 Node.js平台/08-Node.js访问操作系统|08 访问操作系统服务]] ➡️

---

## 🎯 同一个语言，两个运行环境

Node 和浏览器都能执行 JS，但**执行环境**不同，导致 API 和用法差别很大：

| 维度 | 浏览器 | Node.js |
| :--- | :--- | :--- |
| 代码何时运行 | 用户打开网页时 | 服务器 / 本机进程启动时 |
| 安全模型 | 沙箱，禁止随意访问用户系统 | 不设沙箱，可访问操作系统服务 |
| 全局对象 | `window`（`globalThis` 指向它） | `globalThis`，另有 `process`、`Buffer` 等 |
| DOM | `document`、`window` 齐全 | **没有 DOM，没有 `window` / `document`** |
| 模块 | ESM（远程 URL 加载为主） | 历史是 CommonJS（`require`），现支持 ESM（本地文件） |
| 能力边界 | 浏览器 Web API | 文件、网络、进程、加密、V8 内部… |

```js
// platform.mjs —— 一眼分清自己在哪里跑
console.log('globalThis === window ?', typeof window === 'object' && globalThis === window) // false
console.log('有 document 吗 ?', typeof document)                 // undefined
console.log('Node 版本 :', process.versions.node)              // 例如 26.15.1
console.log('V8 版本   :', process.versions.v8)
console.log('平台      :', process.platform, process.arch)      // win32 x64 / linux x64 …
console.log('全局对象  :', Object.keys(globalThis).slice(0, 6).join(', '))
```

```bash
$ node -p "process.versions.node + ' / V8 ' + process.versions.v8"
26.15.1 / V8 14.x        # 具体小版本随 Node 发布变化
```

## 🚀 为什么可以"放心用最新 JavaScript"

浏览器里用新语法要过三关：用户设备上的浏览器版本未知；不同浏览器对标准跟进速度不同；老设备（想想 IE6）拖后腿。于是需要两类工具：

| 工具 | 作用 | 典型例子 |
| :--- | :--- | :--- |
| **转译器（Transpiler）** | 把新语法/新版本代码**转换成**等价的旧语法 | Babel：ES2025 → ES5；TypeScript → JS |
| **Polyfill** | 给旧环境**补上**缺失的 API / 内置对象 | `core-js` 给老浏览器补 `Promise`、`Array.prototype.at` |

转译器只能改语法，不能凭空补 API；polyfill 补 API，却补不了语言层面的新语法（例如可选链以前靠 Babel 转）。两者都会增加构建复杂度，而且**不是所有能力都能 polyfill**。

到了 Node 这边，这三关基本消失了：

1. **运行环境已知**：你的应用跑在哪个 Node 版本、哪个操作系统上是确定的；
2. **V8 跟着 Node 走**：新 Node 自带较新的 V8，新 ECMAScript 特性直接可用；
3. **不需要额外转译步骤**：没有"用户浏览器"这个变量。

```js
// modern.mjs —— Node 22+ 直接可用的一些较新特性（无需 Babel）
const grouped = Object.groupBy(['ant', 'bee', 'cat', 'cow'], word => word[0])
console.log(grouped) // { a: ['ant'], b: ['bee'], c: ['cat', 'cow'] }

const { promise, resolve } = Promise.withResolvers()
resolve('不用手写 new Promise 的 resolve 引出了')
console.log(await promise)

const a = new Set([1, 2, 3])
const b = new Set([3, 4])
console.log([...a.union(b)])       // [1, 2, 3, 4]
console.log(a.intersection(b))     // Set(1) { 3 }
```

> [!warning] 什么时候仍需小心
> 1. **你在写给别人用的库**：对方可能跑在更老的 Node 上，此时应瞄准**仍在支持的最老 LTS**，并用 `engines` 声明要求。
> 2. **你在读别人的构建配置**：看到 Babel 不代表 Node 需要它——可能是在构建前端产物或兼容旧运行时。
> 3. **实验性语法**：Node 里的新特性有时先以实验标志出现（`--experimental-*`），生产使用前先查官网的 Stability 标注。

## 📅 Node 的发布节奏：写库前先看 LTS

Node 的版本线是有规律的：

| 类型 | 规则 | 例子（2026-12 查询） |
| :--- | :--- | :--- |
| Current（当前版） | 奇数大版本，尝鲜、不含 LTS 承诺 | v23、v25（已过维护期） |
| Active LTS（活跃长期支持） | 偶数大版本，稳定后进入长期维护 | **v26.15.1 LTS**（2026-12-17 更新） |
| Maintenance LTS（维护期） | 更早的偶数版本，只修关键问题 | v24.24.0 LTS、v22.24.0 LTS |

```mermaid
timeline
    title Node.js 发布线（示意，非严格时间轴）
    v22 : 偶数版 → LTS : 仍在维护 (22.24.0)
    v23 : 奇数版 → 非 LTS
    v24 : 偶数版 → LTS : 活跃维护 (24.24.0)
    v25 : 奇数版 → 非 LTS
    v26 : 偶数版 → LTS : 当前最新 (26.15.1)
```

**应用 vs 库的取舍**：

- **应用**：锁定一个 LTS 大版本，跟着小版本升级，享受新 V8 与新特性；新特性可直接用。
- **第三方库**：用户版本不可控，应瞄准**仍在支持的最老 LTS**，并用 `package.json` 的 `engines` 把要求写明。

```json
{
  "name": "my-awesome-lib",
  "version": "1.0.0",
  "type": "module",
  "engines": {
    "node": ">=22"
  }
}
```

```bash
# 在不满足 engines 的环境里安装，包管理器会给出 EBADENGINE 警告
$ node -v
v20.11.0
$ npm install my-awesome-lib
npm WARN EBADENGINE Unsupported engine {
npm WARN EBADENGINE   package: 'my-awesome-lib@1.0.0',
npm WARN EBADENGINE   required: { node: '>=22' },
npm WARN EBADENGINE   current: { node: 'v20.11.0', npm: '10.x' }
npm WARN EBADENGINE }
```

> [!tip] 实践
> 若希望 `engines` 直接**报错**而不是警告，可以在项目 `.npmrc` 里设置 `engine-strict=true`；这属于 npm 配置，不是 Node 本身的行为。要查某个 ES 特性从哪个 Node 版本开始支持，可查阅 node.green 或官网各 API 页的 "Added in" 标注。

## 📦 模块系统：Node 的两套语法

Node 从诞生起就自带模块系统，哪怕当时的 JavaScript 语言还没有官方模块：

| 阶段 | 机制 | 语法 | 说明 |
| :--- | :--- | :--- | :--- |
| 最初 | CommonJS | `require()` / `module.exports` | 在浏览器端也曾流行，可被 Webpack、Rollup 等打包器打包 |
| 现在 | ES Modules | `import` / `export` | Node 采纳了**语法**，但底层实现与浏览器不同：浏览器主要加载远程模块，Node 目前只处理**本地文件系统**模块 |

```js
// 两套写法并存（Node 通过 .mjs/.cjs 或 package.json 的 "type" 区分）
// CJS：counter.cjs
const count = { value: 0 }
module.exports = { inc: () => ++count.value }

// ESM：counter.mjs
const count = { value: 0 }
export const inc = () => ++count.value

// 入口：main.mjs（ESM 里也能用 createRequire 加载 CJS）
import { inc } from './counter.mjs'
console.log(inc()) // 1
```

> 模块系统是第 2 章的全部主题：ESM 的解析算法、CJS 的执行机制、两者互操作与差异，会在那一章逐篇拆开。

> [!warning] 边界、坑与反模式
> 1. **把"Node 能跑新语法"当成"库也能随便用"**：库要兼容老 Node，语法和 API 都要按目标版本筛，必要时还是得上 `tsc` / Babel。
> 2. **忘记 V8 随 Node 升级**：老 Node 里 `Object.groupBy` 这类新 API 可能不存在，升级依赖时顺手升级 Node。
> 3. **把 `engines` 当摆设**：不写 `engines` 的库被装到不兼容环境，用户得到的可能是运行时的奇怪报错而不是安装时的清晰提示。
> 4. **把 CommonJS 和 ESM 混着写却没搞清模块类型**：`.js` 到底是 CJS 还是 ESM 看 `package.json` 的 `"type"`；搞混会直接报 `ERR_REQUIRE_ESM` 或 `require is not defined`。

> [!info]- 🔍 书 × 官网核对（Node.js v26.15.1 LTS）
> | 核对点 | 书中说法 | 官网当前口径 | 结论 |
> | :--- | :--- | :--- | :--- |
> | 运行环境已知，可直接用新 ES 特性 | 应用目标版本固定、V8 随 Node 更新，无需额外转译 | 官网发布页给出各版本线状态；`process.versions.v8` 暴露所带 V8 版本 | 一致 |
> | 写库应瞄准最老 LTS | 建议 target 最老 LTS 并在 `engines` 中声明 | 官网 Packages 文档定义了 `engines` 字段；发布节奏由官方发布计划维护（当前 v26 / v24 / v22 均在列） | 一致 |
> | 转译器 / polyfill 的定义 | 作为背景概念介绍 | 属前端工程 / ECMAScript 生态概念，nodejs.org 无对应 API 条目 | 非 Node 核心（背景知识） |
> | 模块系统 | CommonJS 原生、ESM 采纳语法、Node 处理本地模块 | 官网 `modules` / `esm` 文档：Node 同时支持 CJS 与 ESM，ESM 默认从本地文件系统加载 | 一致 |
>
> 官方出处：[Node.js Releases](https://nodejs.org/en/about/previous-releases) ｜ [Packages: engines](https://nodejs.org/api/packages.html#engines) ｜ [process.versions](https://nodejs.org/api/process.html#processversions) ｜ [Modules: CommonJS](https://nodejs.org/api/modules.html) ｜ [Modules: ECMAScript](https://nodejs.org/api/esm.html)

> [!quote]- 🧠 自测 3 题（点击展开答案）
> **Q1：** 为什么浏览器里经常需要 Babel，而 Node 应用通常不需要？
> **A1：** 浏览器要兼容未知的用户设备与旧浏览器，需要用转译器把新语法降级、用 polyfill 补缺失 API；Node 应用运行在已知的运行时版本上，V8 随 Node 发布，新语法基本可直接用。
>
> **Q2：** 转译器和 polyfill 的区别是什么？
> **A2：** 转译器做"语法转换"（如把 ES2025 写成 ES5、把 TS 编译成 JS）；polyfill 做"能力补齐"（给旧环境补上缺失的内置对象或方法）。语法层的新特性往往无法靠 polyfill 补齐。
>
> **Q3：** 你写了一个 npm 库，为什么要在 `engines` 里声明 Node 版本？
> **A3：** 库的使用者可能跑在较老的 Node 上；声明 `engines` 能让包管理器在安装时给出警告（或配合 `engine-strict` 直接拒绝），避免用户装上之后才遇到运行时错误。

🔗 **前置**：[[书籍阅读/NodeJs Design Patterns/第1章 Node.js平台/01-Node.js设计哲学|01 Node.js 设计哲学]] ｜ **相关**：[[书籍阅读/NodeJs Design Patterns/第1章 Node.js平台/06-Node.js运行机制|06 运行机制]]、[[书籍阅读/NodeJs Design Patterns/第1章 Node.js平台/08-Node.js访问操作系统|08 访问操作系统服务]]、[[书籍阅读/NodeJs Design Patterns/第1章 Node.js平台/10-Node.js与TypeScript|10 TypeScript]]

⬅️ [[书籍阅读/NodeJs Design Patterns/第1章 Node.js平台/06-Node.js运行机制|06 运行机制]] ｜ 🏠 [[书籍阅读/NodeJs Design Patterns/第1章 Node.js平台/00-第1章导读|本章导读]] ｜ 下一篇 [[书籍阅读/NodeJs Design Patterns/第1章 Node.js平台/08-Node.js访问操作系统|08 访问操作系统服务]] ➡️

