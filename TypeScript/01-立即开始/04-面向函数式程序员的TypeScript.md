---
title: "04 · 面向函数式程序员的 TypeScript"
aliases:
  - TypeScript for Functional Programmers
  - 函数式程序员的 TS
tags:
  - TypeScript
  - 立即开始
  - 函数式编程
  - 类型系统
source: https://ts.nodejs.cn/docs/handbook/typescript-in-5-minutes-func.html
category: 立即开始
order: 4
---

# 04 · 面向函数式程序员的 TypeScript

> [!abstract] 一句话概括
> 这篇是给 Haskell / ML 程序员的「对照表」：TS 的类型系统为了给 JavaScript 建模而演化，既强大又「略显混乱」。它把类型看作集合（而非代数数据类型），用结构性 + 渐进式 + 可擦除的方式工作。你会找到许多熟悉的概念（联合、泛型、上下文推断、判别联合），也会遇到没有的概念（更高级类型、HKT 的无点编程困境）。

> [!info] 本篇定位
> 面向 **Haskell / ML 背景**读者，描述 TS 类型系统与 Haskell 的差异，以及因「为 JS 建模」而产生的独特特性。**不涵盖 OOP**——TS 的 OOP 与其他语言类似。

---

## 🗺️ 本篇知识地图

```mermaid
flowchart TD
    A["TS 类型系统<br/>为 JS 建模"] --> B["Haskell 中没有的概念"]
    A --> C["与 Haskell 类似的概念"]
    B --> B1["8 种内置类型 + 扩展类型"]
    B --> B2["渐进类型 any"]
    B --> B3["结构类型"]
    B --> B4["无标记联合 / 交叉 / 单元类型"]
    C --> C1["上下文类型推断"]
    C --> C2["类型别名 ≈ newtype"]
    C --> C3["判别联合 ≈ data"]
    C --> C4["类型参数 / 约束"]
    C --> C5["模块 / readonly / const"]
    B --> D["缺失：HKT、无点编程困难"]
```

---

## 〇、先决条件

> [!note] 假设你已了解
> 1. 如何用 JavaScript 编程（好的部分）；
> 2. C 语言后裔的类型语法。

官网推荐：《JavaScript: The Good Parts》补 JS 精华，《C++ 编程语言》补 C 风格类型语法。

> [!tip] 一个 syntax 差异
> TS 使用**后缀类型**：`x: string`，而不是 C++/Haskell 风格的 `string x`。

---

## 一、Haskell 中没有的概念

### 1.1 内置类型

JavaScript 定义了 8 种内置类型：

| 类型 | 说明 |
| :--- | :--- |
| Number | 双精度 IEEE 754 浮点数 |
| String | 不可变的 UTF-16 字符串 |
| BigInt | 任意精度整数 |
| Boolean | `true` / `false` |
| Symbol | 通常用作键的唯一值 |
| Null | 相当于单位类型 |
| Undefined | 也相当于单位类型 |
| Object | 类似于记录 |

TS 对应的基础类型：`number`、`string`、`bigint`、`boolean`、`symbol`、`null`、`undefined`、`object`。

**其他重要的 TS 类型：**

| 类型 | 解释 |
| :--- | :--- |
| `unknown` | 顶层类型（top type） |
| `never` | 底层类型（bottom type） |
| 对象字面量 | 如 `{ property: Type }` |
| `void` | 无文档化返回值的函数 |
| `T[]` | 可变数组，也写作 `Array<T>` |
| `[T, T]` | 元组，固定长度但可变 |
| `(t: T) => U` | 函数类型 |

> [!warning] 三个易错点（官网强调）
> 1. **函数语法包含参数名**：`let fst: (a: any, b: any) => any = (a, b) => a;`（参数名 `a`、`b` 不能省）。
> 2. **对象字面量类型 ≈ 值语法**：`let o: { n: number; xs: object[] } = { n: 1, xs: [] };`
> 3. **`[T, T]` 是 `T[]` 的子类型**——这与 Haskell 不同（Haskell 元组与列表无关联）。

#### 盒装类型

JS 有原始类型的封装对象（含相关方法）。TS 也反映这一点，如 `number` vs `Number`。**封装类型很少需要**，因为其方法返回的仍是原始类型。

```typescript
(1).toExponential();
// 等价于
Number.prototype.toExponential.call(1);
```

> [!note] 语法细节
> 对数字字面量调用方法时，要放在括号里以帮助解析器：数字后面直接跟 `.` 会被当成小数点。

### 1.2 渐进类型（any）

当 TS 无法确定表达式类型时，使用 `any`。相比 Haskell 的 `Dynamic`，`any` 称得上「类型」都有点夸张——它只是**关闭出现位置的类型检查**。

```typescript
// noImplicitAny: false 时，anys 被推断为 any[]
const anys = [];
anys.push(1);
anys.push("oh no");
anys.push({ anything: "goes" });

anys.map(anys[1]);      // ❌ "oh no" 不是函数，但检查被关掉，不报错
let sepsis = anys[0] + anys[1]; // 结果可以意味着任何东西
```

- `any` 具有**传染性**：用它初始化变量，该变量也变成 `any`；
- 通过 `"noImplicitAny": true` 或 `"strict": true` 可以禁止隐式 `any`。

### 1.3 结构类型

对多数函数式程序员不陌生（虽然 Haskell/ML 不是结构类型）。基本形式：

```typescript
// @strict: false
let o = { x: "hi", extra: 1 };   // ok
let o2: { x: string } = o;       // ok —— 有全部必需属性即可
```

`{ x: "hi", extra: 1 }` 的字面量类型是 `{ x: string, extra: number }`。因为含 `{ x: string }` 所需的全部属性且类型兼容，所以可赋值。**多余属性不妨碍赋值，只是让它成为子类型**。

**命名类型只是别名**——类型别名 `One` 和接口 `Two` 在可赋值性上没有区别：

```typescript
type One = { p: string };
interface Two { p: string; }
class Three { p = "Hello"; }

let x: One = { p: "hi" };
let two: Two = x;        // ✅
two = new Three();       // ✅ —— 结构相同即可
```

> [!note] 细微差别
> 类型别名在**递归定义**和**类型参数**方面行为与接口不同（后续章节详述）。

### 1.4 联合（未标记）与交叉

**联合**：TS 的联合是**未标记**的，不是 Haskell 里 `data` 那样的判别联合。但可用内置标签/属性区分。

有内置类型谓词的类型（便于把对象类型留给 else 分支）：

| 类型 | 谓词 |
| :--- | :--- |
| 字符串 | `typeof s === "string"` |
| 数字 | `typeof n === "number"` |
| 大整数 | `typeof m === "bigint"` |
| 布尔值 | `typeof b === "boolean"` |
| 符号 | `typeof g === "symbol"` |
| 未定义 | `typeof undefined === "undefined"` |
| 函数 | `typeof f === "function"` |
| 数组 | `Array.isArray(a)` |
| 对象 | `typeof o === "object"` |

> [!tip] 注意
> 函数和数组在运行时是对象，但有各自的判定方式。有些联合在运行时难区分，**新代码最好构造判别联合**。

**交叉**（intersection）：

```typescript
type Combined = { a: number } & { b: string };        // 有 a 和 b，像对象字面量
type Conflicting = { a: number } & { a: string };     // 冲突：a 变成 number & string
```

冲突时，交叉与联合类型是**递归处理**的。

### 1.5 单元类型（字面量类型）

单元类型是原始类型的子类型，只含一个原始值。如字符串 `"foo"` 的类型就是 `"foo"`。

因为 JS 没有内置枚举，常用一组约定字符串代替。字符串字面量类型的联合让 TS 能为此建模：

```typescript
declare function pad(s: string, n: number, direction: "left" | "right"): string;

pad("hi", 10, "left"); // ✅

let s = "right";
pad("hi", 10, s);      // ❌ string 不能赋给 "left" | "right"

let s2: "left" | "right" = "right";
pad("hi", 10, s2);     // ✅
```

> [!warning] 拓宽（widening）
> 编译器会在需要时把单元类型「拓宽」为基本类型（`"foo"` → `string`），发生在有可变性时。上例中 `let s = "right"` 被拓宽为 `string`，故报错；加显式注解 `s2` 则保有窄类型。
>
> 用类型注解可解决，但会阻止非 `"left" | "right"` 的值赋给该变量——这是权衡。

---

## 二、与 Haskell 类似的概念

### 2.1 上下文类型推断

TS 不只在变量声明处推断类型，还会在很多「你没意料到」的地方推断。

**函数式程序员熟悉的部分应用**——官网例子：

```typescript
declare function map<T, U>(f: (t: T) => U, ts: T[]): U[];
let sns = map((n) => n.toString(), [1, 2, 3]);
// T=number（从数组推断），U=string（从回调返回推断），sns: string[]
```

**推断可按任意顺序工作**，但 IntelliSense 只从左到右——所以 TS 更推荐先声明数组：

```typescript
declare function map<T, U>(ts: T[], f: (t: T) => U): U[];
```

**上下文推断还能作用于返回值**：

```typescript
declare function run<T>(thunk: (t: T) => void): T;
let i: { inference: string } = run((o) => {
  o.inference = "INSERT STATE HERE";
});
// o 被上下文推断为 { inference: string }
```

推断链条：① 声明初始化器按声明类型 `{ inference: string }` 上下文推断 → ② 调用返回类型用上下文推断 → ③ 箭头函数参数用上下文推断。而且**输入过程中就生效**（输入 `o.` 就有属性补全）。

> [!note] 别被迷惑
> 这让 TS 的推断看起来像「统一类型推断引擎」，但**它不是**——这只是上下文推断。

### 2.2 类型别名（type）≈ Haskell 的 type

类型别名就是别名。编译器尽量在源码使用处采用别名，但不总成功。

**最接近 Haskell `newtype` 的概念是「带标签的交叉类型」**：

```typescript
type FString = string & { __compileTimeOnly: any };
```

`FString` 像普通 string，但编译器认为它有个并不存在的 `__compileTimeOnly` 属性。于是 `FString` 可赋给 `string`，反之不行。

### 2.3 判别联合 ≈ Haskell 的 data

最接近 `data` 的是「带判别属性的联合」，即判别联合类型（discriminated union）：

```typescript
type Shape =
  | { kind: "circle"; radius: number }
  | { kind: "square"; x: number }
  | { kind: "triangle"; x: number; y: number };

function area(s: Shape) {
  if (s.kind === "circle") {
    return Math.PI * s.radius * s.radius;
  } else if (s.kind === "square") {
    return s.x * s.x;
  } else {
    return (s.x * s.y) / 2;
  }
}
```

> [!tip] 关键点
> 标签/判别符只是每个对象类型里的一个属性，各变体有同名但不同类型的值。仍是普通联合类型（`|` 可省略首项）。用普通 JS 代码即可区分。因为 TS 知道函数**全覆盖**，`area` 返回类型推断为 `number`；若漏掉某变体，则是 `number | undefined`。

**公共属性会出现在任何联合中**，可有效区分多个成员：

```typescript
function height(s: Shape) {
  if (s.kind === "circle") {
    return 2 * s.radius;
  } else {
    // s.kind: "square" | "triangle"
    return s.x;  // 两者都有 x
  }
}
```

### 2.4 类型参数与约束

像多数 C 系语言，TS 需显式声明类型参数（通常用单个大写字母，无强制要求）。可约束为某种类型，类似类型类约束：

```typescript
function liftArray<T>(t: T): Array<T> {
  return [t];
}

function firstish<T extends { length: number }>(t1: T, t2: T): T {
  return t1.length > t2.length ? t1 : t2;
}
```

**TS 常能从调用推断类型参数**，通常不需显式写出。因为是结构类型，类型参数不像名义系统那样必需——它们**只用于传播类型信息**（如约束两参数为同一类型）。

```typescript
// T 只出现一次，没起约束作用 → 没必要
function length<T extends ArrayLike<unknown>, U>(m: T<U>) {}
```

### 2.5 缺失的能力

> [!danger] 没有更高级类型（HKT）
> 下面这段代码不合法：
> ```typescript
> function length<T extends ArrayLike<unknown>, U>(m: T<U>) {}
> //                                               ❌ T 不能接受类型参数
> ```

> [!warning] 无点编程（point-free）很啰嗦
> 大量柯里化 + 函数组合在 JS 中可行但冗长。TS 的类型推断常在无点程序中失败，你最终要指定类型参数而非值参数，结果非常啰嗦——**通常最好避免**。

### 2.6 模块系统

现代 JS 模块语法有点像 Haskell：**任何含 `import` / `export` 的文件都被隐式视为模块**。

```typescript
import { value, Type } from "npm-package";
import { other, Types } from "./local-package";
import * as prefix from "../lib/third-package";

// 导入 CommonJS 模块
import f = require("single-function-package");
```

导出方式：

```typescript
export { f };                    // 导出列表
function f() { return g(); }
function g() {}                  // g 未导出

// 或逐个标记
export function f() { return g(); }
function g() { }
```

后一种更常见，但两种都允许，甚至可在同一文件混用。

### 2.7 readonly 与 const

JS 默认可变，`const` 让**引用**不可变（对象内容仍可变）：

```typescript
const a = [1, 2, 3];
a.push(102); // ✅ 数组内容仍可改
a[0] = 101;  // ✅
```

TS 另外提供：

```typescript
// readonly 修饰符
interface Rx { readonly x: number; }
let rx: Rx = { x: 1 };
rx.x = 12; // ❌

// Readonly<T> 映射类型
interface X { x: number; }
let r: Readonly<X> = { x: 1 };
r.x = 12; // ❌

// ReadonlyArray<T> / readonly T[]
let a: ReadonlyArray<number> = [1, 2, 3];
let b: readonly number[] = [1, 2, 3];
a.push(102); // ❌
b[0] = 101;  // ❌

// const 断言（适用于数组和对象字面量）
let c = [1, 2, 3] as const;
c.push(102); // ❌
c[0] = 101;  // ❌
```

> [!note] 官网提醒
> 这些选项都**不是默认**的，因此在 TS 代码中并未被一致使用。

---

## 📌 核心要点速查

| 概念 | TS 做法 | 对比 Haskell / OOP |
| :--- | :--- | :--- |
| 类型本质 | 值的集合 | 非代数数据类型 |
| 内置类型 | 8 种 JS 类型 + 扩展 | — |
| 渐进类型 | `any`（可传染） | 类似 Dynamic 但更宽松 |
| 结构类型 | 按属性结构兼容 | 非名义、非具象 |
| 联合 | 未标记，可判别 | 非 `data` 判别联合 |
| 单元类型 | 字面量类型 + 拓宽 | — |
| 上下文推断 | 多位置、可递归 | 像统一推断但不是 |
| newtype | 带标签交叉类型 | — |
| data | 判别联合 | 最接近 |
| HKT | 不支持 | 缺失 |
| 不变性 | readonly / Readonly<T> / as const | — |

---

## ⚠️ 常见误区

> [!warning] 误区 1：`[T, T]` 与 `T[]` 无关
> 错。`[T, T]` 是 `T[]` 的子类型，这与 Haskell 元组/列表无关联不同。

> [!warning] 误区 2：TS 联合是标记联合
> 错。TS 联合默认**未标记**，需用判别属性（`kind`）或内置谓词区分。

> [!warning] 误区 3：`let s = "left"` 的类型是 `"left"`
> 错。可变变量会发生**拓宽**，`s` 被拓宽为 `string`；需显式注解 `: "left" | "right"` 才能保持窄类型。

> [!warning] 误区 4：TS 支持更高级类型 / 无点编程很顺畅
> 都错。TS 不支持 HKT；无点编程常因推断失败而啰嗦，通常应避免。

---

## ✏️ 巩固例题（5 道）

> [!note] 说明
> 前 2 题基础、中间 2 题进阶、最后 1 题综合。建议先独立思考，再展开答案。

### 第 1 题（基础）· 类型系统分类

填空：TS 的类型系统是 ______ 的（按属性结构判断兼容）、______ 的（运行时不保留类型）、并且把类型看作 ______。

<details>
<summary>查看答案与解析</summary>

**答案：结构化（structural）、可擦除（erased）、值的集合（sets of values）。**

解析：这三点是对抗 Haskell/ML 背景读者旧心智模型的核心：不看声明看结构、编译后类型消失、类型是集合而非代数数据类型。
</details>

### 第 2 题（基础）· 拓宽现象

```typescript
let dir = "left";
// dir 的类型是？
```

<details>
<summary>查看答案与解析</summary>

**答案：`string`**

解析：因为 `dir` 是可变变量，TS 会把字面量类型 `"left"` **拓宽**为 `string`。若要保持窄类型，需写 `let dir: "left" | "right" = "left";` 或用 `const dir = "left";`。
</details>

### 第 3 题（进阶）· 判别联合

补全 `area` 函数，并说明为什么漏掉一个分支后返回类型会变化。

```typescript
type Shape =
  | { kind: "circle"; radius: number }
  | { kind: "square"; x: number };
function area(s: Shape): number { /* 补全 */ }
```

<details>
<summary>参考答案</summary>

```typescript
function area(s: Shape): number {
  if (s.kind === "circle") return Math.PI * s.radius * s.radius;
  return s.x * s.x; // square
}
```
解析：`kind` 是判别属性。TS 检查函数是否**全覆盖**所有变体；全覆盖时返回类型为 `number`。若漏掉一个分支（如只处理 circle 直接返回，square 落到 undefined），返回类型会变成 `number | undefined`。这正是 TS 「穷尽性检查」的价值。
</details>

### 第 4 题（进阶）· 上下文推断

为什么官网建议把数组参数放在函数签名的前面（`(ts, f)` 而非 `(f, ts)`）？

```typescript
declare function map<T, U>(ts: T[], f: (t: T) => U): U[];
let sns = map((n) => n.toString(), [1, 2, 3]);
```

<details>
<summary>参考答案</summary>

**答案：因为 IntelliSense / 类型推断按从左到右工作。**

解析：虽然 TS 的类型推断本身可按任意顺序工作，但编辑器的智能提示只从左到右。把 `ts: T[]` 放前面，TS 先看到 `[1,2,3]` 推断出 `T=number`，再处理回调 `(n) => n.toString()` 时就知道 `n: number`，从而正确推断 `U=string` 并提供补全。若 `f` 在前，`n` 的类型尚未确定，补全体验会变差。
</details>

### 第 5 题（综合）· 融会贯通

一名 Haskell 程序员抱怨：「TS 没有 HKT，还不能无点编程，类型系统太弱了。」请结合本篇内容回应，至少涵盖 4 点，并解释「为什么 TS 类型系统是现在这个样子」。

<details>
<summary>参考答案</summary>

**回应要点：**

1. **定位不同**：TS 类型系统不是为了类型理论纯粹性设计的，而是**为了给 JavaScript 代码建模**——这决定了它必须兼容 JS 的动态、可变、渐进特性。
2. **有强大的一面**：上下文类型推断、判别联合、类型别名、`Readonly<T>` 映射类型等能力很实用，日常工程足够。
3. **HKT 缺失是取舍**：TS 不支持更高级类型，确实限制了某些抽象，但换来了更简单、更易推断的模型。
4. **无点编程不建议**：柯里化 + 组合在 TS 里因推断失败而啰嗦，官方建议避免，用普通 lambda 更清晰。
5. **集合视角更直观**：把类型看作集合，联合/交叉/判别联合都变得自然，这是与 Haskell 代数数据类型不同的另一套但有效的思维模型。

**为什么是这样：** TS 的演化史是「先给微软的 OOP 程序加类型 → 转向为本地 JS 开发者建模」。JS 的动态性迫使 TS 采用渐进（any）、结构、可擦除的设计，最终形成「强大、有趣、略显混乱」的现状——这是兼容现实世界的代价。
</details>

---

> [!success] 完成本篇！
> 「立即开始」5 篇到此结束。接下来可进入 [[00-TypeScript手册导航|总导航]] 选择方向，或直接阅读 [[05-5分钟了解TypeScript工具|附：5 分钟了解 TypeScript 工具]]。
