---
title: "04 · typeof 类型运算符"
aliases:
  - typeof Type Operator
  - 类型查询运算符
tags:
  - TypeScript
  - 类型操作
  - typeof
  - 类型查询
source: https://ts.nodejs.cn/docs/handbook/2/typeof-types.html
category: 类型操作
order: 04
---

# 04 · typeof 类型运算符

> [!abstract] 一句话概括
> JS 里的 `typeof` 在**表达式**中返回一个字符串；TS 又加了一个在**类型**环境中使用的 `typeof`，它把"某个值的类型"搬进类型世界。这样你就不必重复手写对象的形状——写一次值，类型自动跟着来。

> [!info] 本篇定位
> 本篇讲的是连接"值世界"和"类型世界"的桥。官网原文很短，但它解释了 TS 里一个根本问题：**值和类型不是一回事**。理解这一点，`ReturnType<typeof f>` 这类写法才不会觉得别扭。相关笔记：[[01-从类型创建类型|从类型创建类型]]、[[03-keyof类型运算符|keyof 运算符]]、[[05-索引访问类型|索引访问类型]]。

---

## 🗺️ 本篇知识地图

```mermaid
flowchart TD
    A["typeof 的两个身份"] --> B["JS 表达式 typeof<br/>返回字符串"]
    A --> C["TS 类型 typeof<br/>返回类型"]
    C --> D["引用变量类型<br/>let n: typeof s"]
    C --> E["配合工具类型<br/>ReturnType&lt;typeof f&gt;"]
    C --> F["配合 keyof<br/>keyof typeof obj"]
    C --> G["配合索引访问<br/>typeof arr[number]"]
    H["限制"] --> I["只能用于标识符<br/>或属性访问"]
    I --> J["避免'以为会执行'的困惑"]
```

---

## 一、同一个词，两个身份

JavaScript 早就有 `typeof`，它是一个表达式运算符，运行时返回描述类型的字符串。官网例题（verbatim）：

```typescript
// Prints "string"
console.log(typeof "Hello world");
```

TypeScript 增加了一个 `typeof`，可以在**类型环境**中使用，用来引用某个变量或属性的类型。官网例题（verbatim）：

```typescript
let s = "hello";
let n: typeof s;
```

`n` 的类型就是 `s` 的类型 `string`。

> [!tip] 解读
> 区分两个身份只看位置：
> - 出现在**表达式**位置（`console.log(...)`、赋值右边）→ JS 的 `typeof`，结果是字符串 `"string"`；
> - 出现在**类型**位置（`:` 后面、泛型尖括号里、类型别名右边）→ TS 的 `typeof`，结果是类型。
>
> 官网第一句说"对基本类型不是很有用"——`let n: typeof s` 与 `let n: string` 没差别。真正发挥威力，是和别的类型操作符组合的时候。

| 写法 | 环境 | 结果 | 举例 |
| :--- | :--- | :--- | :--- |
| `typeof "hi"` | 表达式 | 字符串 `"string"` | `console.log` 打印 |
| `let n: typeof s` | 类型 | 类型 `string` | 变量注解 |
| `ReturnType<typeof f>` | 类型 | 函数返回值类型 | 工具类型参数 |
| `keyof typeof obj` | 类型 | 对象键的联合 | 取合法键名 |

---

## 二、值和类型不是一回事

这是本篇最核心的观念。官网说得直接：**values 和 types 并不是同一回事**。

```mermaid
flowchart LR
    subgraph V["值世界 value space"]
        A["const config = {...}"]
        B["function f() { ... }"]
        C["let s = 'hello'"]
    end
    subgraph T["类型世界 type space"]
        D["type Config = ..."]
        E["type F = ..."]
        F["type S = string"]
    end
    A -->|typeof| D
    B -->|typeof| E
    C -->|typeof| F
```

### 2.1 为什么 `ReturnType<f>` 会报错

官网先用预定义类型 `ReturnType<T>` 举例：它接受一个**函数类型**，生成其返回类型。

```typescript
type Predicate = (x: unknown) => boolean;
type K = ReturnType<Predicate>;
```

这里 `Predicate` 本身就是类型别名，所以能直接传给 `ReturnType`。但如果传的是函数名 `f`：

```typescript
function f() {
  return { x: 10, y: 3 };
}
type P = ReturnType<f>;
```

会报出一个"有指导性"的错误——因为 `f` 是**值**（函数值），而 `ReturnType` 期待的是**类型**。

> [!question] 思考题
> `f` 明明是个函数，为什么不能传给 `ReturnType`？
>
> 因为在 TS 里，`function f() {}` 这个声明同时创造了两样东西：一个叫 `f` 的**值**（可以调用的函数），以及一个 implicitly 的**函数类型**。但在类型位置写的 `f` 指的是"这个类型名"，而不是"这个值所具有的类型"。名字一样，东西不同。

### 2.2 正确写法：加 typeof

```typescript
function f() {
  return { x: 10, y: 3 };
}
type P = ReturnType<typeof f>;
```

`typeof f` 取出"值 `f` 的类型"（即 `() => { x: number; y: number }`），`ReturnType` 再从这个函数类型里取出返回类型 `{ x: number; y: number }`。

> [!important] 关键结论
> 记住这个模式：**想要"某个值的类型"，就写 `typeof 值`**。这是从值世界跨到类型世界的唯一通用桥梁。

---

## 三、typeof 的实用组合

官网说"结合其他类型操作符，可以方便地表达许多模式"。这一节把常见组合一次性列全。

### 3.1 `keyof typeof`：从常量对象取合法键

```typescript
const routes = {
  home: "/",
  about: "/about",
  contact: "/contact",
} as const;

type RouteKey = keyof typeof routes; // "home" | "about" | "contact"

function navigate(key: RouteKey) {
  return routes[key];
}
navigate("home");   // ✅
navigate("missing"); // ❌ 报错
```

拆解求值顺序：先 `typeof routes` 得到对象的类型，再 `keyof` 取出键的联合。详见 [[03-keyof类型运算符|keyof 运算符]]。

### 3.2 `typeof arr[number]`：取数组元素类型

官网在索引访问类型一章给出了这个经典组合：

```typescript
const MyArray = [
  { name: "Alice", age: 15 },
  { name: "Bob", age: 23 },
  { name: "Eve", age: 38 },
];

type Person = typeof MyArray[number];
type Age = typeof MyArray[number]["age"];
// Or
type Age2 = Person["age"];
```

`MyArray[number]` 表示"用任意数字索引取出的元素类型"，也就是所有元素类型的联合。`typeof` 把常量数组搬到类型世界，索引访问再抽取元素。详见 [[05-索引访问类型|索引访问类型]]。

### 3.3 从数据生成类型，而不是手写接口

```typescript
const apiResponse = {
  code: 200,
  data: { id: 1, title: "Hello" },
  ok: true,
};

type ApiResponse = typeof apiResponse;
// {
//   code: number;
//   data: { id: number; title: string };
//   ok: boolean;
// }
```

好处是**单一数据源**：接口结构变了（比如加个字段），类型自动跟着变，不用手工同步。代价是推断出的类型较宽（`"Hello"` 变成 `string`），需要字面量精度时加 `as const`。

> [!important] 关键结论
> `typeof` 的哲学是"**让值成为类型的唯一真相来源**"。适合配置对象、常量表、API 样例数据这类"已经写好了、不想再描述一遍"的场景。

```mermaid
flowchart TD
    A["一个具体的值<br/>const obj = {...}"] --> B["typeof obj"]
    B --> C["对象的类型"]
    C --> D["keyof → 键联合"]
    C --> E["[number] → 元素类型"]
    C --> F["ReturnType → 返回类型"]
    D --> G["类型安全的访问/遍历"]
    E --> G
    F --> G
```

---

## 四、限制

官网专门用一节讲 `typeof` 的边界。

### 4.1 只能用于标识符或属性访问

TypeScript **有意限制**了可以在 `typeof` 上使用的表达式类型：**`typeof` 仅能用于标识符（变量名）或它们的属性**。

官网给出的反例（verbatim）：

```typescript
// Meant to use = ReturnType<typeof msgbox>
let shouldContinue: typeof msgbox("Are you sure you want to continue?");
```

> [!tip] 解读
> 作者本意大概是想写 `ReturnType<typeof msgbox>`，却写成了看起来像"调用函数"的形式。由于类型环境里不存在真正的函数调用，TS 会报错。这个限制的目的是**避免陷入一种令人困惑的情况：你以为代码正在执行，但实际上并没有执行**。
>
> 类型环境里的所有写法都只是"查询"，不会运行任何代码。`typeof` 只允许标识符/属性访问，就是为了让这种查询保持简单、可预测。

### 4.2 允许与不允许的写法对照

| 写法 | 是否合法 | 原因 |
| :--- | :--- | :--- |
| `typeof s`（标识符） | ✅ | 变量名的类型可查询 |
| `typeof obj.prop`（属性访问） | ✅ | 属性的类型可查询 |
| `typeof obj["prop"]` | ✅ | 等价的属性访问形式 |
| `typeof f()`（函数调用） | ❌ | 类型环境不执行代码 |
| `typeof (1 + 2)`（运算表达式） | ❌ | 不是标识符或属性 |
| `ReturnType<typeof f>` | ✅ | `f` 是标识符 |

> [!warning] 注意区分
> 表达式环境里的 `typeof someFunc()` 是完全合法的 JS（会先调用函数，再对返回值做 typeof）。限制只针对**类型环境**中的 `typeof`。看它放在哪里，比看它长什么样更重要。

---

## 五、typeof 与 const 断言的关系

很多人第一次写 `keyof typeof obj` 会疑惑：加不加 `as const` 有区别吗？

```typescript
const a = { theme: "dark", size: 12 };
type A = typeof a;
// { theme: string; size: number }

const b = { theme: "dark", size: 12 } as const;
type B = typeof b;
// { readonly theme: "dark"; readonly size: 12 }
```

| 对比 | `a`（无 as const） | `b`（as const） |
| :--- | :--- | :--- |
| 属性值类型 | 放宽为 `string` / `number` | 保留字面量 `"dark"` / `12` |
| 属性只读性 | 可写 | 只读 |
| `keyof` 结果 | `"theme" \| "size"` | `"theme" \| "size"`（相同） |
| 适用场景 | 一般可变数据 | 配置表、枚举式常量 |

> [!important] 关键结论
> `as const` 影响的是**值**的类型精度，不改变键的集合。想要值也精确（比如用于区分不同主题），就加 `as const`；只关心键名，加不加都行。

---

## 📌 核心要点速查

| 要点 | 一句话 | 例子 |
| :--- | :--- | :--- |
| JS 的 typeof | 表达式中返回字符串 | `typeof "hi" === "string"` |
| TS 的 typeof | 类型中返回值的类型 | `let n: typeof s` |
| 值 ≠ 类型 | 同名不同物 | `ReturnType<f>` 报错 |
| 标准桥梁 | 取值的类型就加 `typeof` | `ReturnType<typeof f>` |
| 取键 | 值的合法键 | `keyof typeof obj` |
| 取元素 | 数组元素类型 | `typeof arr[number]` |
| 单一真相 | 值变类型自动变 | 常量对象生成接口 |
| 使用限制 | 仅标识符或属性访问 | `typeof f()` 非法 |
| as const | 保留字面量与只读 | `typeof` 精度更高 |

---

## ⚠️ 常见误区

> [!warning] 误区 1：`typeof` 在 TS 里返回 `"string"` 这样的字符串
> 分环境。表达式里的 `typeof` 返回字符串；类型里的 `typeof` 返回类型。同一个关键字，两套语义，看位置。

> [!warning] 误区 2：`ReturnType<f>` 和 `ReturnType<typeof f>` 一样
> 错。`f` 是值，不能直接当类型用；`typeof f` 才是它的类型。这是官网专门用"有指导性的错误"提醒的点。

> [!warning] 误区 3：`typeof` 后面可以跟任意表达式
> 错。类型环境中的 `typeof` 仅限标识符或属性访问，这是 TS 有意设计的限制，防止你误以为代码会执行。

> [!warning] 误区 4：`typeof` 会保留字面量精度
> 不一定。`const x = "hi"` 时 `typeof x` 是 `"hi"`（字面量类型），但 `const obj = { a: "hi" }` 时 `typeof obj` 里的 `a` 是 `string`。想要对象内部也精确，用 `as const`。

---

## ✏️ 巩固例题（5 道）

> [!note] 说明
> 前 2 题基础、中间 2 题进阶、最后 1 题综合。建议先独立思考，再展开答案。

### 第 1 题 · 两个身份

`console.log(typeof 42)` 和 `type N = typeof 42` 都合法吗？分别得到什么？

> [!quote]- 答案与解析
> **答案：前者合法，打印 `"number"`；后者不合法。**
>
> 解析：表达式里的 `typeof` 可以跟任意表达式，`console.log(typeof 42)` 打印字符串 `"number"`。但**类型环境**中的 `typeof` 只能跟标识符或属性访问，`typeof 42` 出现在类型位置会报错。这正是官网"限制"一节强调的规则。

### 第 2 题 · 引用变量类型

不写明 `string`，如何声明一个变量 `n` 的类型与 `let s = "hello"` 一致？

> [!quote]- 答案与解析
> ```typescript
> let s = "hello";
> let n: typeof s;
> ```
> 解析：这是官网原例。`typeof s` 在类型环境中引用 `s` 的类型 `string`。注意 `s` 用 `let` 声明，类型是 `string`；若写 `const s = "hello"`，类型会是字面量 `"hello"`。

### 第 3 题 · ReturnType 组合

下面代码为什么报错？如何修正？

```typescript
function makeUser() {
  return { id: 1, name: "Ada" };
}
type User = ReturnType<makeUser>;
```

> [!quote]- 答案与解析
> **报错：把值当成了类型。**
>
> 修正：`type User = ReturnType<typeof makeUser>;`
>
> 解析：`makeUser` 是函数**值**；`typeof makeUser` 才是它的类型 `() => { id: number; name: string }`，`ReturnType` 再取出返回类型。官网强调"values 和 types 并不是同一回事"。

### 第 4 题 · keyof typeof

有一个常量配置对象 `const settings = { theme: "dark", lang: "zh" } as const`，如何得到它的合法键联合类型？结果是什么？

> [!quote]- 答案与解析
> ```typescript
> type Key = keyof typeof settings; // "theme" | "lang"
> ```
> 解析：先 `typeof settings` 得到对象类型，再 `keyof` 取键。`as const` 不影响键集合，只影响值的精度（这里值 become 字面量类型且只读）。详见 [[03-keyof类型运算符|keyof 运算符]]。

### 第 5 题 · 融会贯通

给定常量数组：

```typescript
const rows = [
  { id: 1, label: "A" },
  { id: 2, label: "B" },
] as const;
```

请用本篇与索引访问的知识，得到：① 单行的类型；② 所有 `id` 的联合类型；③ 合法的字段名联合。并解释为什么 `typeof rows[number]` 里的 `number` 不能写成某个变量。

> [!quote]- 答案与解析
> ```typescript
> type Row = typeof rows[number];              // ① 单行的类型
> type Id = typeof rows[number]["id"];         // ② 1 | 2（as const 保留字面量）
> type Key = keyof Row;                        // ③ "id" | "label"
> ```
> 解析：
> - ① `typeof rows` 得到元组类型，`[number]` 用任意数字索引取出元素的联合（这里两种行结构相同）；
> - ② `["id"]` 再取 `id` 字段类型；因为 `as const`，得到字面量联合 `1 | 2`，否则是 `number`；
> - ③ `keyof Row` 取字段名联合，见 [[03-keyof类型运算符|keyof 运算符]]。
>
> `typeof rows[number]` 里的 `number` 是**类型**而不是值，方括号内必须是类型。若写 `const i = 0; typeof rows[i]`，`i` 是值，不成立；应写 `typeof rows[0]` 或把索引声明为类型别名。这与官网索引访问一章"索引时只能使用类型"的规则一致，见 [[05-索引访问类型|索引访问类型]]。

---

> [!success] 完成本篇！
> 下一篇推荐阅读 [[05-索引访问类型|05 · 索引访问类型]]，学习 `T["key"]` 这种"从类型里取属性类型"的语法——它是 `keyof` 和 `typeof` 的最终落点。
