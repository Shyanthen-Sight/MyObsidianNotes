---
title: "01 · ASP.NET Core"
aliases:
  - ASP.NET Core
  - ASP.NET Core + TypeScript 入门
tags:
  - TypeScript
  - 教程
  - ASP.NET Core
  - Visual Studio
source: https://ts.nodejs.cn/docs/handbook/asp-net-core.html
category: 教程
order: 01
---

# 01 · ASP.NET Core

> [!abstract] 一句话概括
> 这是一篇**手把手的环境搭建教程**：教你如何在一个空的 ASP.NET Core 项目里接入 TypeScript——配好静态文件服务、写好 `tsconfig.json`、用 gulp 把编译产物搬到 `wwwroot`、最后写一个能实时响应输入的 HTML 页面。核心不是 TS 语法，而是「**TS 编译产物如何进入 .NET 的静态资源管线**」。

> [!info] 本篇定位
> 官网「教程」系列的第一篇，面向想在 **Visual Studio + ASP.NET Core** 里用 TypeScript 做前端的开发者。它假设你熟悉 VS 的基本操作，但不要求 TS 经验。
>
> 这篇的姊妹篇是 [[02-Gulp|02 · Gulp]]——那篇更系统地讲 gulp 与 Browserify/Babel/Terser 的组合；本篇则是 .NET 环境下的最小可用闭环。DOM 类型相关背景见 [[03-DOM操作|03 · DOM 操作]]。

---

## 🗺️ 本篇知识地图

```mermaid
flowchart TD
    A["创建 ASP.NET Core 空项目"] --> B["安装 NuGet 包<br/>StaticFiles + TypeScript.MSBuild"]
    B --> C["Startup.cs<br/>启用 DefaultFiles + StaticFiles"]
    C --> D["添加 scripts/app.ts<br/>sayHello 函数"]
    D --> E["配置 tsconfig.json<br/>noEmitOnError + sourceMap"]
    E --> F["设置 NPM + gulp<br/>搬运 JS 到 wwwroot"]
    F --> G["编写 index.html<br/>onkeyup 触发 sayHello"]
    G --> H["运行 + 调试<br/>Edge F12 断点"]
```

---

## 一、准备环境

### 1.1 安装

首先需要安装 **ASP.NET Core**。本快速入门需要 **Visual Studio 2015 或 2017**。

如果 VS 版本尚未安装最新 TypeScript，需要手动安装它。

> [!tip] 时代背景
> 官网这篇教程写于 VS 2015/2017 时代，体现了当时的工具链（NuGet + `Microsoft.TypeScript.MSBuild` + gulp + Task Runner Explorer）。现代 .NET 项目多用内置的模块捆绑与压缩，但理解这套流程，对搞清「TS 编译 → 静态资源」的关系仍有价值。

### 1.2 创建项目

1. 选择 **文件 → 新建项目**（Ctrl + Shift + N）；
2. 在项目搜索栏搜索 **.NET Core**；
3. 选择 **ASP.NET Core Web 应用**，点**下一步**；
4. 命名项目和解决方案，点**创建**；
5. 在最后窗口选 **空** 模板，点**创建**。

先运行一次应用，确保它正常工作。

---

## 二、设置服务器

### 2.1 安装 NuGet 包

打开 **依赖 → 管理 NuGet 包 → 浏览**，搜索并安装：

- `Microsoft.AspNetCore.StaticFiles`
- `Microsoft.TypeScript.MSBuild`

### 2.2 修改 Startup.cs

打开 `Startup.cs`，把 `Configure` 函数改成：

```typescript
public void Configure(IApplicationBuilder app, IHostEnvironment env)
{
    if (env.IsDevelopment())
    {
        app.UseDeveloperExceptionPage();
    }

    app.UseDefaultFiles();
    app.UseStaticFiles();
}
```

> [!tip] 解读
> - `UseDefaultFiles()`：让访问根路径时自动找 `index.html` 之类的默认文件。
> - `UseStaticFiles()`：启用静态文件服务——这是 TS 编译出的 `app.js` 和 `index.html` 能被浏览器访问的前提。
>
> 官网提到：可能需要**重启 VS**，让 `UseDefaultFiles` 和 `UseStaticFiles` 下方的红色波浪线消失。

---

## 三、添加 TypeScript 代码

### 3.1 建 scripts 文件夹

添加一个新文件夹，命名为 `scripts`。

### 3.2 添加 app.ts

右键点击 `scripts` → **新建项** → 选择 **TypeScript 文件**，命名为 `app.ts`。

加入示例代码：

```typescript
function sayHello() {
  const compiler = (document.getElementById("compiler") as HTMLInputElement)
    .value;
  const framework = (document.getElementById("framework") as HTMLInputElement)
    .value;
  return `Hello from ${compiler} and ${framework}!`;
}
```

> [!tip] 解读
> - `document.getElementById` 返回 `HTMLElement | null`，用类型断言 `as HTMLInputElement` 告诉 TS「这是个输入框」，才能访问 `.value`。这是 [[03-DOM操作|DOM 操作]] 里的核心技巧。
> - 用模板字符串拼出问候语，读取两个输入框的值。

---

## 四、设置构建

### 4.1 配置 tsconfig.json

右键 `scripts` → **新建项** → **TypeScript 配置文件**，用默认名 `tsconfig.json`。把内容替换为：

```typescript
{
  "compilerOptions": {
    "noEmitOnError": true,
    "noImplicitAny": true,
    "sourceMap": true,
    "target": "es6"
  },
  "files": ["./app.ts"],
  "compileOnSave": true
}
```

| 选项 | 作用 |
| :--- | :--- |
| `noEmitOnError` | 有任何错误时不输出结果 |
| `noImplicitAny` | 对隐式 `any` 的表达式/声明报错——确保不意外写出未类型化的代码 |
| `sourceMap` | 生成对应的 `.map` 文件，支持在浏览器里调试原始 TS |
| `target` | 指定 ECMAScript 目标版本（`es6`）；`"ESNext"` 表示最新支持版本 |

> [!important] 关键结论
> `noImplicitAny` 在写新代码时是个好习惯——它能确保你不会意外写下没有类型的代码。`compileOnSave: true` 让你在运行中的网页应用里更新代码更轻松。

### 4.2 设置 NPM

右键项目 → **新建项** → **NPM 配置文件**，用默认名 `package.json`。

在 `devDependencies` 部分添加 `gulp` 和 `del`：

```typescript
"devDependencies": {
    "gulp": "4.0.2",
    "del": "5.1.0"
}
```

保存后 VS 应自动安装；若没有，右键 `package.json` 选**还原包**。之后解决方案资源管理器里会出现 `npm` 文件夹。

### 4.3 设置 gulp

右键项目 → **新建项** → **JavaScript 文件**，命名 `gulpfile.js`：

```typescript
/// <binding AfterBuild='default' Clean='clean' />
/*
This file is the main entry point for defining Gulp tasks and using Gulp plugins.
Click here to learn more. http://go.microsoft.com/fwlink/?LinkId=518007
*/

var gulp = require("gulp");
var del = require("del");

var paths = {
  scripts: ["scripts/**/*.js", "scripts/**/*.ts", "scripts/**/*.map"],
};

gulp.task("clean", function () {
  return del(["wwwroot/scripts/**/*"]);
});

gulp.task("default", function (done) {
    gulp.src(paths.scripts).pipe(gulp.dest("wwwroot/scripts"));
    done();
});
```

> [!tip] 解读
> - 第一行 `/// <binding AfterBuild='default' Clean='clean' />` 告诉 VS：构建完成后运行 `default` 任务，清理构建时运行 `clean` 任务。
> - `default` 任务用 `gulp.src(...).pipe(gulp.dest(...))` 把 `scripts/` 下的 js/ts/map 文件**搬运**到 `wwwroot/scripts/`——因为 ASP.NET Core 只从 `wwwroot` 提供静态文件。
> - `clean` 任务用 `del` 删除 `wwwroot/scripts/` 下的旧文件。
>
> 右键 `gulpfile.js` → **任务运行器资源管理器**，若没显示 default/clean 任务，刷新一下。

```mermaid
flowchart LR
    A["scripts/app.ts"] --> B["tsc 编译"]
    B --> C["scripts/app.js + app.js.map"]
    C --> D["gulp default 任务"]
    D --> E["wwwroot/scripts/app.js"]
    E --> F["浏览器通过静态文件服务加载"]
```

---

## 五、编写 HTML 页面

右键 `wwwroot`（看不到就先构建项目），添加 `index.html`：

```typescript
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8" />
    <script src="scripts/app.js"></script>
    <title></title>
</head>
<body>
    <div id="message"></div>
    <div>
        Compiler: <input id="compiler" value="TypeScript" onkeyup="document.getElementById('message').innerText = sayHello()" /><br />
        Framework: <input id="framework" value="ASP.NET" onkeyup="document.getElementById('message').innerText = sayHello()" />
    </div>
</body>
</html>
```

> [!tip] 解读
> - `<script src="scripts/app.js">` 加载的正是 gulp 搬运过来的编译产物。
> - 两个输入框的 `onkeyup` 事件调用 `sayHello()`（定义在 `app.ts` 里，编译后在全局作用域可用），把结果显示在 `#message` 里。

---

## 六、测试与调试

### 6.1 测试

1. 运行项目；
2. 在输入框里键入内容，应看到消息出现/变化。

### 6.2 调试

1. 在 Edge 中按 **F12**，点击**调试器**选项卡；
2. 查看第一个 localhost 文件夹，然后找到 `scripts/app.ts`；
3. 在 `return` 那行放置**断点**；
4. 在框中键入，确认断点在 TypeScript 代码中命中、检查工作正常。

> [!important] 关键结论
> 能在浏览器里直接断点调试 `.ts` 文件，靠的是 `sourceMap: true` 生成的 `.map` 文件——它把编译后的 JS 映射回原始 TS 源码。恭喜你，已经用 TypeScript 前端构建了自己的 .NET Core 项目。

---

## 📌 核心要点速查

| 步骤 | 关键动作 | 目的 |
| :--- | :--- | :--- |
| 服务器 | `UseDefaultFiles` + `UseStaticFiles` | 让 wwwroot 里的静态文件可被访问 |
| TS 代码 | 类型断言 `as HTMLInputElement` | 拿到输入框的 `.value` |
| tsconfig | `noImplicitAny` + `sourceMap` | 强制类型 + 支持调试 |
| NPM | gulp + del | 构建搬运工具 |
| gulp | `default` 任务搬到 wwwroot | 编译产物进入静态管线 |
| HTML | `<script src>` + `onkeyup` | 加载产物 + 交互 |
| 调试 | 浏览器 F12 + 断点 | 靠 sourceMap 调试 TS 源码 |

---

## ⚠️ 常见误区

> [!warning] 误区 1：TS 编译出的 app.js 放在 scripts/ 就能被浏览器访问
> 不能。ASP.NET Core 默认只从 `wwwroot` 提供静态文件，所以必须用 gulp 把产物搬到 `wwwroot/scripts/`，并启用 `UseStaticFiles()`。

> [!warning] 误区 2：`document.getElementById(...).value` 直接能用
> 不行。`getElementById` 返回 `HTMLElement | null`，`HTMLElement` 上没有 `.value`。必须断言成 `as HTMLInputElement`（还要处理 `null`）。详见 [[03-DOM操作|DOM 操作]]。

> [!warning] 误区 3：关掉 noImplicitAny 更省事
> 不建议。它会掩盖未类型化的代码，失去 TS 的核心价值。写新代码时开启它，能确保类型安全。

> [!warning] 误区 4：没有 sourceMap 也能在浏览器调试 TS
> 不能。没有 `.map` 文件，浏览器只能看到编译后的 JS，无法断点到原始 `.ts`。`sourceMap: true` 是调试 TS 的前提。

---

## ✏️ 巩固例题（5 道）

> [!note] 说明
> 前 2 题基础、中间 2 题进阶、最后 1 题综合。建议先独立思考，再展开答案。

### 第 1 题 · 简述

为什么需要 `UseStaticFiles()` 和 gulp 搬运这两步，缺一不可？

> [!quote]- 答案与解析
> **答案：**
> - `UseStaticFiles()`：让 ASP.NET Core 具备从 `wwwroot` 提供静态文件的能力——没有它，浏览器请求 `app.js` 会 404。
> - gulp 搬运：TS 编译产物默认在 `scripts/`，不在 `wwwroot` 里——不搬，静态文件服务也找不到它。
>
> 解析：一个开关服务、一个把文件放到服务目录，两者配合才能让浏览器加载到编译产物。

### 第 2 题 · 简述

`tsconfig.json` 里 `noEmitOnError` 和 `sourceMap` 各起什么作用？

> [!quote]- 答案与解析
> **答案：**
> - `noEmitOnError: true`：只要报告任何类型错误，就不输出 JS——避免把有问题的代码发布出去。
> - `sourceMap: true`：生成 `.map` 文件，把编译后的 JS 映射回原始 TS，支持在浏览器里断点调试 `.ts` 源码。
>
> 解析：前者保证质量，后者改善调试体验。

### 第 3 题 · 简述

`sayHello` 里为什么要写 `(document.getElementById("compiler") as HTMLInputElement).value`，而不是直接 `.value`？

> [!quote]- 答案与解析
> **答案：** 因为 `document.getElementById` 的返回类型是 `HTMLElement | null`。`HTMLElement` 是通用元素类型，没有 `value` 属性（`value` 是 `HTMLInputElement` 特有的），而且可能是 `null`。
>
> 用 `as HTMLInputElement` 断言，是告诉 TS「我确定这是个输入框」，从而允许访问 `.value`。更严谨的写法还应处理 `null`（如用可选链或判空）。
>
> 解析：这是 DOM 操作里最常见的类型断言场景，详见 [[03-DOM操作|DOM 操作]]。

### 第 4 题 · 简述

gulpfile 第一行的 `/// <binding AfterBuild='default' Clean='clean' />` 注释有什么作用？

> [!quote]- 答案与解析
> **答案：** 这是 Visual Studio 的 binding 指令，告诉 VS：在**构建完成后**自动运行 gulp 的 `default` 任务，在**清理构建**时运行 `clean` 任务。
>
> 这样开发者不用手动执行 gulp——构建项目时编译产物就自动被搬到 `wwwroot/scripts/`。配合 tsconfig 的 `compileOnSave: true`，形成了「保存即编译、构建即搬运」的自动化流程。
>
> 解析：体现了教程时代 VS 与 gulp 的集成方式（Task Runner Explorer）。

### 第 5 题 · 简述

请串起从「在输入框键入」到「页面显示消息」的完整链路，指出每一环涉及的技术。

> [!quote]- 答案与解析
> **答案：** 完整链路：
>
> 1. **编写**：`app.ts` 里定义 `sayHello()`，用 `as HTMLInputElement` 读输入框 `.value`，模板字符串拼结果；
> 2. **编译**：tsc 按 `tsconfig.json`（`target: es6`、`sourceMap`）把 `app.ts` 编译成 `app.js` + `.map`；
> 3. **搬运**：gulp 的 `default` 任务（构建后由 `<binding>` 触发）把 `scripts/*` 搬到 `wwwroot/scripts/`；
> 4. **服务**：ASP.NET Core 的 `UseStaticFiles()` 让浏览器能访问 `wwwroot/scripts/app.js`；
> 5. **加载**：`index.html` 用 `<script src="scripts/app.js">` 加载脚本；
> 6. **交互**：输入框 `onkeyup` 调用全局的 `sayHello()`，把结果写入 `#message` 的 `innerText`；
> 7. **调试**：浏览器 F12 借助 `.map` 断点到原始 `app.ts`。
>
> 解析：这道题检验你是否理解「TS 前端如何融入 .NET 静态资源管线」这个教程核心目标。

---

> [!success] 完成本篇！
> 你已经搭好了 ASP.NET Core + TypeScript 的最小闭环。想系统学习 gulp 构建（Browserify、Babel、Terser、Watchify）读 [[02-Gulp|02 · Gulp]]，想深入 DOM 类型读 [[03-DOM操作|03 · DOM 操作]]。
