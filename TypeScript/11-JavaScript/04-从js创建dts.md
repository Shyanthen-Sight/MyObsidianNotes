---
title: "04 · 从 JS 创建 d.ts"
aliases:
  - Creating .d.ts Files from .js files
  - 用 JSDoc 生成声明
tags:
  - TypeScript
  - JavaScript
  - d.ts
  - 编译器
source: https://ts.nodejs.cn/docs/handbook/declaration-files/dts-from-js.html
category: JavaScript
order: 04
---

# 04 · 从 JS 创建 d.ts

> [!abstract] 一句话概括
> 自 TypeScript 3.7 起，你可以**直接用 JSDoc 语法从 JS 生成 `.d.ts`**：不用把项目移植到 TS，也不用手写维护声明文件。只需给 JS 加上 JSDoc，再配一份「读 JS、只吐声明」的 `tsconfig.json`，运行 `tsc` 就得到类型声明。

> [!info] 本篇定位
> 「JavaScript」专题的收尾，把前几篇的 **JSDoc 书写**与**编译器配置**串成一条完整的产出链。它面向想「零移植获取类型声明」的库作者。JSDoc 标签见 [[03-JSDoc参考资料|JSDoc 参考资料]]，配置背景见 [[04-从JavaScript迁移|从 JavaScript 迁移]]。

---

## 🗺️ 本篇知识地图

```mermaid
flowchart TD
    A["JSDoc 写在 .js 中"] --> B["① 安装 TypeScript<br/>devDependency"]
    B --> C["② tsconfig.json<br/>allowJs + declaration<br/>+ emitDeclarationOnly"]
    C --> D["③ 运行 tsc<br/>生成 .d.ts"]
    D --> E["④ (可选) package.json<br/>引用 types"]
    E --> F["使用者获得类型"]
    C --> C1["outDir: 声明输出目录"]
    C --> C2["declarationMap: 转到源码"]
```

---

## 一、为什么从 JS 生成 d.ts

> [!question] 思考题
> 一个纯 JS 写的库，想让 TS 用户用起来有补全和类型检查，除了「手写 `.d.ts`」和「整体移植成 TS」，还有第三条路吗？

有。官网开篇就点明：TypeScript 3.7 增加了**用 JSDoc 语法从 JavaScript 生成 `.d.ts`** 的支持。

这种模式的价值在于：

- 你可以拥有**由 TypeScript 提供支持的编辑器体验**；
- **而无需**把项目移植到 TypeScript；
- 也**无需**在代码库中手动维护 `.d.ts` 文件。

> [!important] 核心思想
> 类型信息的「源头」写进 JS 的 JSDoc 注释里，声明文件由编译器**自动生成**。这样类型与源码天然同步，不会出现「代码改了、声明忘了改」的漂移问题。TS 支持大多数 JSDoc 标签，可参见 [[03-JSDoc参考资料|JSDoc 参考资料]]。

---

## 二、设置项目：四步

要在项目中开启 `.d.ts` 生成，**最多需要四步**：

1. 把 TypeScript 加入开发依赖；
2. 添加 `tsconfig.json` 配置 TypeScript；
3. 运行 TS 编译器，为 JS 文件生成对应 `.d.ts`；
4. （可选）编辑 `package.json` 以引用类型。

```mermaid
flowchart LR
    S1["npm i -D typescript"] --> S2["写 tsconfig.json"]
    S2 --> S3["运行 tsc"]
    S3 --> S4["改 package.json types"]
    style S4 stroke-dasharray: 5 5
```

> [!tip] 解读
> 第 4 步标为「可选」，是因为只有当你要把包发布、让使用者自动找到声明时才需要。若只是内部使用，前三步就够。

---

## 三、TS 配置

TSConfig 是一个 jsonc 文件，配置编译器标志并声明文件位置。官网给出的配置如下：

```typescript
{
  // Change this to match your project
  "include": ["src/**/*"],

  "compilerOptions": {
    // Tells TypeScript to read JS files, as
    // normally they are ignored as source files
    "allowJs": true,
    // Generate d.ts files
    "declaration": true,
    // This compiler run should
    // only output d.ts files
    "emitDeclarationOnly": true,
    // Types should go into this directory.
    // Removing this would place the .d.ts files
    // next to the .js files
    "outDir": "dist",
    // go to js file when using IDE functions like
    // "Go to Definition" in VSCode
    "declarationMap": true
  }
}
```

### 3.1 每个选项在做什么

| 选项 | 作用 | 缺了会怎样 |
| :--- | :--- | :--- |
| `include` | 指定读取 `src` 下文件 | 可能读不到源码 |
| `allowJs` | 把 `.js` 当作输入 | JS 被忽略，无声明产出 |
| `declaration` | 生成 `.d.ts` | 不产声明 |
| `emitDeclarationOnly` | 只输出 `.d.ts`，不输出 `.js` | 会同时产 JS，覆盖/重复 |
| `outDir` | 声明输出到 `dist` | 声明散落在 `.js` 旁边 |
| `declarationMap` | 生成 `.d.ts.map`，支持跳回源码 | 「转到定义」落到声明而非源码 |

> [!tip] 解读
> 这套配置和前文 [[04-从JavaScript迁移|迁移]]、[[05-Babel与TypeScript|Babel 混合模式]] 里出现的 `declaration + emitDeclarationOnly` 组合一脉相承，意图始终如一：**只让 `tsc` 产出类型声明**，实现代码由其他环节负责（这里就是原始 JS 本身）。

### 3.2 用 CLI 替代

不想用 TSConfig，也能直接用命令行，行为等价：

```typescript
npx -p typescript tsc src/**/*.js --declaration --allowJs --emitDeclarationOnly --outDir types
```

> [!important] 关键结论
> 无论配置文件还是 CLI，核心三件套不变：`--allowJs` 读 JS、`--declaration` 产声明、`--emitDeclarationOnly` 只产声明。`--outDir` 决定落点。可在 tsconfig 参考中了解更多选项。

---

## 四、运行编译器

运行方式见安装页面。有一个容易忽略的细节：

> [!warning] 别把声明排除在包外
> 如果你的项目有 `.gitignore` 文件，需要确保生成的 `.d.ts` 文件**包含在你的发布包中**，而不是被忽略掉。否则使用者拿不到声明。

---

## 五、编辑 package.json：让 TS 找到声明

TypeScript 在 `package.json` 中复刻了 Node 的模块解析，并**额外增加了一步寻找 `.d.ts`**。大致顺序是：

1. 先检查可选的 `types` 字段；
2. 再检查 `main` 字段；
3. 最后在根目录尝试 `index.d.ts`。

### 5.1 有 types 字段时

| Package.json | 默认 `.d.ts` 的位置 |
| :--- | :--- |
| 没有 `types` 字段 | 检查 `main`，然后是 `index.d.ts` |
| `"types": "main.d.ts"` | `main.d.ts` |
| `"types": "./dist/main.js"` | `./dist/main.d.ts`（若缺失则使用 `main`） |

### 5.2 无 types 字段时

| Package.json | 默认 `.d.ts` 的位置 |
| :--- | :--- |
| 无 `main` 字段 | `index.d.ts` |
| `"main": "index.js"` | `index.d.ts` |
| `"main": "./dist/index.js"` | `./dist/index.d.ts` |

> [!tip] 解读
> 注意 `"types": "./dist/main.js"` 这一行——它写的是 `.js`，TS 会自动把它**映射**到同名的 `./dist/main.d.ts`。这解释了为什么很多包的 `types` 字段填的是 `.js` 路径也能工作。理解这套解析规则，能帮你快速定位「为什么装好了包却没有类型」。

---

## 六、给 d.ts 写测试

官网最后给了一个实用建议：如果你想为生成的 `.d.ts` 文件编写测试，可以尝试 **tsd** 或 **TSTyche** 这两个工具。

> [!tip] 解读
> 声明文件是「给机器看的 API 契约」，值得像业务代码一样被测试。tsd / TSTyche 能断言「某类型是否如预期那样接受/拒绝某个值」，避免声明悄悄写错。

---

## 📌 核心要点速查

| 要点 | 一句话 | 例子/选项 |
| :--- | :--- | :--- |
| 版本起点 | TS 3.7 起支持 | — |
| 核心思路 | JSDoc 为源，声明自生成 | — |
| 读 JS | 必须开启 | `allowJs: true` |
| 产声明 | 只输出声明 | `declaration` + `emitDeclarationOnly` |
| 落点 | 声明输出目录 | `outDir: "dist"` |
| 跳源码 | 声明映射 | `declarationMap: true` |
| CLI 等价 | 三件套 | `--allowJs --declaration --emitDeclarationOnly` |
| 包引用 | types 优先于 main | `"types": "./dist/main.js"` |
| 测试工具 | tsd / TSTyche | — |

---

## ⚠️ 常见误区

> [!warning] 误区 1：生成 d.ts 必须把项目改成 TS
> 错。这套方案的前提恰恰是**保持 JS**，类型来源是 JSDoc 注释。无需移植。

> [!warning] 误区 2：`types` 字段必须指向 .d.ts
> 不必。填 `.js` 路径（如 `./dist/main.js`）也 OK，TS 会自动映射到同名 `.d.ts`。若该 `.d.ts` 缺失，则回退到 `main`。

> [!warning] 误区 3：`emitDeclarationOnly` 可以省略
> 不建议。省略它，`tsc` 会同时产出 `.js`，可能与原始 JS 重复甚至覆盖。只产声明的意图需要用这个开关表达清楚。

> [!warning] 误区 4：生成的 d.ts 会被自动发布
> 不会。若有 `.gitignore`，务必确认 `.d.ts` 未被排除，否则发布包里没有声明。

---

## ✏️ 巩固例题（5 道）

> [!note] 说明
> 前 2 题基础、中间 2 题进阶、最后 1 题综合。建议先独立思考，再展开答案。

### 第 1 题 · 版本与思路

从哪个版本起 TypeScript 支持从 JS 生成 `.d.ts`？其核心思路是什么？

> [!quote]- 答案与解析
> **答案：** 自 TypeScript **3.7** 起支持。核心思路是**以 JSDoc 注释作为类型来源**，由编译器自动生成 `.d.ts`，无需移植到 TS，也无需手写维护声明。
>
> 解析：这让「代码改了声明忘了改」的漂移问题消失——类型与源码天然同步。

### 第 2 题 · 配置三件套

要让 `tsc` 读 JS 但只产 `.d.ts`，`compilerOptions` 至少需要哪几个关键项？

> [!quote]- 答案与解析
> **答案：** `allowJs: true`（读 JS）、`declaration: true`（产声明）、`emitDeclarationOnly: true`（只产声明）。通常还配 `outDir` 指定输出目录。
>
> 解析：`allowJs` 缺了 JS 不被读取；`declaration` 缺了不产声明；`emitDeclarationOnly` 缺了会同时产 JS。三者共同界定「读 JS、只吐声明」的行为。

### 第 3 题 · 解析顺序

TS 在 `package.json` 中寻找 `.d.ts` 的大致顺序是什么？

> [!quote]- 答案与解析
> **答案：** 先检查可选的 `types` 字段，然后 `main` 字段，最后在根目录尝试 `index.d.ts`。
>
> 解析：`types` 优先级最高。若无 `types` 字段，则从 `main` 推出同名 `.d.ts`（如 `./dist/index.js` → `./dist/index.d.ts`），再不行才回退 `index.d.ts`。

### 第 4 题 · types 指向 .js

`"types": "./dist/main.js"` 这样的写法为什么也能工作？

> [!quote]- 答案与解析
> **答案：** 因为 TS 会把它自动**映射**到同名的 `./dist/main.d.ts`；若该 `.d.ts` 缺失，则回退使用 `main`。
>
> 解析：`types` 字段本质是「入口路径」，TS 对其做 `.js → .d.ts` 的映射。所以填 `.js` 路径是合法且常见的。

### 第 5 题 · 融会贯通

你维护一个纯 JS 的库，希望发布后 TS 用户能自动获得类型。请设计一套完整方案，包括配置、产出与发布注意点。

> [!quote]- 答案与解析
> **参考方案：**
>
> 1. **写 JSDoc**：在 JS 中用 `@type`、`@param`、`@returns`、`@typedef` 等标注类型（见 [[03-JSDoc参考资料|JSDoc 参考资料]]）。
> 2. **装 TypeScript**：`npm i -D typescript`。
> 3. **配 tsconfig**：`include: ["src/**/*"]`，`compilerOptions` 设 `allowJs: true`、`declaration: true`、`emitDeclarationOnly: true`、`outDir: "dist"`、`declarationMap: true`。
> 4. **运行编译**：`tsc`（或等价的 CLI：`tsc src/**/*.js --declaration --allowJs --emitDeclarationOnly --outDir types`）。
> 5. **发布前检查**：确认 `.gitignore` 没把 `.d.ts` 排除，保证声明随包发布。
> 6. **改 package.json**：用 `types` 指向声明入口（如 `"types": "./dist/main.js"`，会被映射到 `./dist/main.d.ts`），或用 `main` 让它自动推导。
> 7. **可选测试**：用 tsd 或 TSTyche 对声明做断言测试，防止契约写错。
>
> 核心思想：**JSDoc 为源、编译器产声明、package.json 指路、测试兜底**。

---

> [!success] 完成本篇！
> 下一篇推荐阅读 [[01-模块dts|01 · 模块 d.ts]]，学习如何手写一份规范的模块声明模板——当 JSDoc 自动生成不够用时，这是你的另一把利器。
