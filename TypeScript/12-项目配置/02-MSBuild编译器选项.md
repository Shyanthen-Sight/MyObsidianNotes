---
title: "02 · MSBuild 编译器选项"
aliases:
  - MSBuild
  - MSBuild Compiler Options
tags:
  - TypeScript
  - 项目配置
  - MSBuild
  - .NET
source: https://ts.nodejs.cn/docs/handbook/compiler-options-in-msbuild.html
category: 项目配置
order: 02
---

# 02 · MSBuild 编译器选项

> [!abstract] 一句话概括
> 在 Visual Studio / ASP.NET Core 这类基于 MSBuild 的项目里，TypeScript 的编译选项可以写进 `.csproj` 的 XML 中——每个选项对应一个 `<TypeScriptXxx>` 元素，MSBuild 会把它们翻译成 `tsc` 的命令行标志。但官方更推荐你用 [[01-tsconfig详解|tsconfig.json]] 作为唯一事实来源。

> [!info] 本篇定位
> 本篇面向 **.NET / Visual Studio 生态**的开发者：当你的项目是 `.csproj`（而非纯 Node 前端项目）时，如何在不离开 MSBuild 构建系统的前提下配置 TypeScript。它和 [[01-tsconfig详解|tsconfig.json]] 是"二选一"的两种配置来源，也和 [[05-与构建工具集成|构建工具集成]] 里的 MSBuild 章节呼应。

---

## 🗺️ 本篇知识地图

```mermaid
flowchart TD
    A["MSBuild 项目<br/>如 ASP.NET Core"] --> B{"配置来源?"}
    B -->|推荐| C["tsconfig.json<br/>唯一事实来源"]
    B -->|可选| D["项目设置<br/>.csproj 的 PropertyGroup"]

    D --> E["TypeScriptXxx 元素<br/>映射到 tsc 标志"]
    D --> F["TypeScriptAdditionalFlags<br/>兜底任意标志"]

    D --> G["按条件分组"]
    G --> G1["Debug / Release<br/>不同配置"]
    G --> G2["ToolsVersion<br/>锁定编译器版本"]

    D --> H["特殊开关"]
    H --> H1["CompileBlocked<br/>只编辑不构建"]
    H --> H2["EnableIncrementalMSBuild<br/>增量控制"]
```

---

## 一、两种配置来源

官网开篇指出：当你有一个基于 MSBuild 的项目并使用 TypeScript（例如 **ASP.NET Core 项目**）时，有两种配置方式——通过 `tsconfig.json`，或通过项目设置。

### 1.1 推荐：用 tsconfig.json

官网明确建议：**在可能的情况下，优先在项目中使用 `tsconfig.json`**。

在现代版 Visual Studio 中，添加方式很简单：给项目添加一个新项，名为"TypeScript JSON 配置文件"即可。这个新文件会成为 TypeScript 特定构建信息（文件和配置）的**真实来源**（single source of truth）。

> [!tip] 为什么官方更推荐 tsconfig.json？
> 因为 `tsconfig.json` 是**跨工具通用**的：命令行 `tsc`、VS Code、Webpack、CI 都能直接读懂它。而写在 `.csproj` 里的 `<TypeScriptXxx>` 只有 MSBuild 认识。团队一旦脱离 Visual Studio（比如用 GitHub Actions 构建），项目设置就失效了。所以除非你被 MSBuild 工作流强绑定，否则选 tsconfig。

### 1.2 可选：用项目设置（.csproj XML）

当你确实需要在项目文件里定义配置时，可以编辑 `.csproj` 的 XML，用 `<PropertyGroup>` 描述构建方式：

```xml
<PropertyGroup>
  <TypeScriptNoEmitOnError>true</TypeScriptNoEmitOnError>
  <TypeScriptNoImplicitReturns>true</TypeScriptNoImplicitReturns>
</PropertyGroup>
```

> [!tip] 解读
> 这里用了两个属性：
> - `TypeScriptNoEmitOnError`：对应 `--noEmitOnError`，有类型错误时不产出文件；
> - `TypeScriptNoImplicitReturns`：对应 `--noImplicitReturns`，函数并非所有路径都返回值时报错。
>
> 元素名遵循统一规律——**`tsc` 标志去掉 `--`、首字母大写、加 `TypeScript` 前缀**。比如 `--strict` → `<TypeScriptStrict>`。掌握这个规律，多数映射不用查表就能猜出来。

---

## 二、CLI 映射表

官网提供了一整套"MSBuild 配置名 → tsc 标志"的映射，帮助开发者写出更易理解的项目文件。下表摘录常用映射（完整列表见官网 TSConfig 参考）：

| MSBuild 配置名 | tsc 标志 | 作用 |
| :--- | :--- | :--- |
| `<TypeScriptAllowJS>` | `--allowJs` | 允许 `.js` 文件参与程序 |
| `<TypeScriptRemoveComments>` | `--removeComments` | 不输出注释 |
| `<TypeScriptNoImplicitAny>` | `--noImplicitAny` | 隐式 any 时报错 |
| `<TypeScriptGeneratesDeclarations>` | `--declaration` | 生成 `.d.ts` 文件 |
| `<TypeScriptModuleKind>` | `--module` | 生成的模块代码类型 |
| `<TypeScriptJSXEmit>` | `--jsx` | JSX 代码的生成方式 |
| `<TypeScriptOutDir>` | `--outDir` | 输出目录 |
| `<TypeScriptSourceMap>` | `--sourcemap` | 生成 source map |
| `<TypeScriptTarget>` | `--target` | 目标 JS 语言版本 |
| `<TypeScriptNoResolve>` | `--noResolve` | 禁止 import 扩展文件集合 |
| `<TypeScriptRootDir>` | `--rootDir` | 源文件根目录 |
| `<TypeScriptStrict>` | `--strict` | 启用所有严格检查 |
| `<TypeScriptStrictNullChecks>` | `--strictNullChecks` | 严格判空检查 |
| `<TypeScriptSkipLibCheck>` | `--skipLibCheck` | 跳过 `.d.ts` 类型检查 |
| `<TypeScriptCheckJs>` | `--checkJs` | 对 JS 文件做类型检查 |
| `<TypeScriptImportHelpers>` | `--importHelpers` | 从 tslib 引入辅助函数 |
| `<TypeScriptESModuleInterop>` | `--esModuleInterop` | 改善 CommonJS 模块导入互操作 |
| `<TypeScriptModuleResolution>` | `--moduleResolution` | 模块解析策略 |
| `<TypeScriptBaseUrl>` | `--baseUrl` | 解析裸模块名的基目录 |
| `<TypeScriptNoEmitOnError>` | `--noEmitOnError` | 有错误时不产出文件 |

> [!important] 映射规则的本质
> MSBuild 系统最终是**把参数直接传给 TypeScript CLI**。这些 `<TypeScriptXxx>` 元素只是 MSBuild 提供的"翻译层"，让 XML 里的配置更可读。理解了这点，你就明白为什么映射是**一对一**的，以及为什么会有下面的"附加标志"兜底机制。

---

## 三、附加标志：TypeScriptAdditionalFlags

### 3.1 兜底任意 CLI 标志

由于 MSBuild 会把参数直接传给 TypeScript CLI，遇到上表**没有列出**的选项时，可以用 `TypeScriptAdditionalFlags` 直接提供：

```xml
<TypeScriptAdditionalFlags>
  $(TypeScriptAdditionalFlags) --noPropertyAccessFromIndexSignature
</TypeScriptAdditionalFlags>
```

> [!tip] 解读
> 注意写法里的 `$(TypeScriptAdditionalFlags)`：这是 MSBuild 的**属性引用语法**，表示"在原有值后面追加"。这样可以避免覆盖之前已经设置过的标志——多人协作或配置分层时尤其重要。这里追加的是 `--noPropertyAccessFromIndexSignature`（强制对索引签名用 `[]` 访问）。

---

## 四、按条件配置：Debug 与 Release

### 4.1 用 PropertyGroup 条件区分

一个常见任务是在**生产环境去掉注释和 source map**。官网示例用 `Condition` 定义了两组不同的属性：

```xml
<PropertyGroup Condition="'$(Configuration)' == 'Debug'">
  <TypeScriptRemoveComments>false</TypeScriptRemoveComments>
  <TypeScriptSourceMap>true</TypeScriptSourceMap>
</PropertyGroup>

<PropertyGroup Condition="'$(Configuration)' == 'Release'">
  <TypeScriptRemoveComments>true</TypeScriptRemoveComments>
  <TypeScriptSourceMap>false</TypeScriptSourceMap>
</PropertyGroup>

<Import
    Project="$(MSBuildExtensionsPath32)\Microsoft\VisualStudio\v$(VisualStudioVersion)\TypeScript\Microsoft.TypeScript.targets"
    Condition="Exists('$(MSBuildExtensionsPath32)\Microsoft\VisualStudio\v$(VisualStudioVersion)\TypeScript\Microsoft.TypeScript.targets')" />
```

> [!tip] 逐块解读
> - **Debug 组**：保留注释、开启 source map —— 方便调试时定位源码。
> - **Release 组**：删除注释、关闭 source map —— 减小产物体积、避免泄露源码信息。
> - **`Condition` 属性**：`'$(Configuration)' == 'Debug'` 是 MSBuild 的条件表达式，只有条件成立时该 PropertyGroup 才生效。这让你在同一份项目文件里管理多套配置。
> - **`<Import>` 标签**：把 TypeScript 的构建目标（`.targets`）引入项目，`Condition="Exists(...)"` 确保文件存在时才导入，避免环境差异导致构建失败。

```mermaid
flowchart LR
    A["MSBuild 构建"] --> B{"Configuration?"}
    B -->|Debug| C["保留注释<br/>开启 SourceMap"]
    B -->|Release| D["删除注释<br/>关闭 SourceMap"]
    C --> E["导入 .targets<br/>执行 TypeScript 编译"]
    D --> E
```

---

## 五、编译器版本与特殊开关

### 5.1 ToolsVersion：锁定编译器版本

项目文件中 `<TypeScriptToolsVersion>` 的值决定使用哪个编译器版本：

```xml
<TypeScriptToolsVersion>1.7</TypeScriptToolsVersion>
```

官网要点：

- 这让项目在**不同机器上使用相同编译器版本**构建，保证构建可复现；
- 若未指定，则使用机器上安装的**最新**编译器版本；
- 用较新 TS 的用户首次加载项目时会看到**升级项目的提示**。

> [!note] 现代实践提示
> `TypeScriptToolsVersion` 是较早期 MSBuild 集成的产物。如今更常见的做法是通过 npm 在项目里锁定 TypeScript 版本（见 [[07-每日构建|每日构建]]）。但理解它有助于维护历史项目。

### 5.2 TypeScriptCompileBlocked：只编辑、不构建

如果你用 gulp、grunt 等**其他构建工具**编译，但又想保留 Visual Studio 的编辑和调试体验，可以设置：

```xml
<TypeScriptCompileBlocked>true</TypeScriptCompileBlocked>
```

这样你能获得所有**编辑支持**（智能提示、类型检查），但按 F5 时 Visual Studio **不会**触发 TypeScript 构建——构建交给你的 gulp/grunt 流程。详见 [[05-与构建工具集成|与构建工具集成]]。

### 5.3 EnableIncrementalMSBuild：增量控制

> 该选项自 TypeScript 4.2 Beta 起可用。

默认情况下，MSBuild **只在源文件自上次编译后有更新时**才运行 TypeScript 编译器。但如果这种行为引发问题（例如同时启用了 TypeScript 的 `incremental` 选项），可以设置：

```xml
<TypeScriptEnableIncrementalMSBuild>false</TypeScriptEnableIncrementalMSBuild>
```

这会让每次运行 MSBuild 时**都调用** TypeScript 编译器。

> [!important] 为什么要关掉？
> 当 TS 自己的 `incremental`（生成 `.tsbuildinfo`）和 MSBuild 的"时间戳增量"两套机制叠加时，可能出现"MSBuild 认为没变化所以跳过，但 TS 的增量状态其实需要更新"的不一致。关掉 MSBuild 这一层，把增量完全交给 TS 管理，逻辑更清晰。

---

## 📌 核心要点速查

| 要点 | 一句话 | 例子 |
| :--- | :--- | :--- |
| 推荐配置来源 | 优先用 tsconfig.json | VS 中"TypeScript JSON 配置文件" |
| 项目设置 | .csproj 的 PropertyGroup | `<TypeScriptStrict>true</TypeScriptStrict>` |
| 命名规律 | 标志去 `--`、加 TypeScript 前缀 | `--strict` → `<TypeScriptStrict>` |
| 附加标志 | 兜底未列出的 CLI 标志 | `$(TypeScriptAdditionalFlags) --xxx` |
| 条件配置 | 按 Configuration 分组 | Debug 保注释、Release 删注释 |
| ToolsVersion | 锁定编译器版本 | `<TypeScriptToolsVersion>1.7</...>` |
| CompileBlocked | 用外部工具构建时的开关 | `<TypeScriptCompileBlocked>true</...>` |
| IncrementalMSBuild | 控制是否每次都调用 tsc | `<...>false</...>` |

---

## ⚠️ 常见误区

> [!warning] 误区 1：项目设置和 tsconfig.json 会自动合并
> 错。官网明确：与 tsconfig.json / `-p` 一样，使用项目设置时**现有的 TypeScript 项目属性不会被采用**——所有设置都应在你的配置文件里管理。两套来源不要混着用，否则难以判断哪个生效。

> [!warning] 误区 2：想加一个冷门选项就得升级 MSBuild 插件
> 错。用 `TypeScriptAdditionalFlags` 就能直接传任意 CLI 标志，不必等待 `<TypeScriptXxx>` 元素被加入映射表。

> [!warning] 误区 3：CompileBlocked 会关闭类型检查
> 错。它只阻止 Visual Studio 在按 F5 时**触发构建**；编辑期的智能提示和类型检查依然可用。这正适合"外部工具构建 + VS 编辑"的组合。

> [!warning] 误区 4：不写 ToolsVersion 就用旧版本
> 错。恰恰相反——不写时使用机器上安装的**最新**编译器版本。想锁定版本才需要显式写 `TypeScriptToolsVersion`。

---

## ✏️ 巩固例题（5 道）

> [!note] 说明
> 前 2 题基础、中间 2 题进阶、最后 1 题综合。建议先独立思考，再展开答案。

### 第 1 题 · 命名规律

官网推荐优先使用哪种配置方式？若要在 `.csproj` 里开启 `--strict`，对应的元素名是什么？

> [!quote]- 答案与解析
> **答案：** 优先用 `tsconfig.json`。对应元素是 `<TypeScriptStrict>true</TypeScriptStrict>`。
>
> 解析：官网明确"在可能的情况下使用 tsconfig.json"，因为它是跨工具的事实来源。映射规律是：把 tsc 标志去掉 `--`、首字母大写、加 `TypeScript` 前缀。由 `--strict` 推出 `<TypeScriptStrict>`。

### 第 2 题 · 附加标志

你需要一个表里没有列出的选项 `--noPropertyAccessFromIndexSignature`，写出在 `.csproj` 中正确追加它的方式，并解释为什么要写 `$(TypeScriptAdditionalFlags)`。

> [!quote]- 答案与解析
> **答案：**
> ```xml
> <TypeScriptAdditionalFlags>
>   $(TypeScriptAdditionalFlags) --noPropertyAccessFromIndexSignature
> </TypeScriptAdditionalFlags>
> ```
> `$(TypeScriptAdditionalFlags)` 是 MSBuild 的属性引用，代表"之前已有的标志值"。把它放在前面是**追加**而非覆盖，避免丢掉别处已设置的标志。

### 第 3 题 · 条件配置

写出能让 Debug 配置保留注释、Release 配置删除注释的 PropertyGroup 片段，并说明 `Condition` 的作用。

> [!quote]- 答案与解析
> **答案：**
> ```xml
> <PropertyGroup Condition="'$(Configuration)' == 'Debug'">
>   <TypeScriptRemoveComments>false</TypeScriptRemoveComments>
> </PropertyGroup>
> <PropertyGroup Condition="'$(Configuration)' == 'Release'">
>   <TypeScriptRemoveComments>true</TypeScriptRemoveComments>
> </PropertyGroup>
> ```
> 解析：`Condition` 是 MSBuild 条件表达式，只有 `'$(Configuration)'` 的值等于指定字符串时，该 PropertyGroup 才参与构建。这样同一份项目文件就能按构建配置切换行为。

### 第 4 题 · 特殊开关

团队用 gulp 编译 TypeScript，但希望开发者继续在 Visual Studio 里写代码、按 F5 调试。应设置哪个属性？它会不会关闭类型检查？

> [!quote]- 答案与解析
> **答案：** 设置 `<TypeScriptCompileBlocked>true</TypeScriptCompileBlocked>`。它**不会**关闭类型检查。
>
> 解析：该属性只阻止 Visual Studio 在 F5 时触发 TypeScript 构建，把编译交给 gulp；但编辑期的智能提示和类型检查仍然保留。这正适合"外部工具构建 + VS 编辑"的工作流。

### 第 5 题 · 融会贯通

一个 ASP.NET Core 项目遇到了诡异问题：明明在 tsconfig.json 里开了 `strict`，在 `.csproj` 里也写了 `<TypeScriptStrict>true</TypeScriptStrict>`，但 CI 上的构建行为不一致，而且启用了 TS 的 `incremental` 后偶尔出现"改了代码却没重新编译"。请诊断并给出整改方案。

> [!quote]- 答案与解析
> **参考思路：**
>
> 1. **配置来源冲突**：官网明确，项目设置与 tsconfig.json / `-p` 不会合并——"现有的 TypeScript 项目属性不会被采用"。两处都写 `strict` 会让行为难以预测。整改：**选定单一来源**（推荐 tsconfig.json），删掉 `.csproj` 里的重复设置。
> 2. **CI 与本地不一致**：`.csproj` 里的 `<TypeScriptXxx>` 只在 MSBuild 流程生效，CI 若直接跑 `tsc` 就读不到它。统一用 tsconfig.json 可保证两条路径行为一致（见 [[01-tsconfig详解|tsconfig 详解]]）。
> 3. **增量叠加问题**：TS 的 `incremental` 与 MSBuild 的时间戳增量叠加可能导致跳过编译。设置 `<TypeScriptEnableIncrementalMSBuild>false</TypeScriptEnableIncrementalMSBuild>`，把增量完全交给 TS 的 `.tsbuildinfo` 管理。
> 4. **版本一致性**：必要时用 `<TypeScriptToolsVersion>`（或更现代的 npm 锁版本，见 [[07-每日构建|每日构建]]）保证各机器编译器版本一致。
>
> 解析：本题综合了"单一配置来源""条件/增量机制""版本锁定"三条主线，核心结论是——**配置只留一份事实来源，增量只让一层机制负责，版本要在各处对齐**。

---

> [!success] 完成本篇！
> 下一篇推荐阅读 [[03-tscCLI选项|03 · tsc CLI 选项]]，系统掌握命令行标志与配置文件选项的对应关系；或回到 [[01-tsconfig详解|01 · tsconfig 详解]] 巩固配置文件的组织结构。
