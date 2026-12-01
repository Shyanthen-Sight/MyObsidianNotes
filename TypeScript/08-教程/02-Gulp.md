---
title: "02 · Gulp"
aliases:
  - Gulp
  - 用 Gulp 构建 TypeScript
tags:
  - TypeScript
  - 教程
  - Gulp
  - 构建工具
source: https://ts.nodejs.cn/docs/handbook/gulp.html
category: 教程
order: 02
---

# 02 · Gulp

> [!abstract] 一句话概括
> 这篇教程讲的是**如何把 TypeScript 塞进一条现代化的前端构建流水线**：从最小的 gulp + gulp-typescript 编译，到加入模块，再用 Browserify/tsify 打包进浏览器，最后叠上 Watchify（增量监听）、Terser（压缩）、Babel（语法转换）。它体现了一个核心思路——**每层工具只做一件事，通过流（stream）串起来**。

> [!info] 本篇定位
> 官网「教程」系列，教你用 gulp 构建 TS，并把 Browserify、terser、Watchify 加入流程，还展示用 Babelify 加 Babel 功能。假设你已在使用 Node.js 和 npm。
>
> 姊妹篇 [[01-ASPNET核心|01 · ASP.NET Core]] 展示了 .NET 环境下的 gulp 搬运；本篇则更系统地讲构建工具链。本篇的任务 API 是 **gulp 4**（`gulp.series`/`gulp.parallel`），注意与老版本区分。

---

## 🗺️ 本篇知识地图

```mermaid
flowchart TD
    A["最小项目<br/>src → dist"] --> B["gulp + gulp-typescript<br/>编译 TS"]
    B --> C["加入模块<br/>ESM 语法 → CJS 输出"]
    C --> D["Browserify + tsify<br/>打包进浏览器"]
    D --> E["叠加插件"]
    E --> E1["Watchify: 增量监听"]
    E --> E2["Terser: 压缩"]
    E --> E3["Babelify: 语法转换"]
    E --> F["bundle.js + sourceMap"]
```

---

## 一、最小项目

### 1.1 目录结构

新建一个目录（暂叫 `proj`），按如下结构组织：

```typescript
mkdir proj
cd proj
mkdir src
mkdir dist
```

```typescript
proj/
   ├─ src/
   └─ dist/
```

TypeScript 文件从 `src` 开始，经 TS 编译器处理后输出到 `dist`。

### 1.2 初始化与安装依赖

把它变成 npm 包：

```typescript
npm init
```

一路默认即可，除了**入口点**用 `./dist/main.js`（随时可在 package.json 里改）。

接着安装依赖。先全局安装 `gulp-cli`（Unix 系统可能要加 `sudo`）：

```typescript
npm install -g gulp-cli
```

再在项目开发依赖里装 `typescript`、`gulp`、`gulp-typescript`：

```typescript
npm install --save-dev typescript gulp@4.0.0 gulp-typescript
```

> [!tip] 解读
> - `gulp-cli` 是命令行入口，`gulp` 是本地库，`gulp-typescript` 是 gulp 的 TS 插件。
> - `gulp@4.0.0` 锁定大版本——gulp 4 的任务组合 API（`series`/`parallel`）与 3.x 不兼容。

### 1.3 写个 Hello World

在 `src` 里创建 `main.ts`：

```typescript
function hello(compiler: string) {
  console.log(`Hello from ${compiler}`);
}
hello("TypeScript");
```

在项目根目录 `proj` 创建 `tsconfig.json`：

```typescript
{
  "files": ["src/main.ts"],
  "compilerOptions": {
    "noImplicitAny": true,
    "target": "es5"
  }
}
```

### 1.4 创建 gulpfile.js

在项目根目录创建 `gulpfile.js`：

```typescript
var gulp = require("gulp");
var ts = require("gulp-typescript");
var tsProject = ts.createProject("tsconfig.json");

gulp.task("default", function () {
  return tsProject.src().pipe(tsProject()).js.pipe(gulp.dest("dist"));
});
```

> [!tip] 解读
> 这是 gulp 的「流」式写法：`tsProject.src()` 读取 TS 源文件 → `.pipe(tsProject())` 编译 → `.js` 取出 JS 流 → `.pipe(gulp.dest("dist"))` 写入 dist。像流水线一样一环扣一环。

测试：

```typescript
gulp
node dist/main.js
```

应打印 `Hello from TypeScript!`。

---

## 二、加入模块

在进入 Browserify 前，先把代码改成更接近实际的模块化结构。

创建 `src/greet.ts`：

```typescript
export function sayHello(name: string) {
  return `Hello from ${name}`;
}
```

把 `src/main.ts` 改成导入：

```typescript
import { sayHello } from "./greet";

console.log(sayHello("TypeScript"));
```

把 `src/greet.ts` 加入 `tsconfig.json`：

```typescript
{
  "files": ["src/main.ts", "src/greet.ts"],
  "compilerOptions": {
    "noImplicitAny": true,
    "target": "es5"
  }
}
```

测试：

```typescript
gulp
node dist/main.js
```

> [!important] 关键结论
> 官网特别提醒：尽管我们用了 **ES2015 模块语法**（`import`/`export`），TS 仍生成了 **CommonJS 模块**供 Node 使用。本教程继续用 CommonJS，但可以在选项对象里设 `module` 来改变这一点。这正是 [[02-模块理论|模块理论]] 里「输入语法与输出格式解耦」的体现。

---

## 三、Browserify：从 Node 搬到浏览器

### 3.1 思路

要把项目从 Node 搬到浏览器，需要把所有模块**打包成一个 JS 文件**。Browserify 正做此事——而且它允许使用 Node 那套 CommonJS 模块系统（TS 的默认输出），所以 TS 和 Node 的设置基本能原样迁移到浏览器。

安装 `browserify`、`tsify`、`vinyl-source-stream`：

```typescript
npm install --save-dev browserify tsify vinyl-source-stream
```

> [!tip] 三个包的角色
> - `browserify`：把 CommonJS 模块打包成单文件；
> - `tsify`：Browserify 插件，让它能用 TS 编译器（类似 gulp-typescript）；
> - `vinyl-source-stream`：把 Browserify 的文件输出转回 gulp 认识的 vinyl 格式。

### 3.2 创建页面

在 `src` 里创建 `index.html`：

```typescript
<!DOCTYPE html>
<html>
  <head>
    <meta charset="UTF-8" />
    <title>Hello World!</title>
  </head>
  <body>
    <p id="greeting">Loading ...</p>
    <script src="bundle.js"></script>
  </body>
</html>
```

把 `main.ts` 改成更新页面：

```typescript
import { sayHello } from "./greet";

function showHello(divName: string, name: string) {
  const elt = document.getElementById(divName);
  elt.innerText = sayHello(name);
}

showHello("greeting", "TypeScript");
```

### 3.3 改造 gulpfile

```typescript
var gulp = require("gulp");
var browserify = require("browserify");
var source = require("vinyl-source-stream");
var tsify = require("tsify");
var paths = {
  pages: ["src/*.html"],
};

gulp.task("copy-html", function () {
  return gulp.src(paths.pages).pipe(gulp.dest("dist"));
});

gulp.task(
  "default",
  gulp.series(gulp.parallel("copy-html"), function () {
    return browserify({
      basedir: ".",
      debug: true,
      entries: ["src/main.ts"],
      cache: {},
      packageCache: {},
    })
      .plugin(tsify)
      .bundle()
      .pipe(source("bundle.js"))
      .pipe(gulp.dest("dist"));
  })
);
```

> [!tip] 解读
> - 新增 `copy-html` 任务复制 HTML 页面，作为 `default` 的依赖（用 `gulp.series` 保证先执行）。
> - `default` 改用 tsify 插件调用 Browserify，而不再用 gulp-typescript——两者都能把同样的编译选项传给 TS。
> - `.bundle()` 打包后，用 `source("bundle.js")` 命名输出包。
> - `debug: true` 让 tsify 生成源映射——可在浏览器里调试原始 TS 而非打包后的 JS。

运行 `gulp`，在浏览器打开 `dist/index.html`，应看到 `Hello from TypeScript`。

> [!important] 关键结论
> `debug: true` 生成的 sourceMap 让你能在浏览器调试工具里、在 `main.ts` 内设断点，刷新时暂停并调试 `greet.ts`——这就是源码映射的价值。

---

## 四、叠加插件

现在代码已用 Browserify + tsify 打包，可以用 Browserify 插件叠加功能。

| 插件 | 作用 |
| :--- | :--- |
| **Watchify** | 启动 gulp 并保持运行，每次保存文件增量编译，形成「编辑-保存-刷新」循环 |
| **Babel** | 把 ES2015+ 代码转成 ES5/ES3，添加 TS 不支持的自定义转换 |
| **Terser** | 压缩代码，减少下载时间 |

### 4.1 Watchify：增量监听

安装：

```typescript
npm install --save-dev watchify fancy-log
```

改造 gulpfile：

```typescript
var gulp = require("gulp");
var browserify = require("browserify");
var source = require("vinyl-source-stream");
var watchify = require("watchify");
var tsify = require("tsify");
var fancy_log = require("fancy-log");
var paths = {
  pages: ["src/*.html"],
};

var watchedBrowserify = watchify(
  browserify({
    basedir: ".",
    debug: true,
    entries: ["src/main.ts"],
    cache: {},
    packageCache: {},
  }).plugin(tsify)
);

gulp.task("copy-html", function () {
  return gulp.src(paths.pages).pipe(gulp.dest("dist"));
});

function bundle() {
  return watchedBrowserify
    .bundle()
    .on("error", fancy_log)
    .pipe(source("bundle.js"))
    .pipe(gulp.dest("dist"));
}

gulp.task("default", gulp.series(gulp.parallel("copy-html"), bundle));
watchedBrowserify.on("update", bundle);
watchedBrowserify.on("log", fancy_log);
```

> [!tip] 三处关键改动
> 1. 把 browserify 实例包进 `watchify(...)` 并保留结果；
> 2. `watchedBrowserify.on("update", bundle)`——TS 文件变化时自动重新打包；
> 3. `watchedBrowserify.on("log", fancy_log)`——记录到控制台（可选但利于调试）。
>
> 因为 (1)(2)，必须把打包函数抽出来命名（`bundle`），让 Watchify 和 Gulp 都能调用。现在运行 `gulp` 它会保持运行，保存 `main.ts` 就会看到增量输出。

### 4.2 Terser：压缩

安装（Terser 混淆代码，还需 `vinyl-buffer`、`gulp-sourcemaps` 保持源映射）：

```typescript
npm install --save-dev gulp-terser vinyl-buffer gulp-sourcemaps
```

改造：

```typescript
var gulp = require("gulp");
var browserify = require("browserify");
var source = require("vinyl-source-stream");
var terser = require("gulp-terser");
var tsify = require("tsify");
var sourcemaps = require("gulp-sourcemaps");
var buffer = require("vinyl-buffer");
var paths = {
  pages: ["src/*.html"],
};

gulp.task("copy-html", function () {
  return gulp.src(paths.pages).pipe(gulp.dest("dist"));
});

gulp.task(
  "default",
  gulp.series(gulp.parallel("copy-html"), function () {
    return browserify({
      basedir: ".",
      debug: true,
      entries: ["src/main.ts"],
      cache: {},
      packageCache: {},
    })
      .plugin(tsify)
      .bundle()
      .pipe(source("bundle.js"))
      .pipe(buffer())
      .pipe(sourcemaps.init({ loadMaps: true }))
      .pipe(terser())
      .pipe(sourcemaps.write("./"))
      .pipe(gulp.dest("dist"));
  })
);
```

> [!tip] 解读
> terser 本身只有一个调用——`buffer` 和 `sourcemaps` 的调用是为了**保持源映射有效**，并输出成一个独立的 sourcemap 文件（而非内联）。运行后 `bundle.js` 变成不可读的压缩文件。

### 4.3 Babel：语法转换

安装 Babelify 和 ES2015 预设：

```typescript
npm install --save-dev babelify@8 babel-core babel-preset-es2015 vinyl-buffer gulp-sourcemaps
```

> [!warning] 注意
> Babelify 默认只处理 `.js`、`.es`、`.es6`、`.jsx` 扩展名，所以要把 `.ts` 作为选项加进去（见下面的 `extensions: [".ts"]`）。

改造 gulpfile：

```typescript
var gulp = require("gulp");
var browserify = require("browserify");
var source = require("vinyl-source-stream");
var tsify = require("tsify");
var sourcemaps = require("gulp-sourcemaps");
var buffer = require("vinyl-buffer");
var paths = {
  pages: ["src/*.html"],
};

gulp.task("copy-html", function () {
  return gulp.src(paths.pages).pipe(gulp.dest("dist"));
});

gulp.task(
  "default",
  gulp.series(gulp.parallel("copy-html"), function () {
    return browserify({
      basedir: ".",
      debug: true,
      entries: ["src/main.ts"],
      cache: {},
      packageCache: {},
    })
      .plugin(tsify)
      .transform("babelify", {
        presets: ["es2015"],
        extensions: [".ts"],
      })
      .bundle()
      .pipe(source("bundle.js"))
      .pipe(buffer())
      .pipe(sourcemaps.init({ loadMaps: true }))
      .pipe(sourcemaps.write("./"))
      .pipe(gulp.dest("dist"));
  })
);
```

还要把 TS 的目标设为 ES2015，让 Babel 接着把它转成 ES5：

```typescript
{
  "files": ["src/main.ts"],
  "compilerOptions": {
    "noImplicitAny": true,
    "target": "es2015"
  }
}
```

> [!important] 关键结论
> 这是一个**两段式降级**：TS 先把 TS 代码编译成 ES2015，Babel 再把 ES2015 转成 ES5。对于这么简单的脚本，Babel 的 ES5 输出和 TS 的输出会很相似——但 Babel 的价值在于它支持 TS 不提供的广泛自定义转换。

```mermaid
flowchart LR
    A["*.ts"] --> B["tsify<br/>TS → ES2015/ES5"]
    B --> C["babelify（可选）<br/>ES2015 → ES5"]
    C --> D["terser（可选）<br/>压缩"]
    D --> E["bundle.js + sourcemap"]
    F["Watchify（可选）<br/>监听 file change"] -.触发重新打包.-> B
```

---

## 📌 核心要点速查

| 工具/步骤 | 作用 | 关键 API |
| :--- | :--- | :--- |
| gulp-typescript | 编译 TS | `tsProject.src().pipe(tsProject()).js` |
| 模块 | ESM 语法 → CJS 输出 | TS 默认 `module: commonjs` |
| Browserify | 打包模块成单文件 | `browserify({...}).plugin(tsify).bundle()` |
| tsify | 让 Browserify 用 TS | `.plugin(tsify)` |
| vinyl-source-stream | 输出转 vinyl 格式 | `source("bundle.js")` |
| gulp 4 组合 | 任务编排 | `gulp.series` / `gulp.parallel` |
| Watchify | 增量监听 | `watchify(...)` + `.on("update", bundle)` |
| Terser | 压缩 | `.pipe(terser())` + buffer/sourcemaps |
| Babelify | 语法转换 | `.transform("babelify", {presets, extensions})` |
| debug + sourceMap | 浏览器调试 TS | `debug: true` |

---

## ⚠️ 常见误区

> [!warning] 误区 1：用了 `import`/`export`，输出就是 ESM 模块
> 不是。TS 默认把模块语法编译成 CommonJS。教程里明确说「尽管用了 ES2015 模块语法，TS 仍生成 Node 用的 CommonJS」。要改输出格式需设 `module` 选项。

> [!warning] 误区 2：gulp 3 和 gulp 4 的任务写法一样
> 不一样。教程用 gulp 4 的 `gulp.series`/`gulp.parallel` 组合任务；gulp 3 用数组依赖。混用会报错，注意锁定 `gulp@4.0.0`。

> [!warning] 误区 3：Terser/Babel 只要加一个 `.pipe(terser())` 就行
> 不够。它们会破坏源映射，必须配合 `vinyl-buffer` + `gulp-sourcemaps`（`sourcemaps.init({loadMaps:true})` 和 `sourcemaps.write("./")`）保证调试信息不丢。

> [!warning] 误区 4：Babelify 会自动处理 `.ts` 文件
> 不会。它默认只处理 js/jsx/es/es6，必须用 `extensions: [".ts"]` 显式加上。

> [!warning] 误区 5：`paths` 别名只在 tsconfig 配好就够了
> 不够。`paths` 不改变输出路径，打包时还得让 Browserify/Webpack 也认识这些别名（这是所有打包器的通用注意事项）。

---

## ✏️ 巩固例题（5 道）

> [!note] 说明
> 前 2 题基础、中间 2 题进阶、最后 1 题综合。建议先独立思考，再展开答案。

### 第 1 题 · 简述

`gulp-typescript` 的最小 gulpfile 里，`tsProject.src().pipe(tsProject()).js.pipe(gulp.dest("dist"))` 这条链每一环做什么？

> [!quote]- 答案与解析
> **答案：**
> - `tsProject.src()`：按 tsconfig 读取 TS 源文件流；
> - `.pipe(tsProject())`：用 TS 编译器编译，得到一个含 `.js`、`.d.ts` 等产物的结果；
> - `.js`：从中取出 JS 产物流；
> - `.pipe(gulp.dest("dist"))`：把 JS 写入 dist 目录。
>
> 解析：体现了 gulp「流」的核心思想——数据像水一样在管道里逐级处理。

### 第 2 题 · 简述

教程里用了 ES2015 的 `import`/`export` 语法，为什么生成的却是 CommonJS 模块？

> [!quote]- 答案与解析
> **答案：** 因为 TS 的默认 `module` 设置会生成 CommonJS。输入语法（ESM 的 import/export）与输出格式（CJS 的 require/module.exports）是**解耦**的——TS 把 ESM 语法编译成目标格式。
>
> 想改变输出格式，可以在 tsconfig/gulp 选项对象里设 `module`。
>
> 解析：这是 [[02-模块理论|模块理论]] 的核心概念之一，也是 Browserify 能直接接手的原因（Browserify 用的正是 CommonJS）。

### 第 3 题 · 简述

Browserify、tsify、vinyl-source-stream 三者分别解决什么问题？

> [!quote]- 答案与解析
> **答案：**
> - **Browserify**：把浏览器里无法直接用的多个 CommonJS 模块，打包成一个能在浏览器运行的 `bundle.js`；
> - **tsify**：Browserify 的插件，让打包过程能调用 TS 编译器处理 `.ts` 文件（类似 gulp-typescript 在 gulp 里的角色）；
> - **vinyl-source-stream**：Browserify 输出的是 Node 流，gulp 需要 vinyl 格式——它负责把前者转成后者，才能继续 `.pipe(gulp.dest())`。
>
> 解析：三者串成一条链 `browserify().plugin(tsify).bundle()` → `source("bundle.js")` → `gulp.dest()`。

### 第 4 题 · 简述

Watchify 的 gulpfile 里为什么要抽出一个具名的 `bundle()` 函数，并绑定 `.on("update", bundle)`？

> [!quote]- 答案与解析
> **答案：** 因为 Watchify 要**长期运行**：首次打包后，每次监听到文件变化都要重新打包。抽出具名 `bundle()` 让两处都能调用——gulp 的 `default` 任务首次调用它，`watchedBrowserify.on("update", bundle)` 在变化时再次调用它。
>
> 这样形成「编辑 → 保存 → 自动增量重新打包 → 浏览器刷新」的高效开发循环。
>
> 解析：Watchify 的 `cache`/`packageCache` 让增量打包只重编译变化部分，所以比每次全量打包快得多。

### 第 5 题 · 简述

为什么要叠加 Terser/Babel 时必须配合 `vinyl-buffer` 和 `gulp-sourcemaps`？如果只 `.pipe(terser())` 会怎样？

> [!quote]- 答案与解析
> **答案：** Terser（压缩）和 Babel（转换）都会**改写代码内容**，使之前 Browserify 生成的 sourceMap 失效。
>
> - `vinyl-buffer()`：把流转换成 buffer，供需要完整内容的插件处理；
> - `sourcemaps.init({loadMaps: true})`：加载已有的源映射；
> - `sourcemaps.write("./")`：在转换后写出新的、独立的 sourcemap 文件。
>
> 如果只 `.pipe(terser())` 而不处理 sourcemaps，压缩后的代码将与原始 TS 失去映射——浏览器里无法再断点调试 `.ts`，只能在压缩后的乱码里调试。
>
> 解析：这体现了构建流水线的一个通用原则——**每一步转换都要维护源码映射**，否则调试体验会断链。

---

> [!success] 完成本篇！
> 你已经掌握了用 gulp 搭建 TS 构建流水线的完整套路。想在 .NET 环境里实践读 [[01-ASPNET核心|01 · ASP.NET Core]]，想深入 DOM 类型操作读 [[03-DOM操作|03 · DOM 操作]]。
