---
title: "04 · 从 JavaScript 迁移"
aliases:
  - Migrating from JavaScript
  - JS 项目迁移到 TS
tags:
  - TypeScript
  - 教程
  - 迁移
  - 构建配置
source: https://ts.nodejs.cn/docs/handbook/migrating-from-javascript.html
category: 教程
order: 04
---

# 04 · 从 JavaScript 迁移

> [!abstract] 一句话概括
> 把 JS 项目改成 TS，**不需要推倒重来、更不需要一次性改完**。核心策略是：先让 TypeScript 以 `allowJs` 接管你现有的 `.js` 文件，用一份最小 `tsconfig.json` 拿到即时福利；然后一个文件一个文件地把 `.js` 改成 `.ts`，逐个消化报错，并根据需要逐步拧动「严格度旋钮」。

> [!info] 本篇定位
> 这是一篇**渐进式迁移实战指南**，面向已经能写 TS、但手上有一大堆存量 JS 代码的开发者。它解决的核心焦虑是：「项目这么大，怎么开始改才不会一步踩空？」答案是**增量迁移**——每一步都能独立停下、随时可用。转换思路可搭配 [[01-使用TS的JS项目|在 JS 项目中使用 TS]] 一起读；声明文件相关见 [[01-声明文件介绍|声明文件介绍]]。

---

## 🗺️ 本篇知识地图

```mermaid
flowchart TD
    A["现有纯 JS 项目<br/>src/ + built/"] --> B["① 分离输入与输出<br/>防止 TS 覆盖源文件"]
    B --> C["② 写最小 tsconfig.json<br/>allowJs + outDir + target"]
    C --> D["早期福利<br/>补全 / 语法错误检查"]
    D --> E["③ 逐个 .js → .ts<br/>.tsx（含 JSX）"]
    E --> F["剔除错误"]
    F --> F1["模块：require/define → import"]
    F --> F2["装 @types 声明文件"]
    F --> F3["export = / 重载 / 对象字面量"]
    F --> G["④ 拧动严格度旋钮"]
    G --> G1["noImplicitAny"]
    G --> G2["strictNullChecks"]
    G --> G3["noImplicitThis"]
    G --> H["迁移完成"]
```

---

## 一、迁移总战略：增量，而非重写

> [!question] 思考题
> 面对一个几万行的 JS 项目，「全部改成 TS」听起来就让人绝望。有没有一种方式，让项目**今天引入 TS、今天就能构建**，明天还能继续用 JS？

有。TypeScript 从设计之初就考虑了 JS 生态——**TS 是 JS 的超集，`.js` 文件本身就是合法的 TS 输入**。这带来一个关键前提：

> [!important] 迁移的第一原则
> 你不需要「切换到 TS」，你只需要**让 TypeScript 开始理解你现有的 JS**。转换是一个可以逐步推进的频谱，而不是一个开关。

整个迁移被拆成四个可以独立验收的阶段：

| 阶段 | 做什么 | 立即可得的收益 |
| :--- | :--- | :--- |
| 设置目录 | 分离输入目录与输出目录 | 不会覆盖源文件 |
| 写配置 | 最小 `tsconfig.json` | `tsc` 能跑、能产出 |
| 早期福利 | 用编辑器/`tsc` 看提示 | 补全、明显错误检查 |
| 逐文件迁移 | `.js` → `.ts` 并消化报错 | 真正的类型安全 |

---

## 二、设置目录

假设你原来直接运行 JS：`.js` 文件分散在 `src`、`lib` 或 `dist` 里。迁移时最重要的动作是**把输入文件和输出文件分开**——因为 TypeScript 会读取输入、生成输出，如果两者混在一起，输出就会覆盖你的源文件。

官网给出的目标结构：

```typescript
projectRoot
├── src
│   ├── file1.js
│   └── file2.js
├── built
└── tsconfig.json
```

- `src`：输入目录，放你写的源码；
- `built`：输出目录，放 `tsc` 生成的文件；
- `tsconfig.json`：配置文件。

> [!tip] 解读
> 如果你的项目还经过 Babel 转译、打包等中间步骤，可能已经有一套类似的目录约定。原则是：**凡是被 TS 读取的，放输入目录；凡是 TS 生成的，放输出目录**。如果 `src` 之外还有 `tests` 目录，常见做法是分别给它们各配一份 `tsconfig.json`，避免测试代码污染生产配置。

---

## 三、编写配置文件

### 3.1 最小 tsconfig.json

官网为项目准备了一份最小配置：

```typescript
{
  "compilerOptions": {
    "outDir": "./built",
    "allowJs": true,
    "target": "es5"
  },
  "include": ["./src/**/*"]
}
```

这四个选项各自传达了一条指令：

| 选项 | 作用 | 迁移期为什么需要它 |
| :--- | :--- | :--- |
| `include` | 只读取 `src` 下能识别的文件 | 界定输入范围 |
| `allowJs` | 把 `.js` 也当作输入 | 让存量 JS 直接参与编译 |
| `outDir` | 输出到 `built` | 防止覆盖源文件 |
| `target` | 降级到 ES5 | 把新语法翻译成兼容旧环境的代码 |

> [!tip] 解读
> 关键在于 `allowJs: true`。没有它，TS 会无视你的 `.js` 文件，项目等于没接进来。有了它，`tsc` 会把 JS 也纳入处理，并且**保持相同的目录布局**输出到 `built`。此时在项目根目录运行 `tsc`，你会看到 `built` 里出现了和 `src` 一样结构的文件——这就是「项目已经能用 TypeScript 了」的标志。

### 3.2 早期福利

即使一行代码都还没改成 TS，你已经能收获不少好处：

- **编辑器工具支持**：VS Code / Visual Studio 里获得自动补全、跳转到定义、重命名重构；
- **语法层面错误检查**：
  - `noImplicitReturns`：防止函数忘记 `return`；
  - `noFallthroughCasesInSwitch`：防止 `switch` 的 `case` 漏写 `break`；
  - 不可达代码和无用标签也会被警告（可分别用 `allowUnreachableCode`、`allowUnusedLabels` 关闭）。

> [!important] 关键结论
> 这个阶段的检查是**浅层但零成本**的。它不要求你写任何类型注解，却能抓出一批「本来就该发现」的低级错误。这正是增量迁移的甜头：收益前置，成本后置。

---

## 四、与构建工具集成

真实项目往往还有打包等构建步骤。TypeScript 需要嵌进这条流水线。

### 4.1 Webpack 集成

官网给出的做法是用 `ts-loader` 配合 `source-map-loader`：

```typescript
npm install ts-loader source-map-loader
```

然后合并到 `webpack.config.js`：

```typescript
module.exports = {
  entry: "./src/index.ts",
  output: {
    filename: "./dist/bundle.js",
  },

  // Enable sourcemaps for debugging webpack's output.
  devtool: "source-map",

  resolve: {
    // Add '.ts' and '.tsx' as resolvable extensions.
    extensions: ["", ".webpack.js", ".web.js", ".ts", ".tsx", ".js"],
  },

  module: {
    rules: [
      // All files with a '.ts' or '.tsx' extension will be handled by 'ts-loader'.
      { test: /\.tsx?$/, loader: "ts-loader" },

      // All output '.js' files will have any sourcemaps re-processed by 'source-map-loader'.
      { test: /\.js$/, loader: "source-map-loader" },
    ],
  },

  // Other options...
};
```

> [!tip] 解读
> 重点有两个：
> 1. `resolve.extensions` 加上了 `.ts`、`.tsx`，Webpack 才能解析 TS 模块；
> 2. **`ts-loader` 必须在处理 `.js` 的其他加载器之前运行**——官网特别强调了这一点。否则源码映射会在错误的时间被处理，调试信息就乱了。
>
> 如果你用 Gulp，官方也有专门的 Gulp + TypeScript 教程，以及和 Browserify、Babelify、Uglify 集成的范例。核心思想一致：**让 TS 编译发生在构建链的合适位置**。

---

## 五、移动到 TypeScript 文件

### 5.1 第一个 .ts 文件

真正开始迁移的动作简单得有点反直觉：**把一个 `.js` 重命名成 `.ts`**（用了 JSX 就重命名为 `.tsx`）。恭喜，你已经迁移了一个文件。

但你可能马上会看到一片红色波浪线。官网用了一个很妙的比喻：

> [!example] Word 的红色波浪线
> 把 TS 的报错当作 Microsoft Word 里的拼写红色波浪线——它只是提示，**不影响你继续工作**。TypeScript 依然会翻译你的代码，就像 Word 依然允许你打印文档。

如果你嫌太宽松，可以拧动第一个旋钮：`noEmitOnError`。开启后，一旦有错误就不生成 JS，逼自己把问题清零。

> [!important] 严格度是可调的
> TypeScript 的严格程度是一个**可以调节的旋钮**，不是非黑即白。你可以按团队节奏把它拧到任意高度。官网建议：**如果你打算用更严格的设置，最好现在（迁移初期）就开启**，比如 `noImplicitAny`。短期有点压力，长期收益明显。

### 5.2 剔除错误：常见场景逐一拆解

转换后收到错误很正常，关键是逐条判断：是真 bug，还是需要向 TS 说清楚你的意图。

#### 从模块导入

典型报错：`Cannot find name 'require'`、`Cannot find name 'define'`。这说明你在用模块。你*可以*骗过 TS：

```typescript
// For Node/CommonJS
declare function require(path: string): any;
```

```typescript
// For RequireJS/AMD
declare function define(...args: any[]): any;
```

但官网明确说：**更好的做法是改用 TS 的导入语法**。先设置 `module` 选项（`commonjs`、`amd`、`system`、`umd` 之一），然后：

原来的 CommonJS 代码：

```typescript
var foo = require("foo");

foo.doStuff();
```

或 AMD 代码：

```typescript
define(["foo"], function (foo) {
  foo.doStuff();
});
```

改成 TS：

```typescript
import foo = require("foo");

foo.doStuff();
```

#### 获取声明文件

改用 `import` 后，可能遇到 `Cannot find module 'foo'`。原因是缺少描述该库的**声明文件**。对 lodash 这类包，直接装 `@types`：

```typescript
npm install -S @types/lodash
```

> [!tip] 解读
> 如果你用的 `module` 不是 `commonjs`，记得把 `moduleResolution` 设为 `node`，否则 TS 找不到 `@types` 里的声明。装好之后，lodash 就能顺利导入并拿到准确补全。这正是 [[01-声明文件介绍|声明文件]] 要解决的事情。

#### 从模块导出

常见做法是往 `exports`、`module.exports` 上加属性。比如：

```typescript
module.exports.feedPets = function (pets) {
  // ...
};
```

改成顶层 `export`：

```typescript
export function feedPets(pets) {
  // ...
}
```

有时你会**整体覆盖 exports**，让模块本身可调用：

```typescript
var express = require("express");
var app = express();
```

原来你可能这样写：

```typescript
function foo() {
  // ...
}
module.exports = foo;
```

TS 中用 `export =` 建模：

```typescript
function foo() {
  // ...
}
export = foo;
```

#### 参数太多或太少

有时函数用 `arguments` 对象而非显式参数，TS 就会对调用参数个数报错：

```typescript
function myCoolFunction() {
  if (arguments.length == 2 && !Array.isArray(arguments[1])) {
    var f = arguments[0];
    var arr = arguments[1];
    // ...
  }
  // ...
}

myCoolFunction(
  function (x) {
    console.log(x);
  },
  [1, 2, 3, 4]
);
myCoolFunction(
  function (x) {
    console.log(x);
  },
  1,
  2,
  3,
  4
);
```

解法是给函数加**重载签名**，把所有合法调用方式告诉 TS：

```typescript
function myCoolFunction(f: (x: number) => void, nums: number[]): void;
function myCoolFunction(f: (x: number) => void, ...nums: number[]): void;
function myCoolFunction() {
  if (arguments.length == 2 && !Array.isArray(arguments[1])) {
    var f = arguments[0];
    var arr = arguments[1];
    // ...
  }
  // ...
}
```

> [!tip] 解读
> 第一个重载说「一个函数 + 一个数字数组」；第二个用剩余参数 `...nums` 说「一个函数 + 任意多个数字」。实现签名不对外暴露，只负责内部逻辑。

#### 顺序添加的属性

先建空对象再逐个加属性，TS 会报错——因为它先把 `options` 定成了 `{}`，而 `{}` 没有任何属性：

```typescript
var options = {};
options.color = "red";
options.volume = 11;
```

三种修法：

**修法一：直接写进对象字面量（最推荐）**

```typescript
let options = {
  color: "red",
  volume: 11,
};
```

**修法二：定义类型 + 类型断言**

```typescript
interface Options {
  color: string;
  volume: number;
}

let options = {} as Options;
options.color = "red";
options.volume = 11;
```

**修法三：干脆用 `any`**——最简单，但收益最少。

#### any、Object 和 {}

想表达「值可以有任何属性」时，很多人会用 `Object` 或 `{}`。官网纠正：应该用 **`any`**，它才是最灵活的类型。

> [!warning] 越通用 ≠ 能做的事越多
> 直觉上「越通用的类型越宽容」，但 TS 里恰恰相反：**类型越通用，你能对它做的事越少**。被标成 `Object` 的对象无法调用 `toLowerCase()`。而 `any` 是特例——它既最通用，又允许你做任何操作（调用、构造、访问属性）。代价是：每次用 `any`，都会失去大部分错误检查和编辑器支持。若必须在 `Object` 和 `{}` 之间选，选 `{}`（它在特殊情况下更通用）。

---

## 六、获得更严格的检查

完成转换后，就可以逐项开启更严格的检查，换取更高的安全性。

### 6.1 不隐式 any（noImplicitAny）

TS 无法确定某处类型时，默认用 `any` 兜底——这对迁移友好，但等于放弃类型安全。`noImplicitAny` 会让 TS 把这些位置标出来报错。

### 6.2 严格的 null 检查（strictNullChecks）

默认情况下，`null` 和 `undefined` 属于**每种类型**的域——一个 `number` 也可能是 `null`，这是无数 bug 的来源。开启 `strictNullChecks` 后，它们各自成为独立类型。若某值可能是 `number` 或 `null`，写成联合类型 `number | null`。

当你确信某个值不为空时，用后缀 `!` 告诉 TS：

```typescript
declare var foo: string[] | null;

foo.length; // error - 'foo' is possibly 'null'

foo!.length; // okay - 'foo!' just has type 'string[]'
```

> [!warning] 依赖也要跟上
> 启用 `strictNullChecks` 时，你的依赖库可能也需要更新到支持它的版本，否则声明文件里的类型会对不上。

### 6.3 this 没有隐式 any（noImplicitThis）

类外的 `this` 默认是 `any`，容易拼错方法名而不报错。看这个给 `Point` 追加方法的例子：

```typescript
class Point {
  constructor(public x, public y) {}
  getDistance(p: Point) {
    let dx = p.x - this.x;
    let dy = p.y - this.y;
    return Math.sqrt(dx ** 2 + dy ** 2);
  }
}
// ...

// Reopen the interface.
interface Point {
  distanceFromOrigin(): number;
}
Point.prototype.distanceFromOrigin = function () {
  return this.getDistance({ x: 0, y: 0 });
};
```

开启 `noImplicitThis` 后，无显式类型的 `this` 会报错。解法是加一个 **`this` 参数**显式声明类型：

```typescript
Point.prototype.distanceFromOrigin = function (this: Point) {
  return this.getDistance({ x: 0, y: 0 });
};
```

> [!tip] 解读
> `this` 参数只存在于类型层面，编译后不会出现在函数签名里。它是你给 TS 的一句悄悄话：「这个函数的 `this` 是 `Point` 类型」。

---

## 📌 核心要点速查

| 要点 | 一句话 | 例子/选项 |
| :--- | :--- | :--- |
| 增量迁移 | 不必一次性改完，逐步推进 | `.js` 逐个改 `.ts` |
| 分离目录 | 输入/输出分开防覆盖 | `src` → `built` |
| 最小配置 | 让 TS 接管现有 JS | `allowJs: true` |
| 早期福利 | 零成本拿补全与检查 | `noImplicitReturns` |
| 构建集成 | TS 嵌入流水线 | `ts-loader` 先于 JS loader |
| 模块导入 | 用 TS 语法替 require | `import foo = require("foo")` |
| 声明文件 | 缺少类型就装 `@types` | `@types/lodash` |
| 整体导出 | 模块本身可调用 | `export = foo` |
| 重载 | 描述多种调用方式 | `function f(...): void;` |
| 严格度旋钮 | 按需逐步拧紧 | `noImplicitAny` / `strictNullChecks` |
| 非空断言 | 确信非空时用 `!` | `foo!.length` |
| this 参数 | 给 `this` 显式类型 | `function (this: Point)` |

---

## ⚠️ 常见误区

> [!warning] 误区 1：迁移必须一次性把整个项目改成 TS
> 错。TS 支持 `allowJs`，JS 和 TS 可以长期共存。正确的做法是逐文件迁移，每一步都能构建。

> [!warning] 误区 2：用 `Object` 或 `{}` 表示「任意对象」最好
> 不对。`Object` 上能调用的方法很少，`{}` 也没有任何属性。要表达「什么都能做」应该用 `any`——但要清楚它会牺牲类型检查。

> [!warning] 误区 3：看到红色波浪线就必须立刻清零
> 不必。TS 报错时默认仍会产出 JS（像 Word 的拼写提示）。可以先用 `noEmitOnError` 之外的方式容忍，等迁移告一段落再逐条处理。

> [!warning] 误区 4：`strictNullChecks` 只影响自己代码
> 不对。它还会影响依赖库的声明文件类型，可能需要把依赖也升级到兼容版本。

---

## ✏️ 巩固例题（5 道）

> [!note] 说明
> 前 2 题基础、中间 2 题进阶、最后 1 题综合。建议先独立思考，再展开答案。

### 第 1 题 · 配置文件

迁移一个纯 JS 项目时，为什么 `tsconfig.json` 里必须写 `allowJs: true`？如果漏掉会怎样？

> [!quote]- 答案与解析
> **答案：** 因为 TypeScript 默认只把 `.ts`/`.tsx` 当作源文件输入，`.js` 会被忽略。`allowJs: true` 才会让 TS 读取并编译现有的 `.js` 文件。
>
> 解析：漏掉它，你的存量 JS 根本不进入编译流程，项目等于没接上 TS，`outDir` 里也不会有对应的输出。这是增量迁移能成立的关键开关。

### 第 2 题 · 目录结构

官网为什么要强调把输入目录（`src`）和输出目录（`built`）分开？

> [!quote]- 答案与解析
> **答案：** 防止 TypeScript 生成的输出文件覆盖掉你的源文件。
>
> 解析：TS 读取输入、生成输出。若两者在同一目录且文件名相同（`.js` → `.js` 的场景尤其危险），输出会写回原文件造成破坏。分开目录后，`tsc` 按相同布局把结果放进 `built`，源文件安全无虞。

### 第 3 题 · 模块改造

下面这段 CommonJS 代码迁移到 TS 时，除改名外还应怎么改？说明理由。

```typescript
var foo = require("foo");
foo.doStuff();
```

> [!quote]- 答案与解析
> **答案：** 改成 TS 导入语法，并设置 `module` 选项：
> ```typescript
> import foo = require("foo");
> foo.doStuff();
> ```
>
> 解析：直接写 `require` 在 TS 里会报 `Cannot find name 'require'`。虽然可以用 `declare function require` 糊弄过去，但官网推荐改用 `import`。如果改成 `import` 后又报 `Cannot find module 'foo'`，就装对应的 `@types/foo` 声明文件；若 `module` 非 `commonjs`，还要把 `moduleResolution` 设为 `node`。

### 第 4 题 · 顺序添加属性

以下代码在 TS 中为什么报错？给出两种修复方式。

```typescript
let options = {};
options.color = "red";
options.volume = 11;
```

> [!quote]- 答案与解析
> **答案：** TS 先把 `options` 推断为 `{}`，而 `{}` 没有 `color`/`volume` 属性，所以赋值报错。
>
> 修复一（推荐）：直接写进对象字面量，让类型一次推断到位：
> ```typescript
> let options = { color: "red", volume: 11 };
> ```
> 修复二：定义接口并用类型断言：
> ```typescript
> interface Options { color: string; volume: number; }
> let options = {} as Options;
> ```
> 解析：本质是「空对象推断」与「后续扩属性」的矛盾。`as Options` 是告诉 TS「先把它当作 Options 看」，属于可控的断言；用 `any` 虽能过关但收益最少。

### 第 5 题 · 融会贯通

你负责把一个大型 JS 项目迁到 TS。团队希望「尽快看到收益、风险可控、最终拿到严格类型」。请结合本篇设计一条迁移路线，并说明每一步的关键选项或动作。

> [!quote]- 答案与解析
> **参考路线：**
>
> 1. **分目录**：建立 `src`（输入）与 `built`（输出），杜绝覆盖源文件。
> 2. **最小配置**：写 `tsconfig.json`，设 `allowJs: true`、`outDir: "./built"`、`target: "es5"`、`include: ["./src/**/*"]`，让 `tsc` 先能跑起来。
> 3. **吃早期福利**：开启 `noImplicitReturns`、`noFallthroughCasesInSwitch` 等浅层检查，零类型注解抓低错。
> 4. **构建集成**：若用 Webpack，装 `ts-loader` + `source-map-loader`，在 `resolve.extensions` 加 `.ts/.tsx`，并确保 `ts-loader` 先于其他 JS loader。
> 5. **逐文件迁移**：`.js` → `.ts`（含 JSX 用 `.tsx`），把红色波浪线当 Word 拼写提示容忍。
> 6. **逐类消化报错**：`require/define` → `import`；缺类型就装 `@types`（非 commonjs 时配 `moduleResolution: "node"`）；整体导出用 `export =`；多变调用用重载；空对象后加属性改为字面量或断言。
> 7. **逐步拧紧旋钮**：迁移期就用 `noImplicitAny`；再开 `strictNullChecks`（用联合类型与 `!` 处理）、`noImplicitThis`（用 `this: Point` 参数），必要时用 `noEmitOnError` 强制清零。
>
> 核心原则：**严格度是旋钮不是开关，收益前置、成本摊平**。

---

> [!success] 完成本篇！
> 下一篇推荐阅读 [[05-Babel与TypeScript|05 · Babel 与 TypeScript]]，了解当项目已有 Babel 构建链时，如何让 Babel 负责转译、`tsc` 负责类型检查与 `.d.ts` 生成的混合方案。
