---
title: "05 · 全局dts"
aliases:
  - Global d.ts Template
  - 全局库声明模板
tags:
  - TypeScript
  - d.ts模板
  - 全局库
  - namespace
source: https://ts.nodejs.cn/docs/handbook/declaration-files/templates/global-d-ts.html
category: d.ts模板
order: 5
---

# 05 · 全局dts

> [!abstract] 一句话概括
> 全局库不需要 `import`——它通过 `<script>` 把变量挂到全局作用域。为它写声明时，顶层 `declare function`、`interface`、`declare namespace` 直接出现在全局，其中 namespace 用来收纳变量、类、类型等成员。

> [!info] 本篇定位
> 本篇是 d.ts 模板系列中唯一「没有模块关键字」的模板，面向为传统 `<script>` 标签库补类型的作者。它和 [[03-模块类|03 · 模块类]]、[[04-模块函数|04 · 模块函数]] 的差别在于：那两篇靠 `export =` 描述模块导出，本篇靠**顶层声明**描述全局变量。理解 `declare function` / `declare namespace` 的三重身份，需要 [[08-深入探讨|08 · 深入探讨]] 的类型/值/命名空间概念。

---

## 🗺️ 本篇知识地图

```mermaid
flowchart TD
    A["全局库<br/>无需 import，直接用全局变量"] --> B["如何识别?"]
    B --> B1["顶层 var / function"]
    B --> B2["window.someName = ..."]
    B --> B3["假设 document/window 存在"]
    B --> C["不要误判为 UMD"]
    C --> D["全局库模板"]
    D --> E["declare function myLib<br/>可调用的重载签名"]
    D --> F["interface myLib<br/>让 myLib 也能当类型名"]
    D --> G["declare namespace myLib<br/>收纳属性/类/接口/类型/函数"]
    G --> G1["let timeout（可写）"]
    G --> G2["const version（只读）"]
    G --> G3["class Cat"]
    G --> G4["interface CatSettings / type VetID"]
    G --> G5["function checkCat"]
```

---

## 一、什么是全局库

官网定义：**全局库是指可以从全局作用域访问的库（即无需使用任何形式的 import）**。许多库只是暴露一个或多个全局变量供使用。

经典例子是 jQuery——通过 `$` 变量直接调用：

```typescript
$(() => {
  console.log("hello!");
});
```

> [!tip] 解读
> 注意代码里**没有任何 import**。`$` 从哪来？从 `<script src="...">` 加载后挂在 `window` 上。TS 要能识别 `$`，就必须有一份声明把它「介绍」给全局作用域——这就是全局 d.ts 的职责。

官网指出，你通常会在全局库文档中看到这样的用法说明：

```typescript
<script src="http://a.great.cdn.for/someLib.js"></script>
```

> [!important] 关键结论
> 判断全局库的**第一信号**就是「用 `<script>` 引入、直接用全局变量、不 import」。但官网特别警告：如今大多数流行的「全局可用」库实际上是 **UMD** 库（见下文），不要冒然按全局库写声明。

---

## 二、从代码识别全局库

官网给出识别方法。全局库代码通常非常简单，一个「Hello, world」库可能长这样：

```typescript
function createGreeting(s) {
  return "Hello, " + s;
}
```

或者这样：

```typescript
window.createGreeting = function (s) {
  return "Hello, " + s;
};
```

### 2.1 看到的信号

查看全局库代码时，你通常会看到：

| 特征 | 例子 |
| :--- | :--- |
| 顶层 `var` 语句或 `function` 声明 | `var myLib = ...`、`function createGreeting() {}` |
| 对 `window.someName` 的赋值 | `window.$ = jQuery` |
| 假设 DOM 原语存在 | 直接用 `document`、`window` |

### 2.2 不该看到的信号

你**不会**看到：

- 检查或使用模块加载器（如 `require`、`define`）；
- CommonJS/Node.js 风格的导入（`var fs = require("fs")`）；
- 对 `define(...)` 的调用；
- 文档里描述如何 `require` 或导入该库。

> [!warning] 重要提醒
> 因为把全局库改造成 UMD 很容易，现在很少有流行库还保持纯全局风格。**在写全局声明前，先确认它不是 UMD**。若它是 UMD，应改用带 `export =` / `export as namespace` 的模块模板（见 [[03-模块类|03 · 模块类]]）。

---

## 三、全局库模板逐段拆解

官网给出的示例 DTS verbatim 如下：

```typescript
// Type definitions for [~THE LIBRARY NAME~] [~OPTIONAL VERSION NUMBER~]
// Project: [~THE PROJECT NAME~]
// Definitions by: [~YOUR NAME~] <[~A URL FOR YOU~]>

/*~ If this library is callable (e.g. can be invoked as myLib(3)),
 *~ include those call signatures here.
 *~ Otherwise, delete this section.
 */
declare function myLib(a: string): string;
declare function myLib(a: number): number;

/*~ If you want the name of this library to be a valid type name,
 *~ you can do so here.
 *~
 *~ For example, this allows us to write 'var x: myLib';
 *~ Be sure this actually makes sense! If it doesn't, just
 *~ delete this declaration and add types inside the namespace below.
 */
interface myLib {
  name: string;
  length: number;
  extras?: string[];
}

/*~ If your library has properties exposed on a global variable,
 *~ place them here.
 *~ You should also place types (interfaces and type alias) here.
 */
declare namespace myLib {
  //~ We can write 'myLib.timeout = 50;'
  let timeout: number;

  //~ We can access 'myLib.version', but not change it
  const version: string;

  //~ There's some class we can create via 'let c = new myLib.Cat(42)'
  //~ Or reference e.g. 'function f(c: myLib.Cat) { ... }
  class Cat {
    constructor(n: number);

    //~ We can read 'c.age' from a 'Cat' instance
    readonly age: number;

    //~ We can invoke 'c.purr()' from a 'Cat' instance
    purr(): void;
  }

  //~ We can declare a variable as
  //~   'var s: myLib.CatSettings = { weight: 5, name: "Maru" };'
  interface CatSettings {
    weight: number;
    name: string;
    tailLength?: number;
  }

  //~ We can write 'const v: myLib.VetID = 42;'
  //~  or 'const v: myLib.VetID = "bob";'
  type VetID = string | number;

  //~ We can invoke 'myLib.checkCat(c)' or 'myLib.checkCat(c, v);'
  function checkCat(c: Cat, s?: VetID);
}
```

### 3.1 `declare function`：可调用的重载

```typescript
declare function myLib(a: string): string;
declare function myLib(a: number): number;
```

如果库本身能像函数一样调用（`myLib(3)`、`myLib("x")`），就把**调用签名**写在顶层 `declare function`。这里用两条重载表达「传字符串返回字符串，传数字返回数字」。

> [!important] 关键结论
> 官网注释说：「如果库不可调用，删掉这一段」。不要给一个纯对象库硬加调用签名。

### 3.2 `interface myLib`：让名字也能当类型

```typescript
interface myLib {
  name: string;
  length: number;
  extras?: string[];
}
```

这段让 `myLib` 成为一个**类型名**，于是可以写 `var x: myLib`。官网特别提醒：**只有确实有意义时才加**——若没意义，删掉并把类型放进下面的 namespace。

> [!tip] 解读
> 这里出现了「`myLib` 同时是函数、接口、命名空间」的奇观。这正是 [[08-深入探讨|08 · 深入探讨]] 讲的「一个名字，三重含义」：在 `myLib(3)` 里它是值，在 `var x: myLib` 里它是类型，在 `myLib.Cat` 里它是命名空间。TS 根据上下文决定用哪种含义。

### 3.3 `declare namespace myLib`：收纳库的全部成员

namespace 是全局库声明的「主容器」，里面能放：

| 成员 | 声明 | 效果 |
| :--- | :--- | :--- |
| 可写变量 | `let timeout: number` | `myLib.timeout = 50` ✅ |
| 只读常量 | `const version: string` | 可读 `myLib.version`，不可改 |
| 类 | `class Cat { ... }` | `new myLib.Cat(42)` ✅ |
| 只读实例属性 | `readonly age: number` | `c.age` 可读不可改 |
| 接口 | `interface CatSettings` | `var s: myLib.CatSettings` |
| 类型别名 | `type VetID = string \| number` | `const v: myLib.VetID = 42` |
| 函数 | `function checkCat(c: Cat, s?: VetID)` | `myLib.checkCat(c, v)` ✅ |

> [!tip] 解读
> 注意 `checkCat(c: Cat, s?: VetID)` 里的 `Cat` 和 `VetID` 都来自同一个 namespace，可以直接用短名引用。这就是 namespace 作为「命名空间容器」的便利：相关成员聚在一起，互相引用无需前缀。

---

## 四、一个名字的三重身份

```mermaid
flowchart TD
    A["名字 myLib"] --> B["作为值<br/>declare function myLib"]
    A --> C["作为类型<br/>interface myLib"]
    A --> D["作为命名空间<br/>declare namespace myLib"]
    B --> B1["myLib(3) 调用"]
    C --> C1["var x: myLib 注解"]
    D --> D1["myLib.Cat / myLib.version"]
    B1 --> E["TS 按上下文解释<br/>三者互不冲突"]
    C1 --> E
    D1 --> E
```

> [!important] 关键结论
> 值与命名空间可以同名共存，类/枚举声明更是同时创造「类型 + 值」两重含义。这套组合规则是 d.ts 编写的高级武器，系统学习见 [[08-深入探讨|08 · 深入探讨]]。

---

## 五、全局库 vs UMD 库

官网强调：大多数「全局可用」的库其实是 UMD。二者的声明策略完全不同：

| 维度 | 全局库 | UMD 库 |
| :--- | :--- | :--- |
| 引入方式 | `<script>` 全局变量 | `<script>` 全局 **或** `require`/`import` |
| 模块关键字 | 无（顶层直接 `declare`） | 有 `export =` / `export as namespace` |
| 声明位置 | 顶层 `declare function` / `namespace` | 模块文件内 `export` 成员 |
| 使用者写法 | `$()`、`myLib.foo()` | `import x = require(...)` 或全局 `x` |
| 对应模板 | 本篇 | [[03-模块类\|03 · 模块类]]、[[04-模块函数\|04 · 模块函数]] |

> [!warning] 判断口诀
> 看到源码里出现 `require`、`define`、`module.exports` → 是 UMD/模块，**不要**用本篇模板。只有确确实实「顶层 function / `window.xxx =` / 不 import」才是纯全局库。

---

## 六、落地流程

| 步骤 | 操作 | 检查点 |
| :--- | :--- | :--- |
| 1 | 判断是不是纯全局库 | 排除 UMD 信号 |
| 2 | 库可调用？写顶层 `declare function` 重载 | 不可调用就删 |
| 3 | 名字要当类型用？写顶层 `interface` | 无意义就删 |
| 4 | 用 `declare namespace` 收纳所有成员 | 属性/类/接口/类型/函数 |
| 5 | 区分 `let`（可写）/`const`（只读）/`readonly` | 与运行时一致 |
| 6 | 验证 `myLib.xxx` 用法能通过检查 | 全局可见，无需 import |

---

## 📌 核心要点速查

| 要点 | 一句话 | 例子 |
| :--- | :--- | :--- |
| 全局库特征 | 无需 import，全局变量 | `$()`、`myLib(3)` |
| 识别信号 | 顶层 function / window 赋值 | `window.createGreeting = ...` |
| 排除信号 | 出现 require/define → UMD | `module.exports = ...` |
| 调用签名 | 顶层 `declare function` 重载 | `myLib(a: string): string` |
| 类型名 | 顶层 `interface` | `var x: myLib` |
| 成员容器 | `declare namespace` | `myLib.Cat`、`myLib.version` |
| 只读控制 | const / readonly | `const version`、`readonly age` |
| 三重身份 | 值/类型/命名空间按上下文解释 | `myLib` 一名三用 |

---

## ⚠️ 常见误区

> [!warning] 误区 1：把 UMD 库当全局库写
> 官网明确警告：许多「全局可用」库其实是 UMD。若源码里有 `require`/`define`/`module.exports`，请用 [[03-模块类|03 · 模块类]] 或 [[04-模块函数|04 · 模块函数]] 模板，而不是本篇。

> [!warning] 误区 2：给不可调用的库硬加调用签名
> `declare function myLib(...)` 只有在库真能当函数调用时才有意义。纯对象库应删掉这段，把内容放进 namespace。

> [!warning] 误区 3：随便加 `interface myLib`
> 顶层 `interface myLib` 是为了让 `myLib` 能当类型名。若这个类型名没有实际意义，应删除，把类型移到 namespace 内（如 `myLib.CatSettings`）。

> [!warning] 误区 4：分不清 `const`、`let`、`readonly`
> `let timeout` 可写；`const version` 只读（变量本身）；`readonly age` 是实例属性只读。三者作用对象不同，应与运行时行为一一对应。

---

## ✏️ 巩固例题（5 道）

> [!note] 说明
> 前 2 题基础、中间 2 题进阶、最后 1 题综合。建议先独立思考，再展开答案。

### 第 1 题 · 全局库特征

全局库最显著的使用特征是什么？举一个官网提到的例子。

> [!quote]- 答案与解析
> **答案：无需任何 import，直接从全局作用域访问变量。**
>
> 解析：官网以 jQuery 为例——通过全局 `$` 变量直接调用 `$(() => { ... })`。它通常通过 `<script src="...">` 引入，变量挂在全局（如 `window.$`）。

### 第 2 题 · 识别信号

看到下面哪种代码，说明它**不是**纯全局库？

```typescript
var fs = require("fs");
```

> [!quote]- 答案与解析
> **答案：出现 `require` 说明它是 CommonJS/UMD，不是纯全局库。**
>
> 解析：官网列出的「不该看到」的信号包括：检查或使用 `require`/`define` 等模块加载器、CommonJS 风格导入、`define(...)` 调用、文档描述如何 require。出现这些就应改用模块/UMD 模板。

### 第 3 题 · 三重身份

在 `var x: myLib = myLib(3)` 这一行里，`myLib` 分别用了哪几种含义？

> [!quote]- 答案与解析
> **答案：冒号后的 `myLib` 是「类型」（来自 `interface myLib`）；`myLib(3)` 里的 `myLib` 是「值」（来自 `declare function myLib`）。**
>
> 解析：同一个名字 `myLib` 可同时拥有类型、值、命名空间三种含义，TS 根据使用上下文解释。若再写 `myLib.Cat`，则用到第三种——命名空间含义。

### 第 4 题 · namespace 成员

模板里 `let timeout`、`const version`、`readonly age` 三者的只读语义有何不同？

> [!quote]- 答案与解析
> **答案：**
> - `let timeout: number` —— 完全可写，`myLib.timeout = 50` 合法；
> - `const version: string` —— 变量只读，`myLib.version` 可读不可重新赋值；
> - `readonly age: number` —— `Cat` **实例属性**只读，`c.age` 可读不可改，但它不是变量而是实例成员。
>
> 解析：前两者作用于 namespace 下的全局变量，第三者作用于类实例。选择哪个取决于运行时 API 的实际可写性。

### 第 5 题 · 融会贯通

你要为一个老式全局库写声明：它能直接调用 `lib("x")` 返回字符串；有可写的 `lib.debug`；有只读的 `lib.VERSION`；还能 `new lib.Parser()` 得到含只读 `result` 属性的实例。请写出声明骨架，并说明如何确认它真的该用全局模板。

> [!quote]- 答案与解析
> ```
> declare function lib(x: string): string;
> declare namespace lib {
>   let debug: boolean;             // 可写
>   const VERSION: string;          // 只读
>   class Parser {
>     readonly result: string;      // 实例属性只读
>     constructor();
>   }
> }
> ```
>
> **确认步骤：**
> 1. 检查源码是否有 `require`/`define`/`module.exports`——若有，是 UMD，改用模块模板（[[03-模块类|03 · 模块类]]）；
> 2. 确认用法是无 import 的全局变量（如 `<script>` 引入后直接 `lib(...)`）；
> 3. 库可调用 → 写顶层 `declare function`；
> 4. 其余成员放 `declare namespace`，按可写性选 `let`/`const`/`readonly`；
> 5. 不需要 `interface lib`（没有把 `lib` 当类型用的需求）。更多类型组合技巧见 [[08-深入探讨|08 · 深入探讨]]。

---

> [!success] 完成本篇！
> 下一篇推荐阅读 [[06-全局修改模块|06 · 全局修改模块]]——如果说全局库是「天生挂全局」，全局修改模块则是「导入时才改动全局」，两者都操作全局作用域但触发方式截然不同。
