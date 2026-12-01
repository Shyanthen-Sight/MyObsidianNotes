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
> 这是一份**标签速查手册**：列出 TypeScript 在 JS 文件里支持的所有 JSDoc 标签与类型语法——从最常用的 `@type`、`@param`、`@returns`，到 `@typedef`、`@template`、`@satisfies`，再到类修饰符与文档标签。它让你在不写 `.ts` 的情况下，用注释表达出几乎完整的类型系统。

> [!info] 本篇定位
> 「JavaScript」专题的**工具书**，供写 JSDoc 时按需查阅。它不是线性教程——建议先看 [[01-使用TS的JS项目|使用 TS 的 JS 项目]] 了解 JSDoc 的用途，遇到具体标签再回这里查。推断规则背景见 [[02-类型检查JS文件|类型检查 JS 文件]]。

---

## 🗺️ 本篇知识地图

```mermaid
flowchart TD
    A["TS 支持的 JSDoc"] --> B["类型标签<br/>@type/@param/@returns"]
    A --> C["复用与泛型<br/>@typedef/@callback/@template/@satisfies"]
    A --> D["导入类型<br/>import()/@import"]
    A --> E["类标签<br/>@public/@private/@readonly/@override<br/>@extends/@implements/@constructor/@this"]
    A --> F["文档标签<br/>@deprecated/@see/@link"]
    A --> G["其他<br/>@enum/@author"]
    A --> H["不支持/同义词<br/>不支持标签/旧版别名"]
```

---

## 一、总览：支持哪些标签

> [!question] 思考题
> JSDoc 标签那么多，TS 到底认哪些？写在 `.ts` 文件里和 `.js` 文件里有区别吗？

官网给出分类清单，并附两条重要note：

- **未列出的标签（如 `@async`）尚不受支持**；
- **在 `.ts` 文件中仅支持「文档标签」**，其余标签只在 `.js` 文件中支持。

| 分类 | 标签 |
| :--- | :--- |
| 类型 | `@type`、`@import`、`@param`（`@arg`/`@argument`）、`@returns`（`@return`）、`@typedef`、`@callback`、`@template`、`@satisfies` |
| 类 | `@public`/`@private`/`@protected`/`@readonly`、`@override`、`@extends`（`@augments`）、`@implements`、`@class`（`@constructor`）、`@this` |
| 文档 | `@deprecated`、`@see`、`@link` |
| 其他 | `@enum`、`@author` |

> [!important] 含义基调
> 这些标签的语义通常与 [jsdoc.app](https://jsdoc.app) 上一致，或是其超集。可以用 TS 的 playground 探索 JSDoc 支持。

---

## 二、@type：引用的基石

### 2.1 基本用法

`@type` 用来引用类型。类型可以是：①原始类型（`string`/`number`）；②TS 声明中声明的（全局或导入）；③`@typedef` 声明的。

你可以使用大多数 JSDoc 类型语法以及**任何 TypeScript 语法**（从 `string` 到条件类型）：

```typescript
/**
 * @type {string}
 */
var s;
 
/** @type {Window} */
var win;
 
/** @type {PromiseLike<string>} */
var promisedString;
 
// You can specify an HTML Element with DOM properties
/** @type {HTMLElement} */
var myElement = document.querySelector(selector);
element.dataset.myData = "";
```

### 2.2 联合、数组与对象字面量

联合类型：

```typescript
/**
 * @type {string | boolean}
 */
var sb;
```

数组的三种写法：

```typescript
/** @type {number[]} */
var ns;
/** @type {Array.<number>} */
var jsdoc;
/** @type {Array<number>} */
var nas;
```

对象字面量类型：

```typescript
/** @type {{ a: string, b: number }} */
var var9;
```

### 2.3 索引签名与函数类型

映射/类数组对象（字符串和数字索引签名）：

```typescript
/**
 * A map-like object that maps arbitrary `string` properties to `number`s.
 *
 * @type {Object.<string, number>}
 */
var stringToNumber;
 
/** @type {Object.<number, object>} */
var arrayLike;
```

> [!tip] 解读
> `Object.<string, number>` 等价于 TS 的 `{ [x: string]: number }`，`Object.<number, object>` 等价于 `{ [x: number]: any }`。编译器两种语法都懂。

函数类型（Closure 与 TS 两种语法）：

```typescript
/** @type {function(string, boolean): number} Closure syntax */
var sbn;
/** @type {(s: string, b: boolean) => number} TypeScript syntax */
var sbn2;
```

未指定的 `Function` 类型：

```typescript
/** @type {Function} */
var fn7;
/** @type {function} */
var fn6;
```

Closure 的其他类型：

```typescript
/**
 * @type {*} - can be 'any' type
 */
var star;
/**
 * @type {?} - unknown type (same as 'any')
 */
var question;
```

### 2.4 类型转换与 const 断言

TS 借用了 Google Closure 的转换语法——在括号表达式前加 `@type` 即可转换类型：

```typescript
/**
 * @type {number | string}
 */
var numberOrString = Math.random() < 0.5 ? "hello" : 100;
var typeAssertedNumber = /** @type {number} */ (numberOrString);
```

甚至能像 TS 一样转成 `const`：

```typescript
let one = /** @type {const} */(1);
```

---

## 三、导入类型

### 3.1 import() 类型

可以从其他文件导入声明（TS 特有，非 JSDoc 标准）：

```typescript
// @filename: types.d.ts
export type Pet = {
  name: string,
};
 
// @filename: main.js
/**
 * @param {import("./types").Pet} p
 */
function walk(p) {
  console.log(`Walking ${p.name}...`);
}
```

当你不知道某值的类型、或其类型太大懒得写时，用 `typeof import()` 取模块中某值的类型：

```typescript
/**
 * @type {typeof import("./accounts").userAccount}
 */
var x = require("./accounts").userAccount;
```

### 3.2 @import 标签

`@import` 让我们引用其他文件的导出内容：

```typescript
/**
 * @import {Pet} from "./types"
 */
 
/**
 * @type {Pet}
 */
var myPet;
myPet.name;
```

> [!warning] 只在注释中可用
> `@import` 这类标签**并不在运行时导入文件**，带入范围的符号只能在 JSDoc 注释里用于类型检查。下面的写法是错误的：
> ```typescript
> // @filename: main.js
> /** @import { Dog } from "./dog.js" */
> const d = new Dog(); // error!
> ```

---

## 四、@param 与 @returns

`@param` 使用与 `@type` 相同的类型语法，但多一个参数名。参数名用方括号括起来表示可选：

```typescript
// Parameters may be declared in a variety of syntactic forms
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

返回类型：

```typescript
/**
 * @return {PromiseLike<string>}
 */
function ps() {}
 
/**
 * @returns {{ a: string, b: number }} - May use '@returns' as well as '@return'
 */
function ab() {}
```

> [!tip] 解读
> 可选参数有两种写法：`string=`（Closure 风格）和 `[p3]`（JSDoc 风格）；`[p4="test"]` 还能带默认值。`@return` 与 `@returns` 等价。

---

## 五、@typedef、@callback 与 @param 复用

### 5.1 @typedef 定义复杂类型

```typescript
/**
 * @typedef {Object} SpecialType - creates a new type named 'SpecialType'
 * @property {string} prop1 - a string property of SpecialType
 * @property {number} prop2 - a number property of SpecialType
 * @property {number=} prop3 - an optional number property of SpecialType
 * @prop {number} [prop4] - an optional number property of SpecialType
 * @prop {number} [prop5=42] - an optional number property of SpecialType with default
 */
 
/** @type {SpecialType} */
var specialTypeObject;
specialTypeObject.prop3;
```

第一行可用 `object` 或 `Object`：

```typescript
/**
 * @typedef {object} SpecialType1 - creates a new type named 'SpecialType1'
 * @property {string} prop1 - a string property of SpecialType1
 * @property {number} prop2 - a number property of SpecialType1
 * @property {number=} prop3 - an optional number property of SpecialType1
 */
 
/** @type {SpecialType1} */
var specialTypeObject1;
```

### 5.2 @param 描述一次性对象类型

嵌套属性名必须以参数名作前缀：

```typescript
/**
 * @param {Object} options - The shape is the same as SpecialType above
 * @param {string} options.prop1
 * @param {number} options.prop2
 * @param {number=} options.prop3
 * @param {number} [options.prop4]
 * @param {number} [options.prop5=42]
 */
function special(options) {
  return (options.prop4 || 1001) + options.prop5;
}
```

### 5.3 @callback 定义函数类型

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

也可用 TS 语法在一行 `@typedef` 中声明：

```typescript
/** @typedef {{ prop1: string, prop2: string, prop3?: number }} SpecialType */
/** @typedef {(data: string, index?: number) => boolean} Predicate */
```

---

## 六、@template：泛型

`@template` 声明类型参数，创建通用函数、类或类型：

```typescript
/**
 * @template T
 * @param {T} x - A generic parameter that flows through to the return type
 * @returns {T}
 */
function id(x) {
  return x;
}
 
const a = id("string");
const b = id(123);
const c = id({});
```

多个类型参数（逗号或多个标签）：

```typescript
/**
 * @template T,U,V
 * @template W,X
 */
```

约束（只有列表中第一个类型参数会被约束）：

```typescript
/**
 * @template {string} K - K must be a string or string literal
 * @template {{ serious(): string }} Seriousalizable - must have a serious method
 * @param {K} key
 * @param {Seriousalizable} object
 */
function seriousalize(key, object) {
  // ????
}
```

默认值：

```typescript
/** @template [T=object] */
class Cache {
    /** @param {T} initial */
    constructor(initial) {
    }
}
let c = new Cache()
```

---

## 七、@satisfies

`@satisfies` 提供了 TS 后缀 `satisfies` 操作符的能力：声明一个值**实现了某类型**，但**不影响该值的类型**（保留更精确的推断）：

```typescript
// @ts-check
/**
 * @typedef {"hello world" | "Hello, world"} WelcomeMessage
 */
 
/** @satisfies {WelcomeMessage} */
const message = "hello world"
 
/** @satisfies {WelcomeMessage} */
const failingMessage = "Hello world!"
 
/** @type {WelcomeMessage} */
const messageUsingType = "hello world"
```

> [!tip] 解读
> `@satisfies` 与 `@type` 的区别：`@type` 会把值的类型**改成**标注类型（可能丢失字面量精度）；`@satisfies` 只做「是否符合」的检查，**保留值原本的精确类型**。

---

## 八、类相关标签

### 8.1 类声明与属性修饰符

类可声明为 ES6 类，属性类型可推断或显式设置：

```typescript
class C {
  /**
   * @param {number} data
   */
  constructor(data) {
    // property types can be inferred
    this.name = "foo";
 
    // or set explicitly
    /** @type {string | null} */
    this.title = null;
 
    // or simply annotated, if they're set elsewhere
    /** @type {number} */
    this.size;
 
    this.initialize(data); // Should error, initializer expects a string
  }
  /**
   * @param {string} s
   */
  initialize = function (s) {
    this.size = s.length;
  };
}
 
var c = new C(0);
var result = C(1); // JS 中允许，被视为 any
```

`@public`、`@private`、`@protected` 与 TS 中同名修饰符作用相同：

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
console.log(c.identifier);
```

- `@public`：任意位置可访问（默认，可省略）；
- `@private`：仅在所在类内可用；
- `@protected`：仅所在类及派生子类可用。

> [!warning] 构造函数中无效
> `@public`/`@private`/`@protected` 在构造函数中不起作用。

### 8.2 @readonly

确保属性仅在初始化期间写入：

```typescript
// @ts-check
class Car {
  constructor() {
    /** @readonly */
    this.identifier = 100;
  }
}
```

### 8.3 @override

与 TS 中相同，用于重写基类方法：

```typescript
export class C {
  m() { }
}
class D extends C {
  /** @override */
  m() { }
}
```

在 tsconfig 里设 `noImplicitOverride: true` 来检查覆盖项。

### 8.4 @extends、@implements、@constructor、@this

`@extends`（JS 继承泛型基类时传递类型参数）：

```typescript
/**
 * @template T
 * @extends {Set<T>}
 */
class SortableSet extends Set {
  // ...
}
```

> [!warning] `@extends` 只适用于类，构造函数目前无法扩展类。

`@implements`（实现 TS 接口）：

```typescript
/** @implements {Print} */
class TextBook {
  print() {
    // TODO
  }
}
```

`@constructor`（让构造函数检查更严格、建议更准确）：

```typescript
/**
 * @constructor
 * @param {number} data
 */
function C(data) {
  this.name = "foo";
  /** @type {number} */
  this.size;
  this.initialize(data);
}
```

> [!warning] 注意：错误信息仅在启用 JSConfig 且 `checkJs` 的代码库中才会出现。**既可调用又可构造的函数不能用 `@constructor`。**

`@this`（无上下文时显式指定 `this` 类型）：

```typescript
/**
 * @this {HTMLElement}
 * @param {*} e
 */
function callbackForLater(e) {
  this.clientHeight = parseInt(e); // should be fine!
}
```

---

## 九、文档标签与其他

### 9.1 @deprecated

标记弃用，编辑器中通常以删除线显示，并作为建议性诊断：

```typescript
/** @deprecated */
const apiV1 = {};
const apiV2 = {};
```

### 9.2 @see 与 @link

`@see` 链接到程序中其他名称：

```typescript
type Box<T> = { t: T }
/** @see Box for implementation details */
type Boxify<T> = { [K in keyof T]: Box<T> };
```

`@link` 类似但可用在其他标签内：

```typescript
type Box<T> = { t: T }
/** @returns A {@link Box} containing the parameter. */
function box<U>(u: U): Box<U> {
  return { t: u };
}
```

### 9.3 @enum

`@enum` 创建对象字面量，成员都是指定类型且**不允许其他成员**（为兼容 Closure 设计）：

```typescript
/** @enum {number} */
const JSDocState = {
  BeginningOfLine: 0,
  SawAsterisk: 1,
  SavingComments: 2,
};
JSDocState.SawAsterisk;
```

与 TS 的 `enum` 不同且更简单，但**可以是任何类型**：

```typescript
/** @enum {function(number): number} */
const MathFuncs = {
  add1: (n) => n + 1,
  id: (n) => -n,
  sub1: (n) => n - 1,
};
MathFuncs.add1;
```

### 9.4 @author

```typescript
/**
 * Welcome to awesome.ts
 * @author Ian Awesome <i.am.awesome@example.com>
 */
```

> [!warning] 记得用尖括号括住邮箱，否则 `@example` 会被解析为新标签。

---

## 十、不支持的模式与旧版同义词

### 10.1 不支持的模式

对象字面量里属性类型后缀 `=` 表示可选是**错误**的，应在属性名后用 `?`：

```typescript
/**
 * @type {{ a: string, b: number= }}
 */
var wrong;
/**
 * Use postfix question on the property name instead:
 * @type {{ a: string, b?: number }}
 */
var right;
```

可空类型 `?number` 只在启用 `strictNullChecks` 时有意义；TS 原生语法是联合类型 `number | null`。不可为 null 的 `!number` 没有意义，视为 `number`。

### 10.2 不支持的标签

TS 会忽略任何不支持的标签。以下标签有未解决的问题支持：`@memberof`、`@yields`、`@member`。

### 10.3 旧版类型同义词

为兼容旧 JS 代码，一些常见类型是别名。例如 `String` 视为 `string` 的别名（TS 里大写版本是封装类型，几乎总用错）：

| 旧写法 | 视为 |
| :--- | :--- |
| `String` | `string` |
| `Number` / `Boolean` | `number` / `boolean` |
| `Void` / `Undefined` / `Null` | `void` / `undefined` / `null` |
| `function` | `Function` |
| `array` | `Array<any>` |
| `promise` | `Promise<any>` |
| `Object` / `object` | `any` |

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

> [!warning] 误区 1：所有 JSDoc 标签在 .ts 文件里都能用
> 错。`.ts` 文件里**仅支持文档标签**（`@deprecated`/`@see`/`@link`），其余标签只在 `.js` 文件中支持。

> [!warning] 误区 2：`@import` 会真的导入模块
> 不会。它只在注释中带入类型符号供检查，不能在运行时 `new`。

> [!warning] 误区 3：`@satisfies` 和 `@type` 一样
> 不一样。`@type` 会改变值的类型；`@satisfies` 只检查符合性、**保留精确类型**。

> [!warning] 误区 4：对象可选属性写成 `b: number=`
> 错。这是不支持的模式；正确写法是属性名后加 `?`：`b?: number`。

---

## ✏️ 巩固例题（5 道）

> [!note] 说明
> 前 2 题基础、中间 2 题进阶、最后 1 题综合。建议先独立思考，再展开答案。

### 第 1 题 · @type

用 JSDoc 声明一个变量 `x`，使其类型为 `string | boolean`，并说明可以用哪些数组语法。

> [!quote]- 答案与解析
> **答案：**
> ```typescript
> /** @type {string | boolean} */
> var x;
> ```
> 数组语法有 `number[]`（TS）、`Array.<number>`（JSDoc）、`Array<number>`（TS）三种，编译器都能理解。
>
> 解析：`@type` 支持大多数 JSDoc 语法以及任何 TS 语法（直到条件类型），是从原始类型到复杂类型的基础标签。

### 第 2 题 · 可选参数

写出一个函数 JSDoc：参数 `p1` 必填字符串，`p2` 可选（JSDoc 语法），`p3` 可选带默认值 `"test"`，返回字符串。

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

分别用 `@typedef` 和 `@callback` 定义一个有 `name` 属性的对象类型，和一个 `(data: string) => boolean` 的函数类型。

> [!quote]- 答案与解析
> **答案：**
> ```typescript
> /**
>  * @typedef {object} Person
>  * @property {string} name
>  */
> /** @type {Person} */
> var p;
>
> /**
>  * @callback Predicate
>  * @param {string} data
>  * @returns {boolean}
>  */
> /** @type {Predicate} */
> const ok = (s) => !!s;
> ```
>
> 解析：`@typedef` 配 `@property` 定义对象类型；`@callback` 定义函数类型。也可用一行 TS 语法：`@typedef {{ name: string }} Person` 与 `@typedef {(data: string) => boolean} Predicate`。

### 第 4 题 · 泛型与 satisfies

说明 `@template T` 与 `@satisfies` 各自的作用，并各举一例。

> [!quote]- 答案与解析
> **答案：**
> - `@template T` 声明类型参数，创建通用函数/类：
>   ```typescript
>   /** @template T @param {T} x @returns {T} */
>   function id(x) { return x; }
>   ```
> - `@satisfies` 检查值符合某类型但不改变其推断类型：
>   ```typescript
>   /** @satisfies {WelcomeMessage} */
>   const message = "hello world"
>   ```
>
> 解析：`@template` 对应 TS 的泛型；`@satisfies` 对应 TS 的 `satisfies` 操作符，与 `@type` 的区别是保留字面量的精确类型。

### 第 5 题 · 融会贯通

你要给一个 JS 类库补 JSDoc：类 `SortableSet` 继承泛型 `Set<T>`，有个私有属性 `id`（仅初始化时写入），重写基类的 `add` 方法，且有个方法参数 `e` 的 `this` 是 `HTMLElement`。请写出关键 JSDoc，并指出错误信息能在什么条件下看到。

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
> function callbackForLater(e) {
>   this.clientHeight = parseInt(e);
> }
> ```
>
> 解析：`@extends {Set<T>}` 传递泛型参数（仅适用于类）；`@private`+`@readonly` 控制可见性与只读；`@override` 标记重写（配合 `noImplicitOverride: true` 检查）；`@this` 在无上下文时指定 `this` 类型。官网note：相关错误信息**仅在启用 JSConfig 且 `checkJs` 的代码库中才会出现**。

---

> [!success] 完成本篇！
> 下一篇推荐阅读 [[04-从js创建dts|04 · 从 JS 创建 d.ts]]，了解如何把这些 JSDoc 信息通过编译器直接生成 `.d.ts` 声明文件。
