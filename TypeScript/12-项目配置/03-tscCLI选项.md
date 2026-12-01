---
title: "03 · tsc CLI 选项"
aliases:
  - tsc CLI Options
  - TypeScript 命令行选项
tags:
  - TypeScript
  - 项目配置
  - CLI
  - 编译器选项
source: https://ts.nodejs.cn/docs/handbook/compiler-options.html
category: 项目配置
order: 03
---

# 03 · tsc CLI 选项

> [!abstract] 一句话概括
> `tsc` 是 TypeScript 的编译器命令行入口，它既能按 [[01-tsconfig详解|tsconfig.json]] 编译整个项目，也能临时对几个文件"快编译"。本篇把它的选项分成四大类——**CLI 命令、构建选项、监视选项、编译器标志**——逐类拆解，让你知道什么场景该敲哪条命令。

> [!info] 本篇定位
> 本篇是配置和构建工具的"操作手册"：[[01-tsconfig详解|tsconfig.json]] 里能写的 `compilerOptions`，几乎都能在这里用 `--xxx` 命令行标志临时覆盖；[[04-项目引用|项目引用]] 依赖的 `--build`，[[06-配置监视|配置监视]] 依赖的 `--watch`，它们的完整开关都在这里。读懂本篇，你就掌握了驱动 TypeScript 编译器的全部旋钮。

---

## 🗺️ 本篇知识地图

```mermaid
flowchart TD
    A["tsc 命令行"] --> B["CLI 命令<br/>--help / --init / -p"]
    A --> C["构建选项<br/>--build / --clean / --force"]
    A --> D["监视选项<br/>--watch / --watchFile"]
    A --> E["编译器标志<br/>--target / --module / --strict"]

    B --> B1["--project 指定配置"]
    B --> B2["--showConfig 查看最终配置"]

    C --> C1["增量 + 依赖<br/>配合项目引用"]
    D --> D1["文件/目录监视策略"]

    E --> E1["输出相关<br/>outDir / declaration"]
    E --> E2["严格检查<br/>strict 系列"]
    E --> E3["模块解析<br/>module / moduleResolution"]
```

---

## 一、使用 CLI：四种典型调用

官网给出一组命令，覆盖了 `tsc` 最常见的用法。先逐条看懂它们：

```bash
# Run a compile based on a backwards look through the fs for a tsconfig.json
tsc

# Emit JS for just the index.ts with the compiler defaults
tsc index.ts

# Emit JS for any .ts files in the folder src, with the default settings
tsc src/*.ts

# Emit files referenced in with the compiler settings from tsconfig.production.json
tsc --project tsconfig.production.json

# Emit d.ts files for a js file with showing compiler options which are booleans
tsc index.js --declaration --emitDeclarationOnly

# Emit a single .js file from two files via compiler options which take string arguments
tsc app.ts util.ts --target esnext --outfile index.js
```

> [!tip] 逐条解读
> 1. **`tsc`**：不带任何参数，从当前目录向上查找 `tsconfig.json`，按配置编译整个项目（见 [[01-tsconfig详解|tsconfig 详解]]）。
> 2. **`tsc index.ts`**：只编译单个文件，用编译器默认值——**不读 tsconfig**。
> 3. **`tsc src/*.ts`**：用通配符编译一批文件，同样用默认值。
> 4. **`tsc --project tsconfig.production.json`**：显式指定配置文件，适合多套配置切换。
> 5. **`tsc index.js --declaration --emitDeclarationOnly`**：给 JS 文件生成 `.d.ts`，只输出声明不输出 JS。注意 `--declaration`、`--emitDeclarationOnly` 是**布尔标志**（写了就是 true，无需 `=true`）。
> 6. **`tsc app.ts util.ts --target esnext --outfile index.js`**：把两个文件合并输出成一个 `index.js`。`--target`、`--outfile` 是**带字符串参数的标志**。

> [!important] 两种标志形态
> - **布尔标志**：`--declaration`，出现即为 true；也可写 `--declaration false`。
> - **带值标志**：`--target esnext`，标志后跟一个值（字符串、数字或列表）。
>
> 记住这个区分，就理解了官网表格里 `Type` 一列的意义。

---

## 二、CLI 命令（CLI Commands）

这类选项控制 `tsc` 本身的"元行为"——查看信息、初始化项目、选择配置等，而不是具体的编译细节。

| 标志 | 类型 | 作用 |
| :--- | :--- | :--- |
| `--all` | boolean | 显示所有编译器选项 |
| `--help` | boolean | 显示 CLI 帮助信息 |
| `--ignoreConfig` | boolean | 忽略找到的 tsconfig，用命令行选项和文件构建 |
| `--init` | boolean | 初始化 TS 项目并创建 tsconfig.json |
| `--listFilesOnly` | boolean | 打印参与编译的文件名后停止处理 |
| `--locale` | string | 设置 TypeScript 消息语言（不影响输出） |
| `--project`（`-p`） | string | 指定配置文件路径或含 tsconfig.json 的目录 |
| `--showConfig` | boolean | 打印最终配置而不执行构建 |
| `--version` | boolean | 打印编译器版本 |

> [!tip] 两个实用技巧
> - **`tsc --init`**：新项目一键生成带注释的 `tsconfig.json` 模板，比手敲强得多。
> - **`tsc --showConfig`**：当你的配置用了 `extends`，想确认"最终生效的配置到底长什么样"时，它能把继承、展开后的完整配置打印出来——排查配置问题的利器（见 [[01-tsconfig详解|extends 覆盖规则]]）。

> [!note] `--ignoreConfig` 的意义
> 它解决了一个痛点：当目录下有 `tsconfig.json`，但你这次就是想"无视它、只用命令行参数编译几个文件"时，不用手动切目录或删配置，加一个 `--ignoreConfig` 即可。

---

## 三、构建选项（Build Options）

这组选项服务于 `--build` 模式，是 [[04-项目引用|项目引用]] 的核心操作面板。

| 标志 | 类型 | 作用 |
| :--- | :--- | :--- |
| `--build`（`-b`） | boolean | 构建一个或多个项目及其依赖（若已过时） |
| `--clean` | boolean | 删除所有项目的输出 |
| `--dry` | boolean | 显示将要构建/删除的内容，但不真正执行 |
| `--force` | boolean | 强制构建所有项目，包括看起来最新的 |
| `--verbose` | boolean | 启用详细日志 |
| `--stopBuildOnErrors` | boolean | 上游项目出错时跳过下游项目构建 |

> [!important] `--build` ≠ 普通编译
> `tsc --build` 更像一个"构建协调器"而非单纯编译器：它会查找引用项目、检测是否最新、按依赖顺序构建过时的项目。它强制启用了 `noEmitOnError` 的效果（见 [[04-项目引用|项目引用的"警告"章节]]）。`--dry` 和 `--clean` 则是构建前的"预演"和"清理"工具。

---

## 四、监视选项（Watch Options）

监视选项控制 `--watch` 模式下如何感知文件变化，细节见 [[06-配置监视|配置监视]]。

| 标志 | 类型 | 作用 |
| :--- | :--- | :--- |
| `--watch`（`-w`） | boolean | 监视输入文件 |
| `--watchFile` | 枚举 | 指定文件监视方式（fixedPollingInterval、useFsEvents 等） |
| `--watchDirectory` | 枚举 | 指定缺乏递归监视时的目录监视方式 |
| `--fallbackPolling` | 枚举 | 原生监视器耗尽时的回退策略 |
| `--excludeFiles` | list | 从监视中移除指定文件 |
| `--excludeDirectories` | list | 从监视中移除指定目录 |
| `--synchronousWatchDirectory` | boolean | 在不支持原生递归监视的平台上同步调用回调 |

> [!tip] 为什么有这么多监视选项？
> 因为不同操作系统对文件监视的支持差异巨大：文件系统事件（`fs.watch`）高效但不可靠，轮询（`fs.watchFile`）可靠但耗 CPU。这组选项让你按平台和需求取舍。完整背景见 [[06-配置监视|配置监视]]。

---

## 五、编译器标志（Compiler Flags）

这是数量最多的一类，直接对应 `tsconfig.json` 里的 `compilerOptions`。官网列出上百项，这里按功能分组梳理最常用的。

### 5.1 输出相关

| 标志 | 默认值 | 作用 |
| :--- | :--- | :--- |
| `--outDir` | — | 指定所有输出文件的目录 |
| `--outFile` | — | 把所有输出打包进一个 JS 文件 |
| `--declaration` | composite 时为 true | 生成 `.d.ts` 声明文件 |
| `--declarationDir` | — | 声明文件的输出目录 |
| `--declarationMap` | false | 为 `.d.ts` 生成 source map |
| `--sourceMap` | false | 为 JS 生成 source map |
| `--noEmit` | false | 不输出文件（只做类型检查） |
| `--noEmitOnError` | false | 有类型错误时不输出 |
| `--removeComments` | false | 不输出注释 |

> [!note] 默认值里的"条件默认"
> 注意像 `--declaration` "composite 时为 true"、`--incremental` "composite 时为 true"这样的描述——很多标志的默认值**依赖其他标志**。这正是为什么 `tsc --showConfig` 有用：它能帮你看到条件展开后的真实值。

### 5.2 严格检查（strict 家族）

| 标志 | 默认值 | 作用 |
| :--- | :--- | :--- |
| `--strict` | `true` | 启用所有严格类型检查选项 |
| `--noImplicitAny` | strict 时为 true | 隐式 any 时报错 |
| `--strictNullChecks` | strict 时为 true | 类型检查时考虑 null 和 undefined |
| `--strictFunctionTypes` | strict 时为 true | 函数参数/返回值协变逆变检查 |
| `--strictPropertyInitialization` | strict 时为 true | 检查类属性是否在构造函数中初始化 |
| `--noImplicitThis` | strict 时为 true | this 为 any 时报错 |
| `--alwaysStrict` | strict 时为 true | 始终输出 `use strict` |
| `--useUnknownInCatchVariables` | strict 时为 true | catch 变量默认为 unknown 而非 any |

> [!important] strict 是一个"开关组"
> `--strict` 不是单一检查，而是**一键打开上面一整组**严格检查。实践中强烈建议开启。若某子项实在无法适配，可以单独设 `false` 覆盖，但要有明确理由。注意官网当前把 `--strict` 的默认值列为 `true`——新项目默认就走在严格模式上。

### 5.3 模块与目标

| 标志 | 作用 |
| :--- | :--- |
| `--target` | 设定输出 JS 的语言版本（es5、es2020、esnext 等） |
| `--module` | 设定生成的模块代码类型（commonjs、esnext、nodenext 等） |
| `--moduleResolution` | 设定模块解析策略（node10、node16、bundler 等） |
| `--baseUrl` | 解析裸模块名的基目录 |
| `--paths` | 把 import 重新映射到额外的查找位置 |
| `--lib` | 指定描述目标运行时的库声明文件集合 |
| `--esModuleInterop` | 改善对 CommonJS 模块的导入兼容 |
| `--resolveJsonModule` | 允许导入 `.json` 文件 |

> [!tip] target 与 module 要配套
> `target` 决定语法降级到哪个 JS 版本，`module` 决定模块系统长什么样，二者需和你的运行环境匹配。比如 Node.js 项目常配 `module: nodenext`，打包器项目常配 `moduleResolution: bundler`。选错组合会导致"能编译但运行时报错"。

### 5.4 诊断与调试

| 标志 | 作用 |
| :--- | :--- |
| `--listFiles` | 打印编译期间读取的所有文件 |
| `--listEmittedFiles` | 打印编译后产出的文件名 |
| `--explainFiles` | 打印每个文件被包含进来的原因 |
| `--diagnostics` | 输出编译器性能信息 |
| `--extendedDiagnostics` | 输出更详细的性能信息 |
| `--traceResolution` | 记录模块解析过程中用到的路径 |
| `--generateTrace` | 生成事件跟踪和类型列表 |

> [!tip] 排查"为什么这个文件被编译了"
> 用 `--explainFiles`；排查"为什么找不到这个模块"用 `--traceResolution`。这两个是调试配置问题的瑞士军刀。

---

## 📌 核心要点速查

| 类别 | 常用标志 | 一句话 |
| :--- | :--- | :--- |
| CLI 命令 | `--init`、`-p`、`--showConfig` | 初始化、选配置、看最终配置 |
| 构建 | `-b`、`--clean`、`--dry`、`--force` | 项目引用的增量构建协调 |
| 监视 | `-w`、`--watchFile`、`--excludeFiles` | 控制文件变化感知 |
| 输出 | `--outDir`、`--declaration`、`--noEmit` | 产物的位置与形态 |
| 严格检查 | `--strict` 及子项 | 一键开启类型安全 |
| 模块目标 | `--target`、`--module`、`--moduleResolution` | 匹配运行环境 |
| 诊断 | `--explainFiles`、`--traceResolution` | 排查配置疑难 |

---

## ⚠️ 常见误区

> [!warning] 误区 1：命令行标志和 tsconfig 选项会"合并"，命令行只覆盖写过的项
> 基本正确，但要小心：一旦在命令行**指定了输入文件**，整个 tsconfig.json 都会被忽略（见 [[01-tsconfig详解|输入覆盖规则]]）。标志覆盖与"文件来源"是两回事。

> [!warning] 误区 2：`--strict` 和单独开子项是重复劳动
> 不是。`--strict` 是开关组，单独设置某个子项为 `false` 可以在全局严格的前提下做**局部豁免**。顺序上，显式子项优先于 `--strict`。

> [!warning] 误区 3：`--build` 就是 `tsc` 加了个参数
> 错。`--build` 是完全不同的入口，行为像构建协调器：理解依赖图、只构建过时项目、强制 `noEmitOnError`。详见 [[04-项目引用|项目引用]]。

> [!warning] 误区 4：`--declaration` 写了 `=false` 才关闭
> 对布尔标志，直接写 `--declaration` 即开启；要关闭需写 `--declaration false`。这和 "写了 `--xxx` 就要给值" 的直觉相反，注意区分布尔标志和带值标志。

---

## ✏️ 巩固例题（5 道）

> [!note] 说明
> 前 2 题基础、中间 2 题进阶、最后 1 题综合。建议先独立思考，再展开答案。

### 第 1 题 · 标志形态

官网示例中 `--declaration --emitDeclarationOnly` 和 `--target esnext --outfile index.js` 有什么区别？请从"标志形态"角度解释。

> [!quote]- 答案与解析
> **答案：** 前者是**布尔标志**（出现即为 true，无需给值），后者是**带值标志**（标志后必须跟一个参数）。
>
> 解析：`--declaration`、`--emitDeclarationOnly` 只需要开关，写名字就生效；`--target` 需要指定目标版本（`esnext`），`--outfile` 需要指定输出文件名（`index.js`）。官网表格里的 `Type` 列（boolean / string / list / 枚举）就是描述这种区分。

### 第 2 题 · showConfig

你的项目 tsconfig.json 用了 `extends` 继承基础配置，你想确认最终生效的完整配置是什么。用哪条命令？为什么不用 `tsc` 直接看？

> [!quote]- 答案与解析
> **答案：** 用 `tsc --showConfig`。
>
> 解析：`--showConfig` 会打印**继承、展开后的最终配置**而不执行构建。直接 `tsc` 只执行编译，不会把合并后的配置打印出来。当配置有多层 `extends` 时，这是确认"到底哪些值生效了"的最直接手段。

### 第 3 题 · strict 开关组

某项目写了 `"strict": true`，但想对 `strictNullChecks` 做局部豁免（关闭它）。应该怎么做？这说明了 `--strict` 的什么性质？

> [!quote]- 答案与解析
> **答案：** 在 `compilerOptions` 里同时写 `"strict": true` 和 `"strictNullChecks": false`。显式的子项设置优先于 `--strict`。
>
> 解析：这说明 `--strict` 是一个**开关组**——它把一组子项默认打开，但每个子项都可以被单独覆盖。这样既享受全局严格，又能对个别无法适配的检查做有理由的豁免。

### 第 4 题 · 诊断命令

（1）你想知道某个文件为什么被纳入编译；（2）你想知道某个模块为什么解析失败。分别用哪条标志？

> [!quote]- 答案与解析
> **答案：**
> 1. 用 `--explainFiles`：打印每个被读取的文件以及它被包含进来的原因。
> 2. 用 `--traceResolution`：记录模块解析过程中尝试过的所有路径。
>
> 解析：两者都是诊断利器，但方向不同——`--explainFiles` 面向"文件集合"，`--traceResolution` 面向"模块查找路径"。

### 第 5 题 · 融会贯通

你要为一个包含多个子项目的仓库建立一套命令行工作流：平时开发要实时编译，发布前要按依赖顺序全量构建并清理旧产物，还要能在 CI 里排查配置问题。请综合本篇给出命令方案。

> [!quote]- 答案与解析
> **参考思路：**
>
> 1. **开发实时编译**：运行 `tsc --watch`（`-w`），必要时用 `--watchFile`、`--excludeDirectories` 调整监视行为（见 [[06-配置监视|配置监视]]）。
> 2. **按依赖全量构建**：用 `tsc --build`（`-b`），它会自动查找引用项目、检测过时状态、按正确顺序构建（见 [[04-项目引用|项目引用]]）。发布前先用 `tsc -b --clean` 清理旧产物，再 `tsc -b --force` 强制全量重建，确保没有陈旧文件残留。
> 3. **预演**：不确定会构建什么时，先 `tsc -b --dry` 看一遍。
> 4. **CI 排查配置**：用 `tsc --showConfig` 打印最终配置、用 `--explainFiles` 确认文件集合、用 `--version` 记录编译器版本，保证构建可复现。
> 5. **配置来源统一**：所有编译选项集中在 tsconfig.json，命令行只负责选模式（`-b`/`-w`/`-p`），避免在命令行堆砌大量标志（见 [[01-tsconfig详解|tsconfig 详解]]）。
>
> 解析：本题把 CLI 命令、构建选项、监视选项、诊断标志串成完整工程流程，核心思想是——**配置文件管"编译什么、怎么编译"，命令行管"以哪种模式运行"**。

---

> [!success] 完成本篇！
> 下一篇推荐阅读 [[04-项目引用|04 · 项目引用]]，深入理解 `--build` 模式背后的增量构建与依赖协调；或看 [[05-与构建工具集成|05 · 与构建工具集成]]，了解这些选项如何嵌入 Webpack、Gulp 等构建流程。
