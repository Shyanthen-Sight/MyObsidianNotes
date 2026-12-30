---
title: "01 · tsconfig 详解"
aliases:
  - tsconfig.json
  - TypeScript 项目配置
tags:
  - TypeScript
  - 项目配置
  - tsconfig
  - 编译选项
source: https://ts.nodejs.cn/docs/handbook/tsconfig-json.html
category: 项目配置
order: 01
---

# 01 · tsconfig 详解

> [!abstract] 一句话概括
> `tsconfig.json` 是 TypeScript 项目的"身份证"和"施工图纸"：它的存在宣告了"这里是一个 TS 项目根目录"，并告诉编译器**该编译哪些文件、按什么规则编译、输出到哪里**。没有它，你就得在命令行上一项项手敲选项；有了它，一条 `tsc` 就能复现整个项目的构建。

> [!info] 本篇定位
> 本篇是「项目配置」分类的**总入口**——它解释了整个分类的核心文件 `tsconfig.json` 是如何组织的。后续几篇都是围绕它的延伸：[[03-tscCLI选项|CLI 选项]]讲命令行如何覆盖配置，[[02-MSBuild编译器选项|MSBuild]]讲在 .NET 项目里如何配置，[[04-项目引用|项目引用]]讲如何用 `references` 把大项目拆小，[[06-配置监视|配置监视]]讲 `watchOptions`。读懂本篇，其余几篇就是顺水推舟。

---

## 🗺️ 本篇知识地图

```mermaid
flowchart TD
    A["tsconfig.json<br/>项目根目录标志"] --> B["compilerOptions<br/>怎么编译"]
    A --> C["文件选择<br/>编译哪些"]
    A --> D["extends<br/>继承基础配置"]
    A --> E["references<br/>拆分项目"]

    C --> C1["files<br/>逐个列出"]
    C --> C2["include<br/>glob 通配包含"]
    C --> C3["exclude<br/>glob 通配排除"]

    B --> B1["可省略<br/>用默认值"]
    D --> D1["@tsconfig/node12<br/>运行时预设"]

    A --> F["jsconfig.json<br/>JS 项目的孪生兄弟"]
    A --> G["两种编译方式"]
    G --> G1["直接 tsc<br/>向上查找"]
    G --> G2["tsc -p<br/>指定路径"]
```

---

## 一、tsconfig.json 是什么

### 1.1 一个文件，两个信号

官网开篇说得很关键：**目录中存在 `tsconfig.json`，表示这个目录是 TypeScript 项目的根目录**。

这句话有两层含义：

1. **边界信号**：它像项目的"界碑"，告诉编译器"从这里往下都是我的地盘"。
2. **配置信号**：它指定编译项目所需的**根文件**（root files）和**编译器选项**（compiler options）。

> [!tip] 类比
> 把 `tsc` 想象成一个建筑队。没有图纸（`tsconfig.json`）时，工头得站在工地上喊"这块砖、那块砖、用这个水泥"——也就是在命令行里逐个指定文件和选项。而 `tsconfig.json` 就是一卷图纸：贴在哪个门口，哪个门就是工地入口；图纸上写明了用哪些料（文件）、怎么施工（选项）。

### 1.2 jsconfig.json：给 JavaScript 用的孪生兄弟

官网提到，JavaScript 项目可以改用 `jsconfig.json`，作用几乎相同，只是**默认启用了一些与 JavaScript 相关的编译标志**（比如 `allowJs`、`checkJs` 的语义更适合 JS 项目）。

> [!note] 为什么需要单独的 jsconfig？
> TS 项目默认只认 `.ts`/`.tsx`；JS 项目要处理 `.js`/`.jsx`。如果共用一份配置，两边都得反复开关 `allowJs`。官方干脆给你一个"预调好 JS 模式"的版本，省去心智负担。

---

## 二、项目如何被编译

官网列出两种方式来触发编译，理解它们的差别能避开大量"为什么我的配置没生效"的坑。

### 2.1 方式一：直接调用 tsc

```bash
# 不带输入文件地调用 tsc
# 编译器从当前目录开始，向上查找父目录链中的 tsconfig.json
tsc
```

这是最常用的方式。编译器会**从当前工作目录开始，逐级向上查找** `tsconfig.json`，直到找到第一个为止。

> [!tip] 向上查找意味着什么？
> 你在 `src/components/` 子目录里敲 `tsc`，它也能找到项目根目录的配置。这让你在任何子目录工作都不用先 `cd` 回根目录。

### 2.2 方式二：用 --project 指定

```bash
# 用 --project（或简写 -p）指定包含 tsconfig.json 的目录
tsc --project ./some-dir
# 或直接指定一个有效的 .json 配置文件路径
tsc -p tsconfig.production.json
```

当你需要**多套配置**（开发/生产、不同 target）时，`-p` 就派上用场了。详见 [[03-tscCLI选项|tsc CLI 选项]]。

### 2.3 最重要的例外：命令行输入会忽略配置

官网用一句话强调了这条铁律：

> 当在命令行上指定输入文件时，`tsconfig.json` 文件会被忽略。

也就是说：

```bash
tsc            # ✅ 读取 tsconfig.json
tsc app.ts     # ❌ 完全不读 tsconfig.json，用编译器默认值编译 app.ts
```

> [!warning] 高频踩坑
> 很多人写了 `tsc src/index.ts`，然后纳闷"我在 tsconfig 里开的 `strict` 怎么没生效？"——原因就是一旦给了输入文件，`tsconfig.json` 就被整个跳过了。想两者兼得，要么把所有文件交给配置管理，要么在命令行把所有选项重新敲一遍。

```mermaid
flowchart LR
    A["运行 tsc"] --> B{"命令行有输入文件?"}
    B -->|没有| C["查找 tsconfig.json<br/>读取所有配置"]
    B -->|有| D["忽略 tsconfig.json<br/>使用编译器默认值"]
    C --> E["按配置编译"]
    D --> F["只编译命令行列出的文件"]
```

---

## 三、两种文件清单写法

官网给了两个示例，分别对应"精确列出"和"模式匹配"两种思路。

### 3.1 用 files 精确列出

官网示例：

```json
{
  "compilerOptions": {
    "module": "commonjs",
    "noImplicitAny": true,
    "removeComments": true,
    "preserveConstEnums": true,
    "sourceMap": true
  },
  "files": [
    "core.ts", "sys.ts", "types.ts", "scanner.ts", "parser.ts",
    "utilities.ts", "binder.ts", "checker.ts", "emitter.ts",
    "program.ts", "commandLineParser.ts", "tsc.ts",
    "diagnosticInformationMap.generated.ts"
  ]
}
```

`files` 数组**逐个列出**要编译的文件。优点是精确、可预测；缺点是项目一大就难以维护——每加一个文件都得改配置。

> [!tip] 解读
> 这个例子其实是 TypeScript 编译器自己的源码清单。对于"文件集合固定、需要完全掌控"的场景（比如编译器自身），`files` 很合适。日常业务项目几乎都用下面的 `include`。

### 3.2 用 include / exclude 模式匹配

官网示例：

```json
{
  "compilerOptions": {
    "module": "system",
    "noImplicitAny": true,
    "removeComments": true,
    "preserveConstEnums": true,
    "outFile": "../../built/local/tsc.js",
    "sourceMap": true
  },
  "include": ["src/**/*"],
  "exclude": ["**/*.spec.ts"]
}
```

- `include`：用 **glob 通配符**描述"哪些文件要包含进来"。`src/**/*` 表示 `src` 下任意层级的所有文件。
- `exclude`：从包含结果里**剔除**不需要的文件。这里把所有 `*.spec.ts` 测试文件排除掉，避免把它们编译进产物。

> [!important] 三者关系
> `files`、`include`、`exclude` 共同决定"编译哪些文件"：
> - `files` 是白名单的精确项；
> - `include` 是白名单的模式项；
> - `exclude` 是黑名单，能从 `include` 的结果里剔除文件（但**不能**剔除 `files` 里明确列出的文件）。
>
> 三者都不写时，默认等价于 `include: ["**/*"]` 且排除 `node_modules`、`bower_components`、`jspm_packages` 和 `outDir` 目录。

> [!note] glob 通配符速记
> - `*` 匹配零个或多个字符（不含目录分隔符）
> - `?` 匹配任意一个字符
> - `**/` 匹配任意层级的目录
> 因此 `src/**/*` = `src` 下任意深度的所有文件。

---

## 四、extends：站在巨人的肩膀上

### 4.1 TSConfig 基础配置

官网专门介绍了 [tsconfig/bases](https://github.com/tsconfig/bases)：这是一个社区维护的仓库，提供针对各种运行时环境（Node.js、Deno 等）优化过的基础配置。你的项目可以 `extends` 它们，从而**不必重复处理运行时兼容细节**。

### 4.2 官网示例：@tsconfig/node12

如果你写的是 Node.js 12+ 项目，可以用 npm 模块 `@tsconfig/node12`：

```json
{
  "extends": "@tsconfig/node12/tsconfig.json",

  "compilerOptions": {
    "preserveConstEnums": true
  },

  "include": ["src/**/*"],
  "exclude": ["**/*.spec.ts"]
}
```

> [!tip] 解读
> 注意这份配置多么清爽：运行时相关的所有选项（target、module、moduleResolution、lib 等）都由 `extends` 的基础配置提供，你的文件里**只写项目独有的选择**（这里只有 `preserveConstEnums`）和文件清单。
>
> 这正是 `extends` 的价值：**分离关注点**。通用约定交给基础配置，项目差异留给自己。多个项目共享同一份基础配置时，改一处即可全局生效。

> [!important] 覆盖规则
> 自己的 `compilerOptions` 会**覆盖**基础配置里的同名项，未指定的项则继承。`include`/`exclude`/`files` 会被**当前文件的设置覆盖**（不是合并）。`extends` 的路径可以是相对路径，也可以是 npm 包名。

---

## 五、compilerOptions 与参考手册

### 5.1 可以省略的 compilerOptions

官网明确：`compilerOptions` 属性可以省略，此时编译器使用**默认值**。

> [!note] 那为什么大家还会写它？
> 因为默认值是"通用折中"，不一定适合你的项目。比如默认的 `target` 通常是 `ES5`/`ES3` 时代的老目标（视版本而定），现代项目往往需要显式设置 `target: "ES2020"`、`module`、`strict: true` 等。配置文件的意义就是把团队的**共识固化下来**。

### 5.2 去哪里查所有选项

官网指向两个权威去处：

| 资源 | 用途 |
| :--- | :--- |
| TSConfig 参考手册 | 数百个配置项的逐项详细说明（每个选项的含义、默认值、类型） |
| JSON Schema Store 上的 tsconfig 架构 | 让编辑器提供**自动补全和校验**，写配置时即时提示合法选项 |

> [!tip] 编辑器智能提示从哪来？
> 当你在 VS Code 里写 `tsconfig.json` 时能获得补全和悬停说明，靠的就是官方发布的 JSON Schema。所以**不要手写引号拼错选项名**——让编辑器帮你补全，拼错时会有红色波浪线。

> [!info] 相关配置入口
> 完整的编译器选项清单在 [[03-tscCLI选项|tsc CLI 选项]]（CLI 与 tsconfig 选项一一对应）；在 MSBuild 里如何设置见 [[02-MSBuild编译器选项|MSBuild 编译器选项]]。

---

## 六、把项目拆开：references 预览

官网在文末点出了 tsconfig 的一个顶层属性 `references`，并把它交给专门章节详述。这里先建立直觉：

```json
{
  "compilerOptions": { /* ... */ },
  "references": [
    { "path": "../src" }
  ]
}
```

`references` 让你把一个大项目拆成多个小项目，每个有自己的 `tsconfig.json`。好处是：编译更快、组件边界更清晰、编辑器内存占用更低。这是"项目引用"主题的核心，完整内容见 [[04-项目引用|项目引用]]。

---

## 📌 核心要点速查

| 要点 | 一句话 | 例子 |
| :--- | :--- | :--- |
| 项目根目录标志 | 有 tsconfig.json 的目录即项目根 | 放在项目根 |
| 直接编译 | 无输入调用 tsc，向上查找配置 | `tsc` |
| 指定项目 | -p 指定目录或 json 文件 | `tsc -p tsconfig.prod.json` |
| 输入覆盖规则 | 命令行给了输入文件就忽略配置 | `tsc app.ts` 忽略配置 |
| files | 精确列出要编译的文件 | `"files": ["core.ts"]` |
| include | glob 模式包含文件 | `"include": ["src/**/*"]` |
| exclude | 从 include 结果中剔除 | `"exclude": ["**/*.spec.ts"]` |
| extends | 继承基础配置 | `"extends": "@tsconfig/node12/tsconfig.json"` |
| compilerOptions | 可省略，用默认值 | `"strict": true` |
| jsconfig.json | JS 项目版，默认开启 JS 相关标志 | 用于 `.js` 项目 |
| references | 把项目拆成多个可引用子项目 | `"references": [{"path":"../src"}]` |

---

## ⚠️ 常见误区

> [!warning] 误区 1：`tsc app.ts` 会读取我的 tsconfig.json
> 错。只要在命令行指定了输入文件，`tsconfig.json` 就被完全忽略，编译器改用默认值。想用配置就不要在命令行列文件。

> [!warning] 误区 2：exclude 能排除 files 里明确列出的文件
> 错。`exclude` 只影响 `include` 的匹配结果；对 `files` 里逐项列出的文件无能为力。要排除某文件，得从 `files` 数组里删掉它。

> [!warning] 误区 3：extends 会合并 include/exclude 数组
> 错。`compilerOptions` 是逐项覆盖/继承，但 `files`、`include`、`exclude` 会被当前配置文件**整体覆盖**，不与基础配置合并。

> [!warning] 误区 4：compilerOptions 必须写，否则编译报错
> 错。它可以完全省略，编译器会使用默认选项。只是默认值未必符合你的项目需求，所以实践中通常显式声明。

> [!warning] 误区 5：jsconfig.json 就是 tsconfig.json 改个名
> 不完全是。它默认启用了若干与 JavaScript 相关的编译标志，语义更贴合 JS 项目（比如默认允许 `.js` 文件参与、打开 `checkJs` 的行为不同）。

---

## ✏️ 巩固例题（5 道）

> [!note] 说明
> 前 2 题基础、中间 2 题进阶、最后 1 题综合。建议先独立思考，再展开答案。

### 第 1 题 · 根目录标志

在一个目录下放一个空的 `tsconfig.json`（内容是 `{}`），在这个目录运行 `tsc` 会发生什么？这个文件表达了什么含义？

> [!quote]- 答案与解析
> **答案：** 空配置是合法的。`tsc` 会把它当作项目根目录的标志，使用编译器的默认选项编译该目录（及子目录）下所有符合默认 include 的 `.ts` 文件。
>
> 解析：官网强调"目录中存在 tsconfig.json 表示该目录是项目根目录"。这个信号与文件内容是否为空无关。`compilerOptions` 可省略并用默认值，所以 `{}` 完全可用——它只是把"这里是项目根"这件事声明了出来。

### 第 2 题 · 输入覆盖规则

某项目的 tsconfig.json 里设置了 `"strict": true`。开发者执行 `tsc src/index.ts`，发现隐式 any 没有报错。为什么？

> [!quote]- 答案与解析
> **答案：** 因为命令行指定了输入文件 `src/index.ts`，`tsconfig.json` 被整个忽略，编译器用默认值（此时 `strict` 默认不是 true）编译，所以不报隐式 any 错误。
>
> 解析：官网明确"当在命令行上指定输入文件时，会忽略 tsconfig.json 文件"。正确做法是直接运行 `tsc` 让配置生效；或在命令行补上 `--strict`。

### 第 3 题 · files 与 exclude

配置中同时写了 `"files": ["a.ts"]`、`"include": ["src/**/*"]`、`"exclude": ["a.ts"]`。请问 `a.ts` 会被编译吗？为什么？

> [!quote]- 答案与解析
> **答案：会。** `a.ts` 在 `files` 中被精确列出，`exclude` 对它无效。
>
> 解析：`exclude` 只能从 `include` 的匹配结果里剔除文件，无法剔除 `files` 里明确指定的文件。若真想排除 `a.ts`，必须从 `files` 数组中删除它。这体现了"files 优先级最高、最精确"的设计。

### 第 4 题 · extends 覆盖

基础配置里是 `"target": "es2018"`，项目配置 `extends` 了它并写 `"compilerOptions": {"module": "commonjs"}`（没有写 target）。最终 target 是多少？若项目配置里又写 `"include": ["app/**/*"]`，基础配置的 include 会保留吗？

> [!quote]- 答案与解析
> **答案：** 最终 `target` 是 `es2018`（继承而来）；基础配置的 `include` **不会**保留，会被项目的 `include` 整体覆盖。
>
> 解析：`compilerOptions` 是逐项继承/覆盖——只在项目里指定的 `module` 生效，未指定的 `target` 从基础配置继承。但 `files`/`include`/`exclude` 不合并，当前文件的设置直接替换基础配置。这正是"通用选项继承、文件清单自定义"的分离设计。

### 第 5 题 · 融会贯通

你要为一个中大型团队项目设计配置体系：既要统一团队的编译规则，又要让不同环境（Node 12 / Node 18）用不同 target，还要排除测试文件、支持增量与项目拆分。请综合本篇内容给出方案思路。

> [!quote]- 答案与解析
> **参考思路：**
>
> 1. **统一规则**：选用社区基础配置 `extends`（如 `@tsconfig/node18/tsconfig.json`），把 target/module/moduleResolution/lib 等运行时约定交给它，避免每个项目重复配置——这正是官网"专注于项目独特选择"的理念。
> 2. **环境差异**：不同环境各建一份"中间层"配置（如 `tsconfig.base.node12.json` / `tsconfig.base.node18.json`），项目再 `extends` 对应版本；或用 `-p` 指定不同配置文件（见 [[03-tscCLI选项|CLI 选项]]）。
> 3. **文件清单**：用 `include: ["src/**/*"]` 收录源码，用 `exclude: ["**/*.spec.ts"]` 排除测试（注意 exclude 对 include 生效）。
> 4. **项目拆分**：用顶层 `references` 指向各子项目，配合 `composite` 启用增量构建，把大项目拆成可独立编译的单元（详见 [[04-项目引用|项目引用]]）。
> 5. **编辑器体验**：告知团队依赖 JSON Schema，写配置时用编辑器补全避免拼错选项名。
>
> 解析：本题把本篇的 `extends`、`include`/`exclude`、`references`、`-p`、Schema 等知识点串成一条完整的工程实践链路，核心思想是"**通用约定集中继承、项目差异局部声明、大项目拆分引用**"。

---

> [!success] 完成本篇！
> 下一篇推荐阅读 [[02-MSBuild编译器选项|02 · MSBuild 编译器选项]]，了解在 .NET / Visual Studio 项目里如何用 `<PropertyGroup>` 配置 TypeScript；或直接看 [[03-tscCLI选项|03 · tsc CLI 选项]]，掌握命令行与配置文件的对应关系。
