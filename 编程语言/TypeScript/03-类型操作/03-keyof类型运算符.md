---
title: "03 · keyof 类型运算符"
aliases:
  - keyof Type Operator
  - 键名联合运算符
tags:
  - TypeScript
  - 类型操作
  - keyof
  - 联合类型
source: https://ts.nodejs.cn/docs/handbook/2/keyof-types.html
category: 类型操作
order: 03
---

# 03 · keyof 类型运算符

> [!abstract] 一句话概括
> `keyof` 把一个对象类型"拆"成它所有属性名组成的**字面量联合类型**：`keyof Point` 就是 `"x" | "y"`。它把"随便传个字符串"变成"只能传这几个键"，是 [[02-泛型|泛型约束]]、[[05-索引访问类型|索引访问类型]] 和映射类型共同依赖的基础零件。

> [!info] 本篇定位
> 官网本页很短，但 `keyof` 是「类型操作」分类里出镜率最高的操作符之一。本篇面向想搞懂"为什么键名能有类型检查"的读者，并把官网一句带过的"与映射类型结合"展开讲透。前置知识：[[01-从类型创建类型|从类型创建类型]]、[[02-泛型|泛型]]。

---

## 🗺️ 本篇知识地图

```mermaid
flowchart TD
    A["keyof T"] --> B["普通对象<br/>键的字面量联合"]
    A --> C["索引签名<br/>string / number"]
    A --> D["和泛型配合<br/>K extends keyof T"]
    A --> E["和索引访问配合<br/>T[keyof T]"]
    A --> F["和映射类型配合<br/>[K in keyof T]"]
    B --> G["key: 'x' | 'y'<br/>拼错的键直接报错"]
    D --> H["类型安全的 get/set"]
    E --> I["取出所有属性值的联合"]
    F --> J["批量改造属性<br/>可选 / 只读"]
```

---

## 一、基本用法

官网给出的定义很精炼：**`keyof` 接受一个对象类型，并生成其键的字符串或数字字面量联合类型**。

官网例题（verbatim）：

```typescript
type Point = { x: number; y: number };
type P = keyof Point;
```

> [!tip] 解读
> `P` 和 `type P = "x" | "y"` 是**完全相同的类型**。注意产物不是 `string`，而是两个具体的字符串字面量。这点差别就是"能不能检查拼写错误"的分水岭：
>
> ```typescript
> let k: keyof Point = "x";   // ✅
> k = "y";                    // ✅
> k = "z";                    // ❌ 报错："z" 不在 "x" | "y" 中
> ```

### 1.1 直觉类比

把 `Point` 想成一张登记表，`keyof` 就是把"表头"念出来：`x`、`y`。它不关心表里填的是什么（值类型），只关心**有哪些列**（键）。

| 输入类型 | `keyof` 的结果 | 说明 |
| :--- | :--- | :--- |
| `{ x: number; y: number }` | `"x" \| "y"` | 键的字面量联合 |
| `{ id: number; name?: string }` | `"id" \| "name"` | 可选属性的键同样在列 |
| `{ [k: string]: boolean }` | `string \| number` | 字符串索引签名，见下一节 |
| `{ [n: number]: unknown }` | `number` | 数字索引签名 |
| `{ 0: string; 1: string }` | `0 \| 1` | 数字字面量键保留为数字 |

> [!important] 关键结论
> `keyof` 的结果**跟随类型自动更新**。给 `Point` 加一个 `z` 字段，`keyof Point` 立刻变成 `"x" | "y" | "z"`，所有用到它的地方同步生效——这正是"从类型创建类型"的核心收益。

---

## 二、索引签名下的 keyof

官网紧接着讲特殊情况：如果类型有 `string` 或 `number` 索引签名，`keyof` 直接返回这些类型。

官网例题（verbatim）：

```typescript
type Arrayish = { [n: number]: unknown };
type A = keyof Arrayish;

type Mapish = { [k: string]: boolean };
type M = keyof Mapish;
```

`A` 是 `number`，`M` 是 `string | number`。

> [!tip] 解读
> 为什么 `M` 不只是 `string`？官网给出了关键原因：**JavaScript 对象的键总会被强制转换为字符串**，所以 `obj[0]` 和 `obj["0"]` 完全等价。既然数字键也是合法的字符串键，`keyof` 就必须把 `number` 也包含进来，否则 `Mapish[0]` 这样的访问无法被类型系统描述。

```mermaid
flowchart LR
    A["obj[0]"] --> C["JS 键强制转字符串"]
    B["obj['0']"] --> C
    C --> D["两者等价"]
    D --> E["keyof Mapish = string | number"]
```

### 2.1 一个容易踩的坑

```typescript
type Mapish = { [k: string]: boolean };
type M = keyof Mapish; // string | number

const m: M = 0;        // ✅ number 合法
const n: M = "age";    // ✅ string 合法
```

但换成普通对象就完全不同：

```typescript
type Point = { x: number; y: number };
const bad: keyof Point = 0; // ❌ 报错：0 不在 "x" | "y" 中
```

> [!important] 关键结论
> 有字符串索引签名 → `keyof` 退化为宽泛的 `string | number`（检查力变弱）；没有索引签名 → `keyof` 是精确的字面量联合（检查力强）。这也是给类型加索引签名会让类型"变松"的原因之一。

---

## 三、为什么需要字面量联合

读者可能会问：直接写 `key: string` 不行吗？看一个对比：

```typescript
type Point = { x: number; y: number };

// 写法 A：宽松
function getA(p: Point, key: string) {
  return p[key as keyof Point]; // 不得不断言，因为 TS 不知道 key 合法
}

// 写法 B：精确
function getB(p: Point, key: keyof Point) {
  return p[key]; // ✅ 直接安全访问
}

getB({ x: 1, y: 2 }, "z"); // ❌ 报错，把 bug 挡在编译期
```

JS 里拼错键名得到 `undefined`，往往要到运行时才发现；`keyof` 让这类错误在写代码时就暴露。

### 3.1 与 `Object.keys` 的对应关系

JS 里 `Object.keys(obj)` 返回字符串数组，TS 里可以把它和 `keyof` 对齐：

```typescript
function keysOf<T extends object>(obj: T): (keyof T)[] {
  return Object.keys(obj) as (keyof T)[];
}

const keys = keysOf({ x: 1, y: 2 }); // ("x" | "y")[]
```

> [!tip] 解读
> `Object.keys` 的类型声明只返回 `string[]`，无法自动推断成字面量联合，所以这里需要一次断言。这是"运行时 API → 类型世界"的边界，也是很多库都会封装 `keysOf` 工具函数的原因。

---

## 四、与泛型约束配合

官网在 [[02-泛型|泛型]] 一章里给出了 `keyof` 最经典的用法——让第二个类型参数受第一个参数的键约束：

```typescript
function getProperty<Type, Key extends keyof Type>(obj: Type, key: Key) {
  return obj[key];
}

let x = { a: 1, b: 2, c: 3, d: 4 };

getProperty(x, "a");
getProperty(x, "m");
```

逐层拆解：

1. `Type` 是传入对象的类型；
2. `keyof Type` 得到它的键联合（如 `"a" | "b" | "c" | "d"`）；
3. `Key extends keyof Type` 要求 `Key` 必须是这个联合的成员；
4. 于是 `obj[key]` 的索引访问是安全的，返回值类型也被正确推断。

> [!important] 关键结论
> `K extends keyof T` 是 TS 里"类型安全的属性访问器"的标准写法。它和 [[05-索引访问类型|索引访问类型]] 的 `T[K]` 是一对搭档：前者管**键合法**，后者管**值类型精确**。

### 4.1 加一层映射

如果还想让返回值也是精确类型，用 `T[K]`：

```typescript
function get<T, K extends keyof T>(obj: T, key: K): T[K] {
  return obj[key];
}

const user = { name: "Ada", age: 36 };
const name = get(user, "name"); // string，而不是 string | number
```

注意 `T[K]` 依赖 `K` 的具体值：`get(user, "name")` 时 `K` 是 `"name"`，所以返回 `string`；如果写成 `T[keyof T]`，返回的是 `string | number` —— 联合被"抹平"了。

---

## 五、与映射类型配合

官网最后一句提醒：**`keyof` 与映射类型结合尤其有用**。这里把这句展开。

映射类型的写法是 `[K in keyof T]`，含义是"遍历 `T` 的每一个键"：

```typescript
// 把所有属性变成可选
type Optional<T> = {
  [K in keyof T]?: T[K];
};

type User = { name: string; age: number };
type PartialUser = Optional<User>;
// { name?: string; age?: number }
```

再比如保留类型、加只读：

```typescript
type ReadonlyAll<T> = {
  readonly [K in keyof T]: T[K];
};
```

> [!tip] 解读
> 这里 `keyof T` 提供"要遍历哪些键"，`T[K]` 提供"每个键原本的类型"。没有 `keyof`，映射类型就失去了遍历的起点。这也解释了官网为什么把 `keyof` 放在「类型操作」分类的前半部分——它是后面映射类型的地基。

```mermaid
flowchart TD
    A["T = { name: string; age: number }"] --> B["keyof T = 'name' | 'age'"]
    B --> C["K in keyof T<br/>逐个遍历"]
    C --> D["T[K] 取原类型"]
    D --> E["加 ? → 可选"]
    D --> F["加 readonly → 只读"]
    E --> G["新类型自动生成"]
    F --> G
```

---

## 六、keyof 与 typeof 的字符串键

`keyof` 的输入必须是**类型**。当我们手上只有值时，需要先用 [[04-typeof类型运算符|typeof]] 把值搬进类型世界：

```typescript
const config = { host: "localhost", port: 8080 } as const;
type Config = typeof config;
type ConfigKey = keyof Config; // "host" | "port"

function read(key: ConfigKey) {
  return config[key];
}
```

### 6.1 为什么加 `as const`

不加 `as const` 时，`config.host` 被推断为 `string`、`port` 为 `number`；加了之后变成字面量 `"localhost"` 和 `8080`。但对 `keyof` 来说两者一样——**键的集合不受 `as const` 影响**，受影响的是值的类型。

> [!important] 关键结论
> `typeof` + `keyof` 是"从常量对象自动提取合法键名"的标准配方。改了 `config` 的字段，`ConfigKey` 自动更新，无需手工维护键名联合。

---

## 📌 核心要点速查

| 要点 | 一句话 | 例子 |
| :--- | :--- | :--- |
| 基本语义 | 取对象类型的键组成字面量联合 | `keyof Point` → `"x" \| "y"` |
| 不是 `string` | 是精确的字面量联合 | 拼错的键直接报错 |
| 索引签名 | 字符串索引 → `string \| number` | `keyof Mapish` |
| 数字索引 | 返回 `number` | `keyof Arrayish` |
| 自动跟随 | 原类型加字段，结果自动更新 | 改 `Point` 即可 |
| 泛型约束 | `K extends keyof T` | `getProperty` |
| 索引搭档 | `T[K]` 保留精确值类型 | `get(user,"name")` → `string` |
| 映射地基 | `[K in keyof T]` 遍历每个键 | `Optional<T>` |
| 从值取键 | `keyof typeof obj` | 配置对象的合法键 |

---

## ⚠️ 常见误区

> [!warning] 误区 1：`keyof Point` 的结果是 `string`
> 错。是 `"x" | "y"` 这样的**字面量联合**。只有带字符串索引签名时才退化成 `string | number`。

> [!warning] 误区 2：`keyof` 能取到值类型
> 不能。`keyof` 只关心键；想要值的类型，用 [[05-索引访问类型|索引访问类型]] `T[keyof T]`。两者常组合使用。

> [!warning] 误区 3：`keyof` 一个联合类型是各成员键的并集
> 不完全是。`keyof (A | B)` 取的是联合成员**共有**的键（交集），这是 TS 的规则——只有所有成员都有的键才是安全可访问的。需要并集时，用映射类型的分布式行为处理。

> [!warning] 误区 4：`Object.keys(obj)` 天然返回 `(keyof typeof obj)[]`
> 错。JS 的 `Object.keys` 只返回 `string[]`，需要断言或使用工具函数封装，见本文 3.1 节。

---

## ✏️ 巩固例题（5 道）

> [!note] 说明
> 前 2 题基础、中间 2 题进阶、最后 1 题综合。建议先独立思考，再展开答案。

### 第 1 题 · 基础结果

写出 `type K = keyof { id: number; title: string }` 的结果，并说明它和 `string` 的区别。

> [!quote]- 答案与解析
> **答案：`K = "id" | "title"`。**
>
> 解析：它是这两个字符串字面量的联合，只能取这两个值。`string` 则允许任何字符串，包括拼错的 `"titel"`。`keyof` 的精确性正是类型检查的基础。

### 第 2 题 · 索引签名

`type M = keyof { [k: string]: number }` 的结果是什么？为什么包含 `number`？

> [!quote]- 答案与解析
> **答案：`string | number`。**
>
> 解析：官网原文解释——JavaScript 对象的键总会被强制转换为字符串，`obj[0]` 与 `obj["0"]` 相同。因此数字键合法，`keyof` 必须包含 `number`。对比 `{ [n: number]: unknown }` 的 `keyof` 只有 `number`。

### 第 3 题 · 泛型约束

为什么下面的 `getProperty(x, "m")` 会报错？

```typescript
function getProperty<Type, Key extends keyof Type>(obj: Type, key: Key) {
  return obj[key];
}
const x = { a: 1, b: 2 };
getProperty(x, "m");
```

> [!quote]- 答案与解析
> **答案：因为 `"m"` 不是 `keyof Type`（`"a" | "b"`）的成员。**
>
> 解析：`Key extends keyof Type` 把 `Key` 限制为对象实际拥有的键，这是官网在泛型章节给出的原例。它把"属性名拼错"从运行时的 `undefined` 变成编译期错误。

### 第 4 题 · 索引访问组合

不写新接口，从 `type User = { name: string; age: number; active: boolean }` 推导出 `string | number`。

> [!quote]- 答案与解析
> **答案：`type Value = User["name" | "age"]`，或 `User[keyof User]` 得到三者全体的联合。**
>
> 解析：`keyof User` 是 `"name" | "age" | "active"`；把它放进索引访问 `User[keyof User]` 得到 `string | number | boolean`。若只要前两个，用 `User["name" | "age"]`。这展示了 `keyof` 与 [[05-索引访问类型|索引访问类型]] 的串联。

### 第 5 题 · 融会贯通

要写一个通用的 `update(obj, key, value)`：① 键必须存在；② `value` 的类型必须和该键对应的属性类型一致；③ 从值对象 `const state = { count: 0, label: "x" } as const` 自动获得合法键。请给出实现并解释每处用到的技术。

> [!quote]- 答案与解析
> ```typescript
> function update<T, K extends keyof T>(obj: T, key: K, value: T[K]): T {
>   obj[key] = value;
>   return obj;
> }
>
> const state = { count: 0, label: "x" } as const;
> type State = typeof state;                 // typeof 搬类型
> type Key = keyof State;                     // "count" | "label"
>
> // 注意 state 是 as const，属性只读，实际更新需可变副本
> const mutable = { ...state };
> update(mutable, "count", 5);   // ✅ value 必须是 number
> update(mutable, "count", "5"); // ❌ 报错：类型不匹配
> update(mutable, "other", 1);   // ❌ 报错：键不存在
> ```
> 要点：
> - `K extends keyof T` 保证键合法（本篇第三节）；
> - `T[K]` 让 `value` 类型跟随具体键精确变化（[[05-索引访问类型|索引访问类型]]）；
> - `typeof state` + `keyof` 从常量值自动推导键集合（第六节）；
> - 若用 `string` 作键类型，以上两种错误都无法在编译期发现。

---

> [!success] 完成本篇！
> 下一篇推荐阅读 [[04-typeof类型运算符|04 · typeof 类型运算符]]，学习如何把"值世界"里的变量搬进"类型世界"——`keyof typeof` 这组合拳的另一半。
