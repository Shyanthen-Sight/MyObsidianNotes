---
title: "05 · 5 分钟了解 TypeScript 工具"
aliases:
  - TypeScript Tooling in 5 Minutes
  - TS 工具入门
tags:
  - TypeScript
  - 立即开始
  - 工具
  - tsc
source: https://ts.nodejs.cn/docs/handbook/typescript-tooling-in-5-minutes.html
category: 立即开始
order: 5
---

# 05 · 5 分钟了解 TypeScript 工具

> [!abstract] 一句话概括
> 这篇是**动手实操**入门：学会安装 TypeScript、用 `tsc` 编译 `.ts` 文件、用类型注解和接口给代码加约束、用类组织数据，最后在浏览器里跑起来。它让你第一次直观看到「JS 代码放进 TS，逐步加上类型」的完整流程。

> [!info] 本篇定位
> 官方「5 分钟上手」系列的**实践篇**。前几篇讲「是什么」，这篇讲「怎么用」——从零搭一个 greeter（问候）应用，边做边理解类型注解、接口、类的作用。

---

## 🗺️ 本篇知识地图

```mermaid
flowchart TD
    A["安装 TypeScript<br/>npm install -g typescript"] --> B["写 greeter.ts<br/>（其实就是 JS）"]
    B --> C["tsc 编译 → greeter.js"]
    C --> D["加类型注解<br/>(person: string)"]
    D --> E["类型不匹配 → 报错<br/>但仍生成 js"]
    E --> F["用 interface<br/>描述对象形状"]
    F --> G["用 class<br/>组织数据"]
    G --> H["greeter.html<br/>浏览器运行"]
```

---

## 一、安装 TypeScript

两种主要方式：

1. 通过 **npm**（Node.js 包管理器）；
2. 通过安装 **Visual Studio 的 TypeScript 插件**。

> [!note] 关于 Visual Studio
> VS 2017 和 VS 2015 Update 3 默认包含 TS 语言支持，但**不含编译器 `tsc`**。若安装 VS 时没装 TS，需另行下载。

npm 用户执行：

```bash
npm install -g typescript
```

> [!tip] 验证安装
> 装完后运行 `tsc --version`，能显示版本号就说明成功了。

---

## 二、构建第一个 TypeScript 文件

在编辑器里创建 `greeter.ts`，输入以下代码——注意，**这只是 JavaScript**：

```typescript
function greeter(person) {
  return "Hello, " + person;
}

let user = "Jane User";

document.body.textContent = greeter(user);
```

> [!important] 关键点
> 用了 `.ts` 扩展名，但内容就是纯 JS。你可以从现有 JS 应用直接复制粘贴过来——这正是「TS 是 JS 超集」的实践体现。

---

## 三、编译你的代码

在命令行运行 TypeScript 编译器：

```bash
tsc greeter.ts
```

结果会生成一个 `greeter.js`，内容与你输入的一样。

> [!success] 里程碑
> 你已经「用 TypeScript 跑起了 JavaScript 应用」！接下来开始享受 TS 的新工具。

---

## 四、类型注解：写下第一个契约

在 `person` 参数上加 `: string` 类型注解：

```typescript
function greeter(person: string) {
  return "Hello, " + person;
}

let user = "Jane User";

document.body.textContent = greeter(user);
```

> [!abstract] 什么是类型注解？
> 类型注解是一种**轻量级的方式**，用来记录函数或变量的**预期契约**。这里表示：希望 `greeter` 用单个字符串参数调用。

### 故意制造错误

把调用改成传一个数组：

```typescript
function greeter(person: string) {
  return "Hello, " + person;
}

let user = [0, 1, 2]; // ❌ 传了数组

document.body.textContent = greeter(user);
```

重新编译，看到错误：

```text
error TS2345: Argument of type 'number[]' is not assignable to parameter of type 'string'.
```

同样，若移除所有参数，TS 会告诉你「参数数量不符」。

> [!warning] 重要细节
> **即使有错误，`greeter.js` 仍然被创建了。** TS 允许你在有错误时继续生成 JS，但它在警告你：代码很可能无法按预期运行。（可用 `noEmitOnError` 改变这一行为，后续章节详述。）

> [!example] 原理
> TS 基于「代码结构 + 你提供的类型注解」做静态分析——这就是类型注解的价值：给分析提供信息。

---

## 五、接口：描述对象的形状

进一步开发。用**接口**描述一个具有 `firstName` 和 `lastName` 的对象：

```typescript
interface Person {
  firstName: string;
  lastName: string;
}

function greeter(person: Person) {
  return "Hello, " + person.firstName + " " + person.lastName;
}

let user = { firstName: "Jane", lastName: "User" };

document.body.textContent = greeter(user);
```

> [!tip] 结构类型在行动
> TS 中「两个类型内部结构兼容就兼容」。因此 `user` 只需**拥有接口要求的形状**，无需写 `implements` 语句——这就是结构类型系统（详见 [[03-面向Java和C#程序员的TypeScript|面向 Java/C# 程序员的 TypeScript]]）。

---

## 六、类：用 OOP 组织数据

最后用类再扩展示例。创建一个带构造函数和公共字段的 `Student` 类：

```typescript
class Student {
  fullName: string;
  constructor(
    public firstName: string,
    public middleInitial: string,
    public lastName: string
  ) {
    this.fullName = firstName + " " + middleInitial + " " + lastName;
  }
}

interface Person {
  firstName: string;
  lastName: string;
}

function greeter(person: Person) {
  return "Hello, " + person.firstName + " " + person.lastName;
}

let user = new Student("Jane", "M.", "User");

document.body.textContent = greeter(user);
```

> [!note] 两个关键点
> 1. **类和接口协作良好**：让程序员决定合适的抽象层次。
> 2. **`public` 是简写**：在构造函数参数上写 `public`，会自动创建同名属性（`public firstName` ≡ 声明字段 + `this.firstName = firstName`）。

重新运行 `tsc greeter.ts`，生成的 JS 与之前逻辑一致。

> [!important] 类的本质
> TS 的类只是 JS 原型式 OOP 语法的**简写**，生成的仍是基于原型的 JS 代码。

---

## 七、运行你的 TypeScript 网络应用

创建 `greeter.html`：

```html
<!DOCTYPE html>
<html>
  <head>
    <title>TypeScript Greeter</title>
  </head>
  <body>
    <script src="greeter.js"></script>
  </body>
</html>
```

在浏览器中打开 `greeter.html`，你的第一个 TS 网络应用就跑起来了！

> [!tip] 试试编辑器的威力
> - 在 VS Code 中打开 `greeter.ts`，把代码贴进 [TypeScript Playground](https://www.typescriptlang.org/play)；
> - 鼠标悬停标识符可查看类型（有些是自动推断的）；
> - 重新输入最后一行，观察 DOM 元素的补全列表与参数提示；
> - 光标放在 `greeter` 引用上按 **F12** 跳转到定义；
> - 右键符号用**重构**重命名。
>
> 这些能力都来自 TS 提供的类型信息。

---

## 📌 核心要点速查

| 步骤 | 命令 / 语法 | 作用 |
| :--- | :--- | :--- |
| 安装 | `npm install -g typescript` | 装编译器 `tsc` |
| 编译 | `tsc greeter.ts` | `.ts` → `.js` |
| 类型注解 | `person: string` | 声明参数契约 |
| 接口 | `interface Person { ... }` | 描述对象形状 |
| 类 | `class Student` | OOP 组织数据 |
| 参数属性 | `public firstName` | 自动创建字段 |
| 报错码 | `TS2345` | 类型不兼容 |
| 有错仍生成 | 默认行为 | `noEmitOnError` 可改 |

---

## ⚠️ 常见误区

> [!warning] 误区 1：`.ts` 文件必须是 TS 专属语法
> 错。纯 JS 代码放进 `.ts` 文件完全合法，TS 是 JS 的超集。

> [!warning] 误区 2：有类型错误就不会生成 JS
> 错。TS 默认**即使报错也生成 JS**（并发出警告）。需要 `noEmitOnError` 才会阻止。

> [!warning] 误区 3：TS 的类会生成特殊的运行时代码
> 错。TS 的类编译后就是**普通的 JS 原型式 OOP**，没有额外运行时。

> [!warning] 误区 4：`public` 参数只是类型标注
> 错。`public firstName: string` 在构造函数参数上是简写，会**自动创建并初始化实例属性**。

---

## ✏️ 巩固例题（5 道）

> [!note] 说明
> 前 2 题基础、中间 2 题进阶、最后 1 题综合。建议先独立思考，再展开答案。

### 第 1 题（基础）· 编译流程

写出把 `app.ts` 编译成 JS 的命令，并说明编译后类型注解会怎样。

<details>
<summary>查看答案与解析</summary>

**答案：** 命令 `tsc app.ts`。

解析：编译后生成 `app.js`，其中**所有类型注解都被擦除**，只剩纯 JS。这体现了「类型擦除」。
</details>

### 第 2 题（基础）· 类型注解作用

给函数 `greet(name) { return "Hi " + name; }` 加类型注解，要求 `name` 必须是字符串。

<details>
<summary>查看答案与解析</summary>

**答案：**

```typescript
function greet(name: string): string {
  return "Hi " + name;
}
```

解析：参数后加 `: string` 约束参数类型；返回值后加 `: string` 是可选的返回类型注解。加参数注解后，传非字符串会报 `TS2345`。
</details>

### 第 3 题（进阶）· 结构类型匹配

```typescript
interface Point { x: number; y: number; }
const p = { x: 1, y: 2, z: 3 };
function draw(pt: Point) {}
draw(p); // ?
```

`draw(p)` 是否报错？为什么？

<details>
<summary>查看答案与解析</summary>

**答案：不报错。**

解析：`p` 有 `x`、`y`（还有多余的 `z`），满足 `Point` 的形状要求。结构类型只要求「包含必需字段」，多余的 `z` 不影响（此处通过变量传入，不触发字面量多余属性检查）。
</details>

### 第 4 题（进阶）· 参数属性简写

下面两段代码等价吗？说明原因。

```typescript
// A
class P {
  constructor(public name: string) {}
}

// B
class P {
  name: string;
  constructor(name: string) {
    this.name = name;
  }
}
```

<details>
<summary>查看答案与解析</summary>

**答案：等价。**

解析：`public name: string` 写在构造函数参数上，是 TS 的**参数属性**简写——自动声明 `name` 字段并在构造时赋值 `this.name = name`。A 与 B 编译结果一致。
</details>

### 第 5 题（综合）· 融会贯通

你要把一个现有的纯 JS 小项目逐步迁移到 TypeScript。请按本篇内容列出一个**渐进式迁移步骤**（至少 5 步），并解释每一步为什么安全 / 有价值。

<details>
<summary>参考答案</summary>

**渐进式迁移步骤：**

1. **直接改扩展名**：把 `.js` 改成 `.ts`。安全——TS 是 JS 超集，纯 JS 代码合法，不改运行时行为。
2. **用 `tsc` 编译验证**：运行 `tsc 文件.ts`，确认能生成 JS、原功能不变。建立基线。
3. **加类型注解**：给关键函数参数/返回值加 `: string` 等注解，让 TS 开始做静态检查，抓出类型不匹配。
4. **用 interface 描述数据结构**：把散落的对象用接口定义形状，获得补全与契约文档化；靠结构类型兼容，无需改对象本身。
5. **用 class + public 重组**：对适合 OOP 的部分用类和参数属性简写，减少模板代码。
6. **处理报错**：对 `TS2345` 等错误逐个修复；若暂时无法消除，`any` 可作临时逃生舱（但用 `noImplicitAny` 监控）。

**为什么安全 / 有价值：** 每一步都建立在前一步之上，且 TS 保证不改变运行时行为——迁移过程中程序始终能跑。类型注解和接口逐步叠加，让检查越来越严格，错误越来越早被发现，最终获得补全、跳转、重构等工具加成。
</details>

---

> [!success] 完成本篇！
> 「立即开始」全部 5 篇已完成。返回 [[00-TypeScript手册导航|总导航]] 继续系统学习，或进入 [[01-面向新程序员的TypeScript|01 · 面向新程序员的 TypeScript]] 从头回顾。
