---
title: "03 · JSDoc 参考资料"
aliases:
  - Supported JSDoc Types
  - JSDoc 标签大全
tags:
  - TypeScript
  - JavaScript
  - JSDoc
  - 参考手册
source: https://ts.nodejs.cn/docs/handbook/jsdoc-supported-types.html
category: JavaScript
order: 03
---

# 03 · JSDoc 参考资料

> [!abstract] 一句话概括
> 一份**标签速查手册**：列出 TypeScript 在 JS 文件里支持的 JSDoc 标签与类型语法——从 `@type`、`@param`、`@returns`，到 `@typedef`、`@template`、`@satisfies`，再到类修饰符与文档标签。它让你不写 `.ts` 也能用注释表达出几乎完整的类型系统。

> [!info] 本篇定位
> 「JavaScript」专题的**工具书**，供写 JSDoc 时按需查阅。建议先看 [[01-使用TS的JS项目|使用 TS 的 JS 项目]] 了解用途，遇到具体标签再回查。推断背景见 [[02-类型检查JS文件|类型检查 JS 文件]]。

---

## 🗺️ 本篇知识地图

```mermaid
flowchart TD
    A["TS 支持的 JSDoc"] --> B["类型<br/>@type/@param/@returns"]
    A --> C["复用与泛型<br/>@typedef/@callback/@template/@satisfies"]
    A --> D["导入<br/>import()/@import"]
    A --> E["类<br/>修饰符/@extends/@implements/@this"]
    A --> F["文档<br/>@deprecated/@see/@link"]
    A --> G["其他<br/>@enum + 旧版同义词"]
```

---

## 一、总览：支持哪些标签

> [!question] 思考题
> JSDoc 标签那么多，TS 到底认哪些？写在 `.ts` 和 `.js` 里有区别吗？

官网给出分类清单，并附两条重要note：**未列出的标签（如 `@async`）尚不支持**；**在 `.ts` 文件中仅支持「文档标签」**，其余标签只在 `.js` 文件中生效。

| 分类 | 支持的标签 |
| :--- | :--- |
| 类型 | `@type`、`@import`、`@param`（`@arg`/`@argument`）、`@returns`（`@return`）、`@typedef`、`@callback`、`@template`、`@satisfies` |
| 类 | `@public`/`@private`/`@protected`/`@readonly`、`@override`、`@extends`（`@augments`）、`@implements`、`@class`（`@constructor`）、`@this` |
| 文档 | `@deprecated`、`@see`、`@link` |
| 其他 | `@enum`、`@author` |

> [!important] 语义基调
> 这些标签的语义通常与 jsdoc.app 上一致，或是其超集。可用 TS playground 探索。

---

## 二、@type：引用的基石

### 2.1 基本用法

`@type` 引用类型：原始类型（`string`/`number`）、TS 中声明的（全局或导入）、或 `@typedef` 声明的。可用大多数 JSDoc 语法以及**任何 TS 语法**（从 `string` 到条件类型）：

```typescript
/** @type {string} */
var s;
/** @type {PromiseLike<string>} */
var promisedString;

// You can specify an HTML Element with DOM properties
/** @type {HTMLElement} */
var myElement = document.querySelector(selector);
```

### 2.2 联合、数组与对象字面量

```typescript
/** @type {string | boolean} */
var sb;

/** @type {number[]} */ var ns;              // TypeScript 语法
/** @type {Array.<number>} */ var jsdoc;     // JSDoc 语法
/** @type {Array<number>} */ var nas;        // TypeScript 泛型

/** @type {{ a: string, b: number }} */
var var9;
```

> [!tip] 解读
> 数组三种写法编译器都懂；对象字面量类型用双花括号 `{{ a: string }}` 表达。

### 2.3 索引签名与函数类型

```typescript
/** @type {Object.<string, number>} */ var stringToNumber;  // { [x: string]: number }
/** @type {Object.<number, object>} */ var arrayLike;       // { [x: number]: any }
/** @type {(s: string, b: boolean) => number} */ var sbn2;  // 亦可原 Closure 语法 function(string, boolean): number
```

### 2.4 类型转换与 const 断言

TS 借用 Closure 的转换语法——在括号表达式前加 `@type` 即可转换：

```typescript
/** @type {number | string} */
var numberOrString = Math.random() < 0.5 ? "hello" : 100;
var typeAssertedNumber = /** @type {number} */ (numberOrString);

let one = /** @type {const} */(1);   // 转成 const
```

---

## 三、@param、@returns 与 @typedef

### 3.1 @param 与 @returns

`@param` 用与 `@type` 相同的类型语法，但多一个参数名；参数名用方括号包裹表示可选：

```typescript
/**
 * @param {string}  p1 - A string param.
 * @param {string=} p2 - An optional param (Google Closure syntax)
 * @param {string} [p3] - Another optional param (JSDoc syntax).
 * @param {string} [p4="test"] - An optional param with a default value
 * @returns {string} This is the result
 */
function stringsStringStrings(p1, p2, p3, p4) {
  // TODO
}
```

> [!tip] 解读
> 可选参数两种写法：`string=`（Closure）与 `[p3]`（JSDoc）；`[p4="test"]` 可带默认值。`@return` 与 `@returns` 等价。另 `@param` 也能描述一次性对象类型，嵌套属性名带参数名前缀，如 `@param {string} options.prop1`。

### 3.2 @typedef 与 @callback

`@typedef` 定义复杂对象类型，用 `@property`/`@prop` 列属性：

```typescript
/**
 * @typedef {Object} SpecialType - creates a new type named 'SpecialType'
 * @property {string} prop1 - a string property of SpecialType
 * @property {number} prop2 - a number property of SpecialType
 * @property {number=} prop3 - an optional number property
 * @prop {number} [prop4] - an optional number property
 */

/** @type {SpecialType} */
var specialTypeObject;
```

`@callback` 类似 `@typedef`，但指定的是**函数类型**：

```typescript
/**
 * @callback Predicate
 * @param {string} data
 * @param {number} [index]
 * @returns {boolean}
 */

/** @type {Predicate} */
const ok = (s) => !(s.length % 2);
```

> [!tip] 一行版
> 也可用 TS 语法压缩成单行：`@typedef {{ prop1: string, prop3?: number }} SpecialType`、`@typedef {(data: string, index?: number) => boolean} Predicate`。

---

## 四、泛型、satisfies 与导入

### 4.1 @template

`@template` 声明类型参数，创建通用函数、类或类型；可用 `@template T,U,V` 声明多个，`@template {string} K` 加约束（列表第一个被约束），`@template [T=object]` 设默认值：

```typescript
/**
 * @template T
 * @param {T} x - A generic parameter that flows through to the return type
 * @returns {T}
 */
function id(x) {
  return x;
}
```

### 4.2 @satisfies

`@satisfies` 提供 TS 后缀 `satisfies` 的能力：声明值**实现了某类型**，但**不影响该值的类型**（保留更精确推断）：

```typescript
// @ts-check
/**
 * @typedef {"hello world" | "Hello, world"} WelcomeMessage
 */

/** @satisfies {WelcomeMessage} */
const message = "hello world"

/** @satisfies {WelcomeMessage} */
const failingMessage = "Hello world!"   // 不符合，报错
```

> [!important] 与 @type 的区别
> `@type` 会把值的类型**改成**标注类型（可能丢失字面量精度）；`@satisfies` 只做「是否相符」检查，**保留值原本的精确类型**。

### 4.3 导入类型

用 `import()` 从其他文件导入声明（TS 特有），`@import` 标签也可引用导出内容：

```typescript
// @filename: types.d.ts
export type Pet = { name: string };

// @filename: main.js
/**
 * @param {import("./types").Pet} p
 */
function walk(p) {
  console.log(`Walking ${p.name}...`);
}
```

也可写 `/** @import {Pet} from "./types" */`，随后即可用 `@type {Pet}` 引用。

> [!warning] 只在注释中可用
> 这些标签**不在运行时导入文件**，带入的符号只能用于类型检查。`/** @import { Dog } from "./dog.js" */ const d = new Dog();` 会报错。

---

## 五、类相关标签

### 5.1 类声明与修饰符

类可声明为 ES6 类；`@public`/`@private`/`@protected` 与 TS 同名修饰符作用相同：

```typescript
// @ts-check
class Car {
  constructor() {
    /** @private */
    this.identifier = 100;
  }
  printIdentifier() {
    console.log(this.identifier);
  }
}
const c = new Car();
console.log(c.identifier);   // 报错：private 不可外部访问
```

- `@public`：任意位置可访问（默认，可省略）；
- `@private`：仅所在类内可用；
- `@protected`：仅所在类及派生子类可用。

`@readonly` 确保属性仅在初始化期间写入，用 `/** @readonly */ this.identifier = 100;` 标注即可。注意：`@public`/`@private`/`@protected` 在构造函数中不起作用。

### 5.2 @override、@extends、@implements、@constructor、@this

```typescript
class D extends C {
  /** @override */
  m() { }
}

/**
 * @template T
 * @extends {Set<T>}
 */
class SortableSet extends Set {}

/** @implements {Print} */
class TextBook { print() {} }
```

- `@override`：标记重写基类方法，配合 `noImplicitOverride: true` 检查；
- `@extends`：JS 继承泛型基类时传类型参数，**仅适用于类**；
- `@implements`：JS 里实现 TS 接口；
- `@constructor`：让构造函数检查更严格、建议更准确（**既可调用又可构造的函数不能用**）；
- `@this`：无上下文时显式指定 `this` 类型：

```typescript
/**
 * @this {HTMLElement}
 * @param {*} e
 */
function callbackForLater(e) {
  this.clientHeight = parseInt(e); // should be fine!
}
```

> [!warning] 可见前提
> `@constructor` 相关错误信息**仅在启用 JSConfig 且 `checkJs` 的代码库中才会出现**。

---

## 六、文档与其他标签

### 6.1 @deprecated、@see、@link

- `@deprecated`：标记弃用，编辑器以删除线显示；
- `@see`：链接程序中其他名称，如 `/** @see Box for implementation details */`；
- `@link`：类似 `@see`，但可嵌在其他标签内：

```typescript
type Box<T> = { t: T }
/** @returns A {@link Box} containing the parameter. */
function box<U>(u: U): Box<U> {
  return { t: u };
}
```

### 6.2 @enum 与 @author

`@enum` 创建对象字面量，成员均为指定类型且**不允许其他成员**（为兼容 Closure）。与 TS 的 `enum` 不同且更简单，但可以是任何类型：

```typescript
/** @enum {number} */
const JSDocState = {
  BeginningOfLine: 0,
  SawAsterisk: 1,
  SavingComments: 2,
};
JSDocState.SawAsterisk;
```

`@author` 指定作者，**邮箱要用尖括号括住**，否则 `@example` 会被解析成新标签。

---

## 七、不支持的模式与旧版同义词

对象字面量里属性后缀 `=` 表示可选是**错误**的，应在属性名后用 `?`：`{ a: string, b: number= }` ✗ / `{ a: string, b?: number }` ✓。`?number` 只在 `strictNullChecks` 时有意义，TS 原生写法是 `number | null`；`!number` 无意义，视为 `number`。不支持的标签（`@memberof`/`@yields`/`@member`）会被直接忽略。

为兼容旧 JS 代码，一些常见类型是别名（TS 里大写版本是封装类型，几乎总用错）：

| 旧写法 | 视为 | 旧写法 | 视为 |
| :--- | :--- | :--- | :--- |
| `String` | `string` | `function` | `Function` |
| `Number` / `Boolean` | `number` / `boolean` | `array` | `Array<any>` |
| `Void`/`Undefined`/`Null` | `void`/`undefined`/`null` | `promise` | `Promise<any>` |
| `Object` / `object` | `any` | — | — |

> [!warning] noImplicitAny 的影响
> 当 `noImplicitAny: true` 时，最后四个别名（`array`、`promise`、`Object`、`object`）会被关闭。

---

## 📌 核心要点速查

| 标签 | 用途 | 关键语法 |
| :--- | :--- | :--- |
| `@type` | 引用类型 | `@type {string \| boolean}` |
| `@param`/`@returns` | 参数/返回 | `@param {string} [p]` |
| `@typedef` | 定义复杂类型 | 配合 `@property` |
| `@callback` | 定义函数类型 | `@callback Predicate` |
| `@template` | 泛型 | `@template T` |
| `@satisfies` | 检查符合但不改类型 | `@satisfies {T}` |
| `import()` / `@import` | 导入类型 | `import("./types").Pet` |
| 类修饰符 | 可见性/只读 | `@private`/`@readonly` |
| `@extends`/`@implements` | 继承/实现 | `@extends {Set<T>}` |
| `@deprecated`/`@see`/`@link` | 文档 | 编辑器友好 |
| `@enum` | 封闭对象字面量 | `@enum {number}` |

---

## ⚠️ 常见误区

> [!warning] 误区 1：所有 JSDoc 标签在 .ts 里都能用
> 错。`.ts` 文件中**仅支持文档标签**（`@deprecated`/`@see`/`@link`），其余只在 `.js` 中支持。

> [!warning] 误区 2：`@import` 会真的导入模块
> 不会。它只在注释中带入类型符号供检查，运行时无法 `new`。

> [!warning] 误区 3：`@satisfies` 和 `@type` 一样
> 不一样。`@type` 改变值的类型；`@satisfies` 只检查符合性、**保留精确类型**。

> [!warning] 误区 4：对象可选属性写成 `b: number=`
> 错。这是不支持的模式；正确写法是属性名后加 `?`：`b?: number`。

---

## ✏️ 巩固例题（5 道）

> [!note] 说明
> 前 2 题基础、中间 2 题进阶、最后 1 题综合。建议先独立思考，再展开答案。

### 第 1 题 · @type

用 JSDoc 声明变量 `x` 类型为 `string | boolean`，并说明数组有哪几种写法。

> [!quote]- 答案与解析
> **答案：**
> ```typescript
> /** @type {string | boolean} */
> var x;
> ```
> 数组写法有 `number[]`（TS）、`Array.<number>`（JSDoc）、`Array<number>`（TS 泛型）三种，编译器都能理解。
>
> 解析：`@type` 支持大多数 JSDoc 语法以及任何 TS 语法，是书写类型的基础标签。

### 第 2 题 · 可选参数

写出函数 JSDoc：`p1` 必填字符串、`p2` 可选、`p3` 可选带默认值 `"test"`，返回字符串。

> [!quote]- 答案与解析
> **答案：**
> ```typescript
> /**
>  * @param {string} p1
>  * @param {string} [p2]
>  * @param {string} [p3="test"]
>  * @returns {string}
>  */
> function f(p1, p2, p3) {}
> ```
>
> 解析：可选参数用 `[name]` 包裹，`[name=default]` 可带默认值；另有 Closure 语法 `string=`。`@return` 与 `@returns` 等价。

### 第 3 题 · @typedef 与 @callback

分别用 `@typedef` 和 `@callback` 定义一个含 `name` 属性的对象类型，和一个 `(data: string) => boolean` 的函数类型。

> [!quote]- 答案与解析
> **答案：**
> ```typescript
> /**
>  * @typedef {object} Person
>  * @property {string} name
>  */
>
> /**
>  * @callback Predicate
>  * @param {string} data
>  * @returns {boolean}
>  */
> ```
>
> 解析：`@typedef` 配 `@property` 定义对象类型；`@callback` 定义函数类型。也可一行写：`@typedef {{ name: string }} Person`、`@typedef {(data: string) => boolean} Predicate`。

### 第 4 题 · 泛型与 satisfies

说明 `@template T` 与 `@satisfies` 各自作用，并各举一例。

> [!quote]- 答案与解析
> **答案：**
> - `@template T` 声明类型参数，创建通用函数/类：
>   ```typescript
>   /** @template T @param {T} x @returns {T} */
>   function id(x) { return x; }
>   ```
> - `@satisfies` 检查值符合某类型但不改变其推断：
>   ```typescript
>   /** @satisfies {WelcomeMessage} */
>   const message = "hello world"
>   ```
>
> 解析：`@template` 对应 TS 泛型；`@satisfies` 对应 TS 的 `satisfies`，与 `@type` 的区别是保留字面量精确类型。

### 第 5 题 · 融会贯通

给一个 JS 类库补 JSDoc：类 `SortableSet` 继承泛型 `Set<T>`，有私有只读属性 `id`，重写基类 `add`，某回调的 `this` 是 `HTMLElement`。写出关键 JSDoc，并指出错误信息可见条件。

> [!quote]- 答案与解析
> **答案：**
> ```typescript
> /**
>  * @template T
>  * @extends {Set<T>}
>  */
> class SortableSet extends Set {
>   constructor() {
>     /** @private @readonly */
>     this.id = 100;
>   }
>   /** @override */
>   add(v) { return super.add(v); }
> }
>
> /**
>  * @this {HTMLElement}
>  * @param {*} e
>  */
> function cb(e) {
>   this.clientHeight = parseInt(e);
> }
> ```
>
> 解析：`@extends {Set<T>}` 传泛型参数（仅类适用）；`@private`+`@readonly` 控可见性与只读；`@override` 配 `noImplicitOverride: true` 检查；`@this` 指定 `this`。错误信息**仅在启用 JSConfig 且 `checkJs` 的代码库中出现**。

---

> [!success] 完成本篇！
> 下一篇推荐阅读 [[04-从js创建dts|04 · 从 JS 创建 d.ts]]，了解如何把这些 JSDoc 信息通过编译器直接生成 `.d.ts` 声明文件。
