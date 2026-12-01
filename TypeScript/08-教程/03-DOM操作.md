---
title: "03 · DOM 操作"
aliases:
  - DOM Manipulation
  - TypeScript 操作 DOM
tags:
  - TypeScript
  - 教程
  - DOM
  - 类型系统
source: https://ts.nodejs.cn/docs/handbook/dom-manipulation.html
category: 教程
order: 03
---

# 03 · DOM 操作

> [!abstract] 一句话概括
> 这篇带你用 TypeScript 的「类型眼镜」重新看一遍熟悉的 DOM API：为什么 `getElementById` 返回 `HTMLElement | null`？为什么 `createElement("p")` 能推断出 `HTMLParagraphElement`？`children` 和 `childNodes` 差在哪？答案都藏在 `lib.dom.d.ts` 的接口继承与泛型重载里。核心是——**TS 为 DOM 提供的两万多类型定义，让浏览器 API 变得可检查、可提示**。

> [!info] 本篇定位
> 官网「教程」系列，面向想在浏览器里用 TS 操作 DOM 的开发者。它不满足于「怎么用」，而是深挖 `lib.dom.d.ts` 里的类型定义——教你从类型声明反推 API 行为。
>
> 相关笔记：[[01-ASPNET核心|01 · ASP.NET Core]] 里的 `as HTMLInputElement` 断言就是这里的技巧；类型断言、泛型、联合类型等基础见「立即开始」系列。

---

## 🗺️ 本篇知识地图

```mermaid
flowchart TD
    A["HTMLElement<br/>DOM 操作核心类型"] --> B["Document 接口"]
    A --> C["Node 接口"]
    B --> B1["getElementById<br/>→ HTMLElement | null"]
    B --> B2["createElement<br/>泛型重载 → 精确元素类型"]
    C --> C1["appendChild<br/>从参数推断泛型 T"]
    A --> D["children vs childNodes"]
    A --> E["querySelector / All<br/>→ NodeListOf&lt;E&gt;"]
    D --> D1["children: HTMLCollection<br/>只要元素"]
    D --> D2["childNodes: NodeList<br/>含文本节点"]
    B1 --> F["可选链 ?. 处理 null"]
```

---

## 一、HTMLElement：DOM 类型的核心

JavaScript 诞生 20 多年，如今能跑在服务器、数据科学甚至物联网设备上，但最常见的场景仍是**网页浏览器**。

网站由 HTML/XML 文档组成，这些文档本身是静态的。**DOM（文档对象模型）**是浏览器提供的编程接口，让静态页面变得有功能——可以改结构、样式、内容。DOM API 太强大，于是催生了 jQuery、React、Angular 等框架来简化开发。

> [!abstract] 关键
> TypeScript 是 JS 的类型超集，为 DOM API 提供了完整类型定义——在 `lib.dom.d.ts` 的 20,000 多行定义中，有一个类型特别突出：**`HTMLElement`**。它是用 TS 操作 DOM 的核心。

---

## 二、基本示例

给定一个简化的 `index.html`：

```typescript
<!DOCTYPE html>
<html lang="en">
  <head><title>TypeScript Dom Manipulation</title></head>
  <body>
    <div id="app"></div>
    <!-- Assume index.js is the compiled output of index.ts -->
    <script src="index.js"></script>
  </body>
</html>
```

下面的 TS 脚本往 `#app` 里加一个 `<p>Hello, World!</p>`：

```typescript
// 1. Select the div element using the id property
const app = document.getElementById("app");

// 2. Create a new <p></p> element programmatically
const p = document.createElement("p");

// 3. Add the text content
p.textContent = "Hello, World!";

// 4. Append the p element to the div element
app?.appendChild(p);
```

编译运行后，生成的 HTML：

```typescript
<div id="app">
  <p>Hello, World!</p>
</div>
```

> [!tip] 解读
> 短短几行藏着大量类型信息：`app` 是 `HTMLElement | null`、`p` 被推断为 `HTMLParagraphElement`、末尾用 `?.` 处理了 `app` 可能为 `null` 的情况。下面逐一拆解。

---

## 三、Document 接口

代码第一行用了全局变量 `document`，它由 `lib.dom.d.ts` 里的 `Document` 接口定义。这里用到两个方法。

### 3.1 getElementById

```typescript
getElementById(elementId: string): HTMLElement | null;
```

传一个 ID 字符串，返回 `HTMLElement` 或 `null`。

> [!important] 为什么返回 `| null`
> 因为方法在**运行前无法确定**能否找到指定元素——找不到就返回 `null`。这是 TS 帮你记住「可能失败」的典型例子。所以示例代码最后一行用**可选链** `app?.appendChild(p)`：`app` 为 `null` 时整句短路，不会崩。
>
> `HTMLElement` 是最重要的类型之一，它是**每个其他元素接口的基础接口**。比如示例里的 `p` 是 `HTMLParagraphElement`。

### 3.2 createElement

这是一个**重载函数**（省略了 deprecated 定义）：

```typescript
createElement<K extends keyof HTMLElementTagNameMap>(tagName: K, options?: ElementCreationOptions): HTMLElementTagNameMap[K];
createElement(tagName: string, options?: ElementCreationOptions): HTMLElement;
```

- **第二个重载**（简单）：传任意 `string`，返回标准 `HTMLElement`。这使你能创建非标准的独特标签（如 `document.createElement('xyz')` 返回 `<xyz></xyz>`）。
- **第一个重载**（高级泛型）：`K extends keyof HTMLElementTagNameMap` 把泛型参数 `K` 约束为映射接口的键。该映射包含每个标准 HTML 标签名及对应接口：

```typescript
interface HTMLElementTagNameMap {
    "a": HTMLAnchorElement;
    "abbr": HTMLElement;
    "address": HTMLElement;
    "applet": HTMLAppletElement;
    "area": HTMLAreaElement;
        ...
}
```

> [!tip] 泛型推断的魔力
> 返回值 `HTMLElementTagNameMap[K]` 会用 `tagName` 参数的值作为 `K`。TS 能从传入的参数**推断**出泛型参数，所以你不必手写 `createElement<"p">("p")`——传 `"p"` 就推断出 `K = "p"`，返回 `HTMLParagraphElement`；传 `"a"` 就返回 `HTMLAnchorElement`。
>
> 有些元素没有独特属性（如 `abbr`）就返回 `HTMLElement`；有独特属性/方法的（如 `a`）返回特定接口（继承或实现 `HTMLElement`）。

---

## 四、Node 接口

`getElementById` 返回 `HTMLElement`，而 `HTMLElement` 继承 `Element`，`Element` 又继承 `Node`。这种**原型式继承链**让所有 HTMLElement 都能用一套标准方法。

```mermaid
flowchart TD
    A["Node"] --> B["Element"]
    B --> C["HTMLElement"]
    C --> D["HTMLParagraphElement"]
    C --> E["HTMLInputElement"]
    C --> F["HTMLAnchorElement"]
    A --> G["appendChild / childNodes"]
    B --> H["children / querySelector"]
```

### 4.1 appendChild

示例代码最后一行是 `app?.appendChild(p)`。用可选链的原因前面说过：`app` 运行时可能为 `null`。方法定义：

```typescript
appendChild<T extends Node>(newChild: T): T;
```

> [!tip] 解读
> 它和 `createElement` 类似——泛型参数 `T` 从 `newChild` 参数**推断**，并被约束为基础接口 `Node`。所以传进去 `p`（`HTMLParagraphElement`），`T` 就是它，返回值也是它——类型信息完整地保留下来。

---

## 五、children 与 childNodes 的区别

DOM 里有「子元素」的概念。先看一段 HTML：

```typescript
<div>
  <p>Hello, World</p>
  <p>TypeScript!</p>
</div>;

const div = document.getElementsByTagName("div")[0];

div.children;
// HTMLCollection(2) [p, p]

div.childNodes;
// NodeList(2) [p, p]
```

捕获 `div` 后，`children` 返回包含 `HTMLParagraphElement` 的 `HTMLCollection`；`childNodes` 返回类似的 `NodeList`。此刻两者看起来一样。

现在**删掉一个 p 标签，但保留文本**：

```typescript
<div>
  <p>Hello, World</p>
  TypeScript!
</div>;

const div = document.getElementsByTagName("div")[0];

div.children;
// HTMLCollection(1) [p]

div.childNodes;
// NodeList(2) [p, text]
```

差异显现：

| 属性 | 返回类型 | 包含内容 | 上例结果 |
| :--- | :--- | :--- | :--- |
| `children` | `HTMLCollection` | 只含**元素**（HTMLElement） | 1 个 `p` |
| `childNodes` | `NodeList` | 所有**节点**，含文本节点 | `p` + text 节点 |

> [!important] 关键结论
> `childNodes` 里的 `text` 是字面 `Node`（内容 `TypeScript!`）。`children` 不包含它，因为它**不是 HTMLElement**。记住：**要元素用 `children`，要所有节点用 `childNodes`**。

---

## 六、querySelector 与 querySelectorAll

这两个方法用于获取符合更独特条件的元素列表。定义（在 `lib.dom.d.ts` 中）：

```typescript
/**
 * Returns the first element that is a descendant of node that matches selectors.
 */
querySelector<K extends keyof HTMLElementTagNameMap>(selectors: K): HTMLElementTagNameMap[K] | null;
querySelector<K extends keyof SVGElementTagNameMap>(selectors: K): SVGElementTagNameMap[K] | null;
querySelector<E extends Element = Element>(selectors: string): E | null;

/**
 * Returns all element descendants of node that match selectors.
 */
querySelectorAll<K extends keyof HTMLElementTagNameMap>(selectors: K): NodeListOf<HTMLElementTagNameMap[K]>;
querySelectorAll<K extends keyof SVGElementTagNameMap>(selectors: K): NodeListOf<SVGElementTagNameMap[K]>;
querySelectorAll<E extends Element = Element>(selectors: string): NodeListOf<E>;
```

> [!tip] NodeListOf 是什么
> `querySelectorAll` 返回 `NodeListOf<E>`——这是 JS 列表元素的自定义实现，可以近似理解成 `E[]`。它只实现 `length`、`item(index)`、`forEach((value, key, parent) => void)` 和数字索引。它返回的是**元素列表**（不是 `.childNodes` 返回的节点列表），尽管 `Element` 本就从 `Node` 扩展而来。

实际使用：

```typescript
<ul>
  <li>First :)</li>
  <li>Second!</li>
  <li>Third times a charm.</li>
</ul>;

const first = document.querySelector("li"); // returns the first li element
const all = document.querySelectorAll("li"); // returns the list of all li elements
```

> [!important] 关键结论
> 由于泛型重载，`querySelector("li")` 会被推断为 `HTMLLIElement | null`，`querySelectorAll("li")` 为 `NodeListOf<HTMLLIElement>`——你拿到的不是笼统的 `Element`，而是**精确的标签类型**，属性补全都能用。

---

## 七、延伸：类型定义从哪来

`lib.dom.d.ts` 类型定义的美妙之处在于：它们**反映了 MDN（Mozilla Developer Network）文档站点标注的类型**。比如 `HTMLElement` 接口在 MDN 有对应文档页，列出所有属性、方法、示例，还链接到 W3C 推荐标准文档。

资料来源：
- ECMA-262 标准
- DOM 入门

> [!tip] 实用技巧
> 遇到不确定的 DOM API，可以：① 在编辑器里看 TS 的类型提示；② 查 `lib.dom.d.ts` 源码；③ 对照 MDN 文档。三者互相印证，能让你对 API 的理解非常扎实。

---

## 📌 核心要点速查

| 类型/方法 | 一句话 | 关键细节 |
| :--- | :--- | :--- |
| `HTMLElement` | DOM 操作核心类型 | 其他元素接口的基类 |
| `getElementById` | 按 ID 查元素 | 返回 `HTMLElement \| null`，要处理 null |
| `createElement` | 创建元素 | 泛型重载推断精确类型（如 `HTMLParagraphElement`） |
| 可选链 `?.` | 安全访问 | `app?.appendChild(p)` 处理 null |
| `appendChild` | 追加子节点 | 泛型 T 从参数推断，约束到 Node |
| `children` | 子元素集合 | `HTMLCollection`，只含元素 |
| `childNodes` | 所有子节点 | `NodeList`，含文本节点 |
| `querySelector` | 查第一个匹配 | 推断精确类型 + `\| null` |
| `querySelectorAll` | 查所有匹配 | 返回 `NodeListOf<E>` |
| `HTMLElementTagNameMap` | 标签名→类型映射 | 支撑 createElement/querySelector 的推断 |

---

## ⚠️ 常见误区

> [!warning] 误区 1：以为 `getElementById` 一定返回元素
> 不。它返回 `HTMLElement | null`——找不到就是 `null`。直接 `app.appendChild(p)` 会报「可能为 null」，必须用可选链 `app?.appendChild(p)` 或先判空。

> [!warning] 误区 2：`createElement("p")` 得到的是笼统的 `HTMLElement`
> 错。靠泛型重载 + `HTMLElementTagNameMap`，`createElement("p")` 被精确推断为 `HTMLParagraphElement`，`createElement("a")` 为 `HTMLAnchorElement`。

> [!warning] 误区 3：`children` 和 `childNodes` 可以互换
> 不行。`children` 只含元素（HTMLCollection），`childNodes` 含所有节点包括文本节点（NodeList）。文本节点会让两者长度不同——这是常见 bug 来源。

> [!warning] 误区 4：`as HTMLInputElement` 就能高枕无忧
> 断言只是「告诉 TS 相信你」，不做运行时检查。若元素实际不是输入框，`.value` 会是 `undefined`。严谨做法还要判空并验证类型，详见 [[01-ASPNET核心|ASP.NET Core]] 教程里的用法。

> [!warning] 误区 5：`querySelectorAll` 返回数组
> 不完全是。它返回 `NodeListOf<E>`，只有 `length`、`item()`、`forEach()` 和数字索引——没有 `map`/`filter` 等数组方法（虽然行为很像数组）。

---

## ✏️ 巩固例题（5 道）

> [!note] 说明
> 前 2 题基础、中间 2 题进阶、最后 1 题综合。建议先独立思考，再展开答案。

### 第 1 题 · 简述

`getElementById` 的返回类型是什么？为什么示例代码要用 `app?.appendChild(p)`？

> [!quote]- 答案与解析
> **答案：** 返回 `HTMLElement | null`。因为方法运行前不能确定能否找到元素，找不到就返回 `null`。
>
> 用 `app?.appendChild(p)` 是因为 `app` 可能为 `null`——可选链在 `app` 为 `null` 时短路，不会抛出「Cannot read property of null」错误。
>
> 解析：这是 TS 帮你「记住失败可能性」的典型，强制你处理 null 情况。

### 第 2 题 · 简述

`const p = document.createElement("p")` 中，`p` 的类型是什么？TS 怎么推断出来的？

> [!quote]- 答案与解析
> **答案：** `p` 是 `HTMLParagraphElement`。
>
> TS 通过 `createElement` 的泛型重载推断：`K extends keyof HTMLElementTagNameMap`，返回值 `HTMLElementTagNameMap[K]`。传入 `"p"`，TS 推断 `K = "p"`，查映射得 `HTMLElementTagNameMap["p"] = HTMLParagraphElement`。
>
> 解析：无需手写泛型参数——TS 从实参推断 K，这是泛型推断的经典应用。

### 第 3 题 · 简述

`HTMLElement`、`Element`、`Node` 三者的继承关系是什么？为什么 `appendChild` 定义在 Node 上？

> [!quote]- 答案与解析
> **答案：** `HTMLElement` 继承 `Element`，`Element` 继承 `Node`（即 `Node ← Element ← HTMLElement ← 具体元素如 HTMLParagraphElement`）。
>
> `appendChild` 定义在 `Node` 上，因为「追加子节点」是所有节点共有的能力——不只是 HTML 元素，文本节点、文档节点等也是 Node。把它放在最基础的接口上，所有子类型都能用，这就是原型式继承的价值。
>
> 解析：`appendChild<T extends Node>(newChild: T): T` 的泛型 T 约束到 Node，正是这个继承结构的体现。

### 第 4 题 · 简述

有 HTML：`<div><p>Hello</p>TypeScript!</div>`。`div.children` 和 `div.childNodes` 的长度分别是多少？为什么？

> [!quote]- 答案与解析
> **答案：**
> - `div.children`：`HTMLCollection(1)`，只有那个 `<p>` 元素；
> - `div.childNodes`：`NodeList(2)`，包含 `<p>` 元素和文本节点 `TypeScript!`。
>
> 原因：`children` 只返回**元素**（HTMLElement），文本不算；`childNodes` 返回所有**节点**，包括文本节点。文本 `TypeScript!` 是一个字面 `Node`，不是 HTMLElement，所以只在 `childNodes` 里出现。
>
> 解析：这是 DOM 里最常见的差异之一，处理不当会导致「为什么多了一个子节点」的 bug。

### 第 5 题 · 简述

结合 `createElement`、`getElementById`、`querySelectorAll`，说明 TS 的 DOM 类型定义如何让代码更安全。并解释为什么 `querySelector("li")` 比 `getElementsByTagName("li")[0]` 类型更精确。

> [!quote]- 答案与解析
> **答案：**
>
> **安全性提升：**
> - `createElement("p")` → 精确 `HTMLParagraphElement`，能补全 p 专属属性；
> - `getElementById` → `HTMLElement | null`，强制处理「找不到」的情况；
> - `querySelectorAll("li")` → `NodeListOf<HTMLLIElement>`，元素类型精确、可遍历。
>
> 这些类型让错误（如空引用、拼错属性）在**编译时**就被发现，而非运行时崩溃。
>
> **`querySelector` 更精确的原因：** `querySelector` 有泛型重载 `querySelector<K extends keyof HTMLElementTagNameMap>(selectors: K): HTMLElementTagNameMap[K] | null`，传 `"li"` 会推断返回 `HTMLLIElement | null`。而 `getElementsByTagName` 返回的是 `HTMLCollectionOf<Element>`（较笼统的 `Element`），类型精度不如前者。
>
> 解析：类型定义的价值在于「把运行时的不确定性提前到编译时暴露」，这正是 TS 操作 DOM 的核心优势。

---

> [!success] 完成本篇！
> 你已经学会用类型视角重新审视 DOM API。至此「教程」前 3 篇读完：[[01-ASPNET核心|ASP.NET Core]] 搭建 .NET 前端、[[02-Gulp|Gulp]] 构建流水线、本篇 DOM 类型操作。想回模块体系继续深入，可回到 [[01-模块介绍|01 · 模块介绍]]。
