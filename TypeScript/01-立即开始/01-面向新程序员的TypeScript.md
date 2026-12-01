---
title: "01 · 面向新程序员的 TypeScript"
aliases:
  - TypeScript for the New Programmer
  - TS 新程序员入门
tags:
  - TypeScript
  - 立即开始
  - 入门
  - 静态类型
source: https://ts.nodejs.cn/docs/handbook/typescript-from-scratch.html
category: 立即开始
order: 1
---

# 01 · 面向新程序员的 TypeScript

> [!abstract] 一句话概括
> TypeScript 是 JavaScript 的「类型化超集」——它完整保留 JS 的语法和运行时行为，只额外叠加一层**静态类型检查**，在你运行代码之前就把「拼错属性名、类型用错」这类低级错误揪出来。学 TypeScript 的前提，是先理解 JavaScript。

> [!info] 本篇定位
> 官方手册「立即开始」第一篇，面向**第一门语言就是 TypeScript**、或还没有系统学过 JavaScript 的读者。它不教你语法细节，而是先回答一个根本问题：**TypeScript 和 JavaScript 到底是什么关系？为什么要在 JS 之上加一层类型？**

---

## 🗺️ 本篇知识地图

```mermaid
flowchart TD
    A["JavaScript 简史<br/>脚本语言 → 跨平台语言"] --> B["JS 的'历史包袱'<br/>== 会类型转换 / 属性拼错不报错"]
    B --> C["问题：小项目能忍<br/>大项目成为灾难"]
    C --> D["TypeScript 出场<br/>静态类型检查器"]
    D --> E["类型化超集"]
    E --> E1["语法：JS 都合法"]
    E --> E2["类型：新增类型规则"]
    E --> E3["运行时：行为完全不变"]
    E --> E4["编译后：类型被擦除"]
    E1 & E2 & E3 & E4 --> F["结论：先学 JS，再学 TS"]
```

---

## 一、JavaScript 是谁？一段简史

要把 TS 讲清楚，得先认识它的「母体」JavaScript。

JavaScript（也叫 ECMAScript）诞生之初，只是给网页加一点简单交互的**小脚本语言**。那时的预期是：一段代码也就几十行。所以早期浏览器执行得很慢。

但剧情很快反转——Web 开发者越来越爱用它做交互，浏览器厂商于是**优化引擎（动态编译）+ 扩充 API**，这又反过来让开发者用得更多。于是有了今天这条正反馈链：

> 静态网页 → 交互式网页 →  rich 应用平台 → 浏览器里跑几十万行代码 → Node.js 让它走出浏览器，能写服务器

如今的 JS，是一门「为快速上手而设计，却成长到能写百万行应用」的语言。这种「草根逆袭」的经历，给它留下了一堆**奇特的行为**。

### 官网给出的两个经典「怪癖」

> [!question] 先自己想想：下面两段代码会输出什么？

**怪癖 1：相等运算符会偷偷做类型转换**

```typescript
if ("" == 0) {
  // 成立！为什么？空字符串会被转成数字 0
}

if (1 < x < 3) {
  // 对任意 x 都成立！因为 (1 < x) 得到 boolean，再跟 3 比较
}
```

**怪癖 2：访问不存在的属性不报错，返回 `NaN`**

```typescript
const obj = { width: 10, height: 15 };
// 拼错了：heigth 而不是 height
const area = obj.width * obj.heigth;
// 结果是 NaN，而不是报错 —— 拼字错误被悄悄吞掉了
```

> [!tip] 解读
> 在几十行的小脚本里，这些怪癖顶多让人皱皱眉。但当代码膨胀到几百、几千行时，「拼错一个字母却安静地得到错误结果」就成了**灾难级问题**——你根本不知道哪里错了。TypeScript 的诞生，就是为了对抗这类问题。

---

## 二、TypeScript = 静态类型检查器

先厘清两个词：

| 概念 | 含义 | 发生时机 |
| :--- | :--- | :--- |
| **静态检查** | 不运行代码就能发现问题 | 运行之前（编译期） |
| **静态类型检查** | 根据「值的类型」判断什么是对、什么是错 | 运行之前（编译期） |

TypeScript 会在**执行程序之前**检查错误，而且检查的依据是**值的类型**——所以它是一个「静态类型检查器」。

回到官网那个拼错属性的例子，TypeScript 会直接报错：

```typescript
const obj = { width: 10, height: 15 };
const area = obj.width * obj.heigth;
//                        ~~~~~~~
// 报错： Property 'heigth' does not exist on type '{ width: number; height: number; }'.
//        Did you mean 'height'?
```

> [!example] 这就是 TS 的核心价值
> **让正确的程序通过，同时尽可能捕捉常见错误。** 注意关键词是「尽可能」——TS 允许你通过配置调节检查的严格程度（后面章节会讲 `strict` 等选项）。

---

## 三、「类型化的 JavaScript 超集」——四个维度拆解

官网用一句话定义 TS：**a typed superset of JavaScript**。这句话信息量很大，拆成四个维度逐个看：

### 3.1 语法维度：JS 代码在 TS 里都合法

「超集」首先体现在语法上：**任何合法的 JavaScript 语法，在 TypeScript 里都合法**。TS 不会因为语法原因把你的 JS 代码判为错误。

```typescript
// 这是一段有语法错误的代码（少了右括号）
let a = (4
```

上面这段会报「语法错误」。但重点是：**TS 报的是语法错，不是因为它是 TS**——这段在 JS 里同样是错的。

> [!note] 实用意义
> 你可以把任何能跑的 JS 代码原样放进 `.ts` 文件，不用担心「因为写法问题被 TS 拒绝」。

### 3.2 类型维度：新增了「类型如何被使用」的规则

「类型化」意味着 TS 在 JS 之上增加了一层规则，约束「不同类型的值该怎么用」。

看官网的例子——这行在浏览器里能跑，会打印 `Infinity`：

```typescript
console.log(4 / []);
// JS：输出 Infinity（数组被转成数字，空数组 → 0）
// TS：报错！"The right-hand side of an arithmetic operation must be of type 'number'..."
```

注意：这不是语法错误，而是「用错误的方式使用了一个值（类型）」的错误。

> [!warning] 关键区分
> **语法错误** = 代码写法不合法（少括号、少分号）；**类型错误** = 写法合法，但值的用法不合逻辑（数字除以数组）。TS 管的是后者。

### 3.3 运行时维度：行为完全不变

这是 TS 的**基本保证**：TypeScript 从不改变 JavaScript 代码的运行时行为。

```typescript
// JS 中除以 0 得到 Infinity，不抛异常
console.log(1 / 0); // Infinity
```

把 JS 代码搬进 TS，即使 TS 报了类型错误，它**运行时依然按 JS 的方式执行**，结果一模一样。

> [!important] 为什么这条保证如此重要
> 它意味着你可以在 JS 和 TS 之间自由来回切换，不用担心「切换语言导致程序行为发生微妙变化」。TS 只是帮你**发现**问题，而不是**改变**程序。

### 3.4 编译维度：类型会被「擦除」

TS 编译器做完检查后，会把类型信息**全部擦除**，生成最终的 JS 代码：

```mermaid
flowchart LR
    A["TypeScript 源码<br/>带类型注解"] --> B{"编译器检查类型"}
    B -->|发现错误| C["报错提示"]
    B -->|检查通过| D["擦除所有类型"]
    D --> E["纯 JavaScript<br/>无任何类型信息"]
```

这意味着两件事：

1. 编译后的 JS **不包含任何类型信息**；
2. TS **不会因为推断出的类型而改变程序行为**；
3. TS **不提供任何额外的运行时库**——你用的还是 JS 那套标准库。

> [!tip] 一句话记住四个维度
> **语法都合法，类型加规则，运行时不变，编译后擦除。**

---

## 四、先学 JavaScript，再学 TypeScript

官网对「我该学 JS 还是 TS？」的回答非常干脆：

> [!danger] 不学 JavaScript，就学不会 TypeScript
> TS 和 JS 在语法与运行时行为上高度一致，你学到的任何 JS 知识，同时也在帮你学 TS。

几个要点：

- 网上标着 `javascript` 的问题，数量约是 `typescript` 的 **20 倍**，而且绝大多数 JS 问题同样适用于 TS；
- 别以为「在 TS 里排序列表」需要 TS 专属答案——**排序的方式和 JS 完全一样**。TS 只是「带编译期类型检查的 JS 运行时环境」；
- 优先掌握 JS 本身，TS 的类型知识是叠加在上面的。

---

## 📌 核心要点速查

| 维度 | 一句话 | 关键例子 |
| :--- | :--- | :--- |
| 定义 | 类型化的 JS 超集 | — |
| 静态类型检查 | 运行前按类型查错 | `obj.heigth` 报错 |
| 语法 | JS 代码都合法 | `let a = (4` 是语法错 |
| 类型 | 新增类型使用规则 | `4 / []` 报错 |
| 运行时 | 行为完全不变 | `1/0` 仍是 `Infinity` |
| 编译 | 类型被擦除 | 输出纯 JS，无类型 |
| 学习顺序 | **先 JS，后 TS** | 复用 JS 资源 |

---

## ⚠️ 常见误区

> [!warning] 误区 1：以为 TS 会改变运行结果
> TS 只做「检查」，从不改变运行时行为。即使类型检查报错，代码依然按 JS 逻辑运行。

> [!warning] 误区 2：以为类型推断会影响程序
> 类型是被「擦除」的，编译后不存在。推断出的类型只影响「检查」，不影响「运行」。

> [!warning] 误区 3：跳过 JS 直接学 TS
> 这是本末倒置。TS 的难点往往在 JS 本身（闭包、异步、`this`），不在类型语法。

---

## ✏️ 巩固例题（5 道）

> [!note] 说明
> 前 2 题基础、中间 2 题进阶、最后 1 题综合。建议先独立思考，再展开答案。

### 第 1 题（基础）· 概念理解

下列关于 TypeScript 的说法，哪一项是**错误**的？

A. TypeScript 是 JavaScript 的类型化超集
B. TypeScript 会改变 JavaScript 的运行时行为
C. 编译后的 TypeScript 代码不包含类型信息
D. 合法的 JavaScript 代码在 TypeScript 中也合法

<details>
<summary>查看答案与解析</summary>

**答案：B**

解析：TypeScript 的基本保证之一就是**不改变 JS 的运行时行为**。A 是官网原话；C 对应「类型擦除」；D 对应「语法超集」。B 恰好说反了。
</details>

### 第 2 题（基础）· 区分错误类型

下面两段代码分别属于哪类错误？

```typescript
// 代码甲
let x = (1 + 2;

// 代码乙
const user = { name: "Tom" };
console.log(user.nmae);
```

<details>
<summary>查看答案与解析</summary>

**答案：甲是语法错误，乙是类型错误。**

解析：
- 代码甲少了一个右括号，属于**语法错误**（写法不合法），JS 和 TS 都会报。
- 代码乙写法合法，但把 `name` 拼成了 `nmae`，JS 不报错（输出 `undefined`），而 TS 会报**类型错误**：`Property 'nmae' does not exist`。
</details>

### 第 3 题（进阶）· 类型 vs 运行时

执行以下代码，在浏览器控制台和 TypeScript 检查中分别会发生什么？

```typescript
const arr = [1, 2, 3];
console.log(arr / 2);
```

<details>
<summary>查看答案与解析</summary>

**答案：**
- **浏览器（JS）**：会输出 `NaN`。数组 `[1,2,3]` 转成数字失败得到 `NaN`，`NaN / 2` 仍是 `NaN`，不抛异常。
- **TypeScript 检查**：会报错，提示算术运算的右侧必须是 `number` 类型（此处左操作数是数组）。

解析：本题考察「静态类型检查」与「运行时行为」的分离——TS 报错，但如果强行运行，行为跟 JS 完全一致。
</details>

### 第 4 题（进阶）· 类型擦除

有以下 TS 代码：

```typescript
function greet(person: string): string {
  return "Hello, " + person;
}
```

经过 TypeScript 编译器编译后，生成的 JavaScript 最接近下面哪一项？

A. `function greet(person: string): string { ... }`
B. `function greet(person) { return "Hello, " + person; }`
C. `function greet(person: any) { ... }`
D. 编译失败，无法生成 JS

<details>
<summary>查看答案与解析</summary>

**答案：B**

解析：编译期会**擦除所有类型信息**（参数类型 `string`、返回值类型 `string` 都被去掉），生成纯 JS。注意 D 是常见误解——即使有类型错误，TS 默认仍会生成 JS（可用 `noEmitOnError` 改变此行为，后续章节详述）。
</details>

### 第 5 题（综合）· 融会贯通

你是团队技术负责人，需要向一名坚持「JS 就够了，不需要 TS」的同事解释 TypeScript 的价值。请结合本篇内容，写出你的说服要点（至少 4 条），并说明为什么「先学 JS」不是浪费时间。

<details>
<summary>参考答案</summary>

**说服要点（参考）：**

1. **提前发现错误**：TS 是静态类型检查器，能在运行前抓出 `obj.heigth` 这类拼写/类型错误，而 JS 要等到运行时才暴露（甚至静默失败）。
2. **兼容现有 JS**：TS 是 JS 的类型化超集，任何合法 JS 都能直接拿来用，迁移成本极低。
3. **运行时零风险**：TS 保证不改变运行时行为，切换语言不会引入行为差异。
4. **工具链加成**：类型信息带来更好的补全、跳转、重构（编译器本身也用 TS 为 JS 提供这些能力）。

**为什么先学 JS 不浪费：**

TS 只是「JS + 编译期类型检查」，运行时依然是 JS。闭包、异步、`this`、事件循环等**真正的难点都在 JS 本身**。JS 资源远比 TS 丰富（相关问题量约 20 倍），且绝大多数 JS 知识可以直接迁移到 TS。跳过 JS 学 TS，等于想造空中楼阁。
</details>

---

> [!success] 完成本篇！
> 下一篇推荐阅读 [[02-面向JS程序员的TypeScript|02 · 面向 JS 程序员的 TypeScript]]，从「类型推断」入手，看看 TS 如何在不写类型注解的情况下理解你的代码。
