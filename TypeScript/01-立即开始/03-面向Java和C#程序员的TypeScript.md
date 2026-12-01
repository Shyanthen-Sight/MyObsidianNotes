---
title: "03 · 面向 Java/C# 程序员的 TypeScript"
aliases:
  - TypeScript for Java/C# Programmers
  - 面向 OOP 程序员的 TS
tags:
  - TypeScript
  - 立即开始
  - 面向对象
  - 结构类型
source: https://ts.nodejs.cn/docs/handbook/typescript-in-5-minutes-oop.html
category: 立即开始
order: 3
---

# 03 · 面向 Java/C# 程序员的 TypeScript

> [!abstract] 一句话概括
> TypeScript 给 Java/C# 开发者提供了熟悉的「类型好处」（补全、早报错、清晰契约），但它的类型系统与名义化的 OOP 语言有**根本差异**：TS 是**结构化、可擦除**的类型系统，类型更像「值的集合」而非「刻在类上的标签」。不理解这一点，就会踩进空类型、相同类等「反直觉」陷阱。

> [!info] 本篇定位
> 官方「5 分钟上手」系列，面向习惯 Java / C# 的开发者。重点不是教语法，而是**纠正心智模型**：把「类型 = 类标签」转换为「类型 = 值的集合」。

---

## 🗺️ 本篇知识地图

```mermaid
flowchart TD
    A["Java/C# 心智模型"] --> A1["强制 OOP：类是基本单位"]
    A --> A2["名义 + 具象类型<br/>类型有名字、运行时可查"]
    A --> B["TypeScript 心智模型"]
    B --> B1["函数与数据自由<br/>不必都装进 class"]
    B --> B2["结构类型：看属性不看声明"]
    B --> B3["类型 = 值的集合<br/>一个值可属于多个集合"]
    B --> B4["类型擦除：运行时无类型"]
    B1 & B2 & B3 & B4 --> C["反直觉后果"]
    C --> C1["空类型也匹配"]
    C --> C2["结构相同的类互换"]
    C --> C3["运行时无法查询泛型类型"]
```

---

## 一、先学 JavaScript 的运行时行为

官网开篇给了一个非常重要的提醒：

> [!danger] TypeScript 使用与 JavaScript 相同的运行时
> 关于「如何实现某个运行时行为」（字符串转数字、显示警告、写文件）的任何 JS 资源，同样适用于 TS。**不要局限于 TS 专属资源！**

因为 TS 不改变代码运行方式，所以即使你写的是 TS，也**必须理解 JavaScript 怎么运行**，才能写出真正有效的代码。

> [!tip] 建议
> 如果你是刚接触 JS 的 Java/C# 程序员，先学一阵「没有类型的 JavaScript」，把运行时行为搞明白，再回来写 TS。

---

## 二、反思「类」：JS 不强制 OOP

### 2.1 C#/Java：强制面向对象

在这些语言里，**类是代码组织的基本单位**，也是运行时所有数据和行为的基本容器。一切都要装进 class。这对某些问题建模很好，但**并非所有东西都该是类**。

### 2.2 JavaScript：函数与数据自由流动

在 JS 中：

- 函数可以存在于任何地方；
- 数据可以自由传递，不必放进预定义的 `class` 或 `struct`；
- **自由函数**（不关联到类的函数）处理数据时，往往是 JS 的首选模式。

> [!example] 心智转变
> 别再问「这个函数该放哪个类里」。在 JS/TS 里，一个独立函数 + 一个普通对象，经常比一套继承层次更简洁。

### 2.3 静态类 / 单例不需要了

C#/Java 里的「静态类」「单例」等构造，在 TS 中往往不需要——用模块级的函数或对象即可表达。

### 2.4 但你依然可以用类

TS 完全支持类，以及接口实现、继承、静态方法等常见 OOP 模式。适合用传统 OOP 层次建模的问题，用类依然很好。**TS 给你选择权**，而不是强迫你用类。

---

## 三、反思「类型」：名义 vs 结构

这是本篇的核心，也是最容易踩坑的地方。

### 3.1 名义 + 具象类型系统（C#/Java）

在 C#/Java 中，任意值都有**确切的类型**：

- 可以调用 `value.GetType()` / `value.getClass()` 在**运行时查询确切类型**；
- 类型有名字，定义在类里；
- **结构相同的类不能互换**，除非有明确继承关系或共同接口。

这叫「具象化（reified）+ 名义（nominal）」类型系统：类型在运行时存在，类型间关系由**声明**决定，而非结构。

### 3.2 TypeScript：类型 = 值的集合

> [!abstract] 核心心智模型
> 在 TS 中，最好把类型看作**一组具有共同特性的值的集合**。因为类型只是集合，一个特定的值可以**同时属于多个集合**。

一旦用「集合」视角看类型，很多操作就自然了：

- C# 里「一个值要么是 string 要么是 int」很别扭（没有单一类型能表示）；
- TS 里就是集合的**并集**：`string | number`。

```typescript
// "要么是字符串，要么是数字" —— 就是两个集合的并
type StringOrNumber = string | number;
```

TS 提供大量「集合论」式的类型操作，用集合视角理解会非常直观。

### 3.3 擦除的、结构的类型

TS 的类型系统是：

- **结构化的**（structural）：关系由属性决定，不由声明决定；
- **可擦除的**（erased）：运行时没有任何东西告诉你某个值的类型。

官网例子：

```typescript
interface Pointlike { x: number; y: number; }
interface Named { name: string; }

const obj = { x: 0, y: 0, name: "Origin" };

// obj 从未声明实现 Pointlike / Named，但结构匹配 → 都通过
logPoint(obj);  // ✅
logName(obj);   // ✅
```

> [!important] 关键点
> 用集合视角看：`obj` 同时是「Pointlike 值集合」和「Named 值集合」的成员。`Pointlike` 类型在**运行时根本不存在**。

---

## 四、结构类型的两个「反直觉」后果

### 4.1 空类型也匹配

```typescript
class Empty {}

function fn(arg: Empty) {
  // ...
}

fn({ k: 10 }); // ✅ 不报错！
```

为什么？TS 检查 `{ k: 10 }` 是否是有效的 `Empty`——通过比较**结构**。`Empty` 没有任何属性，所以 `{ k: 10 }` 拥有 `Empty` 的**全部**（零个）属性 → 匹配成功。

> [!tip] 解读
> 这其实和名义 OOP 语言的子类型关系很像：子类不能**移除**基类的属性，否则破坏子类型关系。结构类型系统只是用「子类型必须有兼容类型的属性」隐式表达了这种关系。

### 4.2 结构相同的类可以互换

```typescript
class Car {
  drive() { /* 踩油门 */ }
}
class Golfer {
  drive() { /* 把球打远 */ }
}

let w: Car = new Golfer(); // ✅ 不报错！结构相同
```

因为两个类的**结构相同**（都有 `drive()`），所以 TS 认为它们兼容。

> [!note] 别慌
> 官网安慰道：「结构上相同却语义无关的类并不常见」。真遇到时，可用「判别属性」（discriminant，如 `kind: "car"`）区分——这在后续章节会讲。

### 4.3 运行时反射受限

Java/C# 程序员习惯查询任何值的类型，甚至泛型值：

```csharp
// C# —— 运行时能拿到 T 的名字
static void LogType<T>() {
  Console.WriteLine(typeof(T).Name);
}
```

但 TS 的类型系统被**完全擦除**，泛型参数在运行时不可用。JS 虽有 `typeof`、`instanceof`，但它们操作的是擦除后的值：

```typescript
typeof new Car(); // "object" —— 不是 Car，也不是 "Car"
```

---

## 📌 核心要点速查

| 对比项 | Java / C# | TypeScript |
| :--- | :--- | :--- |
| 代码组织 | 强制 OOP，类是基本单位 | 函数与数据自由，类可选 |
| 类型系统 | 名义（nominal）+ 具象（reified） | 结构（structural）+ 擦除（erased） |
| 类型本质 | 类上的名字/标签 | 值的集合 |
| 类型关系 | 由声明决定 | 由属性结构决定 |
| 运行时查类型 | 可以（`getClass` / `typeof`） | 不可以（类型被擦除） |
| 一个值属于多类型 | 受限 | 天然可以（集合成员） |
| "string 或 int" | 别扭 | `string \| number` 很自然 |

---

## ⚠️ 常见误区

> [!warning] 误区 1：以为 TS 和 C# 一样是名义类型
> 错。TS 是结构类型——结构相同就兼容，不需要 implements 或继承关系。这是最大的心智转变。

> [!warning] 误区 2：以为 `Empty` 空类能当「标记类型」用
> 不能。结构类型下，空类匹配任何对象（因为「必需属性」为零）。这是反直觉但符合逻辑的。

> [!warning] 误区 3：想在运行时拿到泛型类型
> 做不到。类型在运行时被擦除，`typeof` 只返回 `"object"` 等基础类型名。

> [!warning] 误区 4：跳过 JS 运行时学习
> TS 用的是 JS 的运行时。不懂 JS 行为，光懂类型，写不出正确代码。

---

## ✏️ 巩固例题（5 道）

> [!note] 说明
> 前 2 题基础、中间 2 题进阶、最后 1 题综合。建议先独立思考，再展开答案。

### 第 1 题（基础）· 概念辨析

「TypeScript 的类型在运行时不存在」描述的是哪个特性？

A. 结构类型（structural）
B. 名义类型（nominal）
C. 类型擦除（erased）
D. 具象类型（reified）

<details>
<summary>查看答案与解析</summary>

**答案：C**

解析：类型擦除指编译后类型信息被移除，运行时不存在。A 指「按属性结构判断兼容」；B/D 是 C#/Java 的特性（类型在运行时存在，靠声明确定关系）。
</details>

### 第 2 题（基础）· 集合视角

在 C# 中「一个参数要么是 string 要么是 int」不好表达，但在 TS 中很自然。写出 TS 的类型表示。

<details>
<summary>查看答案与解析</summary>

**答案：** `string | number`

解析：把类型看作值的集合，`string | number` 就是两个集合的并集（联合类型）。这是集合视角最直接的体现。
</details>

### 第 3 题（进阶）· 结构兼容判断

下列代码是否报错？说明理由。

```typescript
class Empty {}
function fn(x: Empty) {}
fn({ anything: "goes" });
```

<details>
<summary>查看答案与解析</summary>

**答案：不报错。**

解析：`Empty` 没有任何属性。`{ anything: "goes" }` 拥有 `Empty` 的全部（零个）必需属性，因此结构兼容。这是「空类型也匹配」的经典反直觉案例。
</details>

### 第 4 题（进阶）· 结构 vs 名义

```typescript
class Car { drive() {} }
class Boat { drive() {}; sail() {} }

let c: Car = new Boat(); // ①
let b: Boat = new Car();  // ②
```

上面两行哪行报错？为什么？

<details>
<summary>查看答案与解析</summary>

**答案：② 报错，① 通过。**

解析：
- ① `Boat` 有 `drive()`，`Car` 只要求 `drive()`，`Boat` 的结构是 `Car` 的超集 → 通过（子集匹配）。
- ② `Car` 缺少 `Boat` 要求的 `sail()` → 不满足结构 → 报错。

注意：结构类型下，"多出来的属性没问题，缺少必需属性才报错"。
</details>

### 第 5 题（综合）· 心智模型转变

你的团队要从 Java 迁移到 TypeScript。请写一份「心智模型转换清单」，至少包含 5 条从「名义 OOP」到「结构类型」的转变要点，并解释为什么「typeof new Car() 返回 object 而不是 Car」。

<details>
<summary>参考答案</summary>

**心智模型转换清单：**

1. **类型即集合**：不要把类型看作类的标签，而是看作「具有共同特征的值的集合」；一个值可同时属于多个集合。
2. **结构兼容**：类型关系由属性结构决定，不看声明来源；有相同必需属性就兼容。
3. **函数自由**：函数不必属于类，独立函数 + 普通对象是常见模式。
4. **静态类/单例不必要**：用模块级函数/对象即可。
5. **类型擦除**：类型只存在于编译期，运行时不保留；不能靠类型做运行时判断。
6. **联合表达"或"**：`string | number` 表达集合并集，比 Java 的联合类型自然。
7. **判别联合做区分**：结构相同的类型用 `kind` 等判别属性区分（而非依赖类名）。

**为什么 `typeof new Car()` 是 `"object"`：**

TS 类型在编译后被完全擦除，`Car` 这个类型在运行时不存在。`typeof` 是 JS 的运行时运算符，操作的是擦除后的值——一个普通对象，所以返回 `"object"`。要区分具体类型，得靠运行时属性判断（如 `"drive" in obj`），而非类型名。
</details>

---

> [!success] 完成本篇！
> 下一篇推荐阅读 [[04-面向函数式程序员的TypeScript|04 · 面向函数式程序员的 TypeScript]]，从 Haskell/ML 视角深入理解 TS 类型系统的「集合论」本质与高级特性。
