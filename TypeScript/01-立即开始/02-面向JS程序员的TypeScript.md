---
title: "02 · 面向 JS 程序员的 TypeScript"
aliases:
  - TypeScript in 5 Minutes
  - 5 分钟了解 TypeScript
tags:
  - TypeScript
  - 立即开始
  - 入门
  - 类型系统
source: https://ts.nodejs.cn/docs/handbook/typescript-in-5-minutes.html
category: 立即开始
order: 2
---

# 02 · 面向 JS 程序员的 TypeScript

> [!abstract] 一句话概括
> 如果你已经会写 JavaScript，那么 TypeScript 的核心只有一句话：**它给你现有的 JS 加了一层类型系统**。这层类型能通过「推断」自动生成，也能用 `interface`、`type` 显式声明，还能用联合与泛型组合出复杂类型——而这一切的底层，是一种「只看形状」的结构类型系统。

> [!info] 本篇定位
> 官方「5 分钟上手」系列，面向**已有 JavaScript 经验**的开发者。它不追求体系完整，而是快速展示 TS 类型系统的四大支柱：**类型推断 → 定义类型 → 组合类型 → 结构类型系统**。

---

## 🗺️ 本篇知识地图

```mermaid
flowchart TD
    A["TS = JS + 类型系统"] --> B["① 类型推断<br/>不写注解也能懂"]
    A --> C["② 定义类型<br/>interface / type"]
    A --> D["③ 组合类型<br/>联合 | 泛型"]
    A --> E["④ 结构类型系统<br/>只看'形状'"]
    B --> B1["let helloWorld = 'Hello'<br/>→ 推断为 string"]
    C --> C1["interface User<br/>{ name: string; id: number }"]
    D --> D1["string | number<br/>Array&lt;T&gt;"]
    E --> E1["同形状即同类型<br/>字段子集也能匹配"]
```

---

## 一、类型推断：TS 已经在偷偷帮你写代码

TypeScript 理解 JavaScript，很多情况下会**自动推断出类型**，你根本不用写注解。

官网的第一个例子：

```typescript
let helloWorld = "Hello World";
// TS 自动推断 helloWorld 的类型是 string
```

你没写 `: string`，但 TS 知道它是 `string`。这是因为：**创建变量并赋值时，TS 会把那个值的类型作为变量的类型**。

> [!tip] 解读
> 这就是「类型系统不需要额外字符」的含义。TS 靠理解 JS 的运行时行为来构建类型系统，所以能推断。你可能已经在 VS Code 里体验过——**VS Code 的 JS 自动补全，底层就是 TypeScript 驱动的**。

---

## 二、定义类型：用 interface 描述对象的形状

有些设计模式（比如动态编程）会让类型难以自动推断。这时你需要告诉 TS「类型应该是什么」。

### 2.1 从推断到显式声明

官网用一个 `User` 对象层层递进：

**第 1 步：JS 写法，TS 自动推断**

```typescript
const user = {
  name: "Hayes",
  id: 0,
};
// TS 推断：{ name: string; id: number }
```

**第 2 步：用 `interface` 明确描述形状**

```typescript
interface User {
  name: string;
  id: number;
}
```

**第 3 步：用 `: TypeName` 语法让对象符合接口**

```typescript
const user: User = {
  name: "Hayes",
  id: 0,
};
```

**第 4 步：形状不匹配就报错**

```typescript
const user: User = {
  username: "Hayes", // ❌ 报错：少了 name，多了 username
  id: 0,
};
```

> [!note] 术语
> 在变量声明后写 `: User`，叫**类型注解**（type annotation）。它是你给 TS 下的「契约」。

### 2.2 interface 与 class 强强联合

因为 JS 支持类和 OOP，TS 也支持。接口可以和类搭配：

```typescript
interface User {
  name: string;
  id: number;
}

class UserAccount {
  name: string;
  id: number;

  constructor(name: string, id: number) {
    this.name = name;
    this.id = id;
  }
}

// 类实例满足接口 → 可以直接赋值给 User 类型
const user: User = new UserAccount("Murphy", 1);
```

### 2.3 接口也能标注函数

```typescript
function deleteUser(user: User) {
  // ...
}

function getAdminUser(): User {
  // ...
  return { name: "Admin", id: 0 };
}
```

> [!tip] interface 还是 type？
> 官网建议：**优先用 `interface`，需要特殊功能时再用 `type`**（比如联合类型、映射类型）。两者的区别会在后续「类型声明」章节深入。

### 2.4 TS 扩展的原始类型

JS 已有的原始类型：`boolean`、`bigint`、`null`、`number`、`string`、`symbol`、`undefined`。

TS 额外扩展了几个：

| 类型 | 含义 |
| :--- | :--- |
| `any` | 允许任何类型（逃生舱，尽量少用） |
| `unknown` | 使用前必须先声明类型（更安全的 any） |
| `never` | 不可能发生的值的类型 |
| `void` | 函数不返回值（返回 `undefined`） |

---

## 三、组合类型：把简单类型拼成复杂类型

TS 提供两种主流的组合方式：**联合类型**和**泛型**。

### 3.1 联合类型：一个值可以是几种类型之一

官网例子——把 `boolean` 描述成 `true | false`：

```typescript
type MyBool = true | false;
// 把鼠标悬停在 MyBool 上，TS 会显示它就是 boolean
```

> [!note] 结构类型系统的小彩蛋
> `MyBool` 被归类为 `boolean`，这是结构类型系统的特性（后面会讲）。

联合类型最常见的用途：**描述一组允许的字面量值**。

```typescript
type WindowStates = "open" | "closed" | "minimized";
type LockStates = "locked" | "unlocked";
type PositiveOddNumbersUnderTen = 1 | 3 | 5 | 7 | 9;
```

联合也提供了「分情况处理」的能力：

```typescript
function getLength(obj: string | string[]) {
  return obj.length;
  // string 有 length，string[] 也有 length → 都合法
}
```

### 3.2 用 `typeof` 收窄联合类型

当你不知道变量具体是哪种类型时，用 `typeof` 判断。官网的对照表：

| 类型 | 判断谓词 |
| :--- | :--- |
| 字符串 | `typeof s === "string"` |
| 数字 | `typeof n === "number"` |
| 布尔值 | `typeof b === "boolean"` |
| 未定义 | `typeof undefined === "undefined"` |
| 函数 | `typeof f === "function"` |
| 数组 | `Array.isArray(a)` |

官网例子——根据传入的是字符串还是数组，返回不同结果：

```typescript
function wrapInArray(obj: string | string[]) {
  if (typeof obj === "string") {
    return [obj];   // 这一分支里，obj 被"收窄"为 string
  }
  return obj;        // 这一分支里，obj 是 string[]
}
```

> [!example] 收窄（narrowing）
> `typeof` 判断让 TS 在特定分支里「收窄」了变量类型。这是 TS 最实用的能力之一，后续「类型缩小」章节会系统展开。

### 3.3 泛型：给类型提供「变量」

泛型为类型提供变量。官网用数组举例：

- 没有泛型：数组可以装任何东西；
- 有泛型：能描述数组**装的是什么**。

```typescript
type StringArray = Array<string>;
type NumberArray = Array<number>;
type ObjectWithNameArray = Array<{ name: string }>;
```

你也能声明自己的泛型类型：

```typescript
interface Backpack<Type> {
  add: (obj: Type) => void;
  get: () => Type;
}

// 告诉 TS：存在一个叫 backpack 的常量，是 Backpack<string>
declare const backpack: Backpack<string>;

const object = backpack.get();  // object 是 string
backpack.add(23);               // ❌ 报错：不能往 Backpack<string> 里放 number
```

---

## 四、结构类型系统：只看「形状」

这是 TS 的核心原则之一：类型检查关注的是**值所具有的形状**，也叫「结构化类型」（structural typing）。

> [!abstract] 核心思想
> 在结构类型系统中，**两个对象只要有相同的形状，就被认为是同一类型**——不管它们是不是用同一个 `interface` 声明的。

官网例子：

```typescript
interface Point {
  x: number;
  y: number;
}

function logPoint(p: Point) {
  console.log(`${p.x}, ${p.y}`);
}

// point 从未声明为 Point 类型，但结构相同 → 通过
const point = { x: 12, y: 26 };
logPoint(point); // logs "12, 26"
```

**形状匹配只需要匹配字段的一个子集**——多出来的字段不影响：

```typescript
const point3 = { x: 12, y: 26, z: 89 };
logPoint(point3); // ✅ 通过，logs "12, 26"

const rect = { x: 33, y: 3, width: 30, height: 80 };
logPoint(rect); // ✅ 通过，logs "33, 3"

const color = { hex: "#187ABF" };
logPoint(color); // ❌ 报错：缺少 x 和 y
```

**类和对象的「形状」兼容，没有区别**：

```typescript
class VirtualPoint {
  x: number;
  y: number;
  constructor(x: number, y: number) {
    this.x = x;
    this.y = y;
  }
}

const newVPoint = new VirtualPoint(13, 56);
logPoint(newVPoint); // ✅ 通过，logs "13, 56"
```

```mermaid
flowchart LR
    A["接口 Point<br/>要求 { x, y }"] --> B{"形状匹配?"}
    C["{ x, y, z }"] --> B
    D["{ x, y, width... }"] --> B
    E["class VirtualPoint<br/>有 x, y"] --> B
    F["{ hex }"] --> B
    B -->|有 x,y 且为 number| G["✅ 通过"]
    B -->|缺少 x,y| H["❌ 报错"]
```

> [!important] 一句话记住
> TS 不关心「你是谁声明的」，只关心「你长得像不像」。**有全部必需字段 → 匹配；实现细节不重要。**

---

## 📌 核心要点速查

| 支柱 | 关键词 | 官网例子 |
| :--- | :--- | :--- |
| 类型推断 | 赋值即定型 | `let helloWorld = "..."` → string |
| 定义类型 | interface 描述形状 | `interface User` |
| 类型注解 | `: TypeName` | `const user: User` |
| 扩展类型 | any / unknown / never / void | — |
| 联合类型 | 字面量集合 | `"open" \| "closed"` |
| typeof 收窄 | 分情况处理 | `wrapInArray` |
| 泛型 | 类型变量 | `Array<T>`、`Backpack<Type>` |
| 结构类型 | 形状匹配 | `logPoint(point)` |

---

## ⚠️ 常见误区

> [!warning] 误区 1：`type MyBool = true | false` 是新类型
> 不是。TS 会把它归类为 `boolean`。这是结构类型系统的体现。

> [!warning] 误区 2：联合类型里的变量在所有分支类型都一样
> 不对。用 `typeof` 等判断后，变量会在分支中「收窄」为具体类型。

> [!warning] 误区 3：对象必须精确匹配接口字段
> 错。结构类型只要求「包含接口所需的字段」，多出来的字段不影响匹配。

> [!warning] 误区 4：interface 和 type 随便用没区别
> 日常可优先 `interface`；但联合、映射等场景必须用 `type`。官网明确建议「先 interface，需要时再 type」。

---

## ✏️ 巩固例题（5 道）

> [!note] 说明
> 前 2 题基础、中间 2 题进阶、最后 1 题综合。建议先独立思考，再展开答案。

### 第 1 题（基础）· 类型推断

不写任何类型注解，`let score = 100;` 中 `score` 的类型是什么？

<details>
<summary>查看答案与解析</summary>

**答案：`number`**

解析：TS 会根据赋值推断类型。给变量赋数字字面量 `100`，推断为 `number`（而非字面量类型 `100`，因为变量是可变的）。
</details>

### 第 2 题（基础）· 类型注解

下列代码是否会报错？为什么？

```typescript
interface Product {
  id: number;
  name: string;
}
const p: Product = { id: 1, name: "Pen", price: 9.9 };
```

<details>
<summary>查看答案与解析</summary>

**答案：取决于写法。**

- 如果像上面这样**直接把对象字面量赋给带注解的变量**，会报「对象字面量只能指定已知属性，'price' 不存在」——这是字面量的** excess property check（多余属性检查）**。
- 但如果先赋给一个中间变量再传入，结构类型系统允许「多字段」通过：
  ```typescript
  const tmp = { id: 1, name: "Pen", price: 9.9 };
  const p: Product = tmp; // ✅ 通过
  ```
解析：本题揭示了结构类型系统「子集匹配」与字面量「多余属性检查」的细微差别，是面试高频点。
</details>

### 第 3 题（进阶）· 联合与收窄

补全下面的函数，让它对字符串返回长度，对数组返回元素个数：

```typescript
function size(x: string | string[]): number {
  // 你的代码
}
```

<details>
<summary>参考答案</summary>

```typescript
function size(x: string | string[]): number {
  if (typeof x === "string") {
    return x.length;   // x 收窄为 string
  }
  return x.length;     // x 收窄为 string[]，length 是元素个数
}
```
解析：两者都有 `length`，但语义不同。用 `typeof` 收窄后，TS 在每个分支里都能正确理解 `x` 的具体类型。也可以用 `Array.isArray(x)` 判断数组。
</details>

### 第 4 题（进阶）· 泛型

下面哪个类型能正确描述「一个装着字符串数组的函数返回值的数组」？并解释 `Backpack<string>` 中 `string` 的作用。

<details>
<summary>参考答案</summary>

**答案：** `Array<string[]>` 或 `string[][]`，表示「数组的数组，内层是字符串数组」。

`Backpack<string>` 中的 `string` 是**类型参数**（泛型实参），它把 `Backpack` 这个通用容器「实例化」为专门装 string 的版本：`add` 只能放 string，`get` 取出的一定是 string。泛型的作用就是**在复用结构的同时保留类型信息**。
</details>

### 第 5 题（综合）· 融会贯通

同事写了一段代码，说「TS 的 interface 太麻烦，我用 any 就行了」。请结合本篇内容回答：

1. 用 `any` 替代 `interface User` 会失去哪些能力？
2. 为什么说 `unknown` 比 `any` 更安全？
3. 结构类型系统如何让「不用写 implements 也能匹配接口」成为可能？

<details>
<summary>参考答案</summary>

**1. 失去的能力：**
- 类型检查：`any` 会关闭该位置的类型检查，`user.nmae` 这类拼写错误不再被发现；
- 编辑器智能提示：失去属性补全；
- 契约文档化：`interface` 本身就是「对象该长什么样」的文档，`any` 让代码失去自描述性；
- 重构安全：`any` 让 IDE 无法安全重命名/重构。

**2. unknown 更安全：** `any` 可以随意使用（想干什么都行）；`unknown` 是「顶类型」，使用前**必须先收窄/断言**出具体类型才能操作，强制你做类型检查，因此更安全。

**3. 结构类型系统：** TS 判断类型兼容只看「形状」——只要对象包含接口要求的全部字段且类型匹配，就认为它符合接口，无需显式 `implements`。官网的 `logPoint(point)` 例子里，`point` 从未声明为 `Point`，但因结构相同而通过。
</details>

---

> [!success] 完成本篇！
> 下一篇推荐阅读 [[03-面向Java和C#程序员的TypeScript|03 · 面向 Java/C# 程序员的 TypeScript]]，从「名义类型 → 结构类型」的视角转换入手，避开 OOP 程序员转 TS 的常见陷阱。
