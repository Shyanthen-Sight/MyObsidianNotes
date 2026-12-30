---
title: "01 · 模块 d.ts"
aliases:
  - Module .d.ts Template
  - 模块声明模板
tags:
  - TypeScript
  - d.ts模板
  - 模块
  - 声明文件
source: https://ts.nodejs.cn/docs/handbook/declaration-files/templates/module-d-ts.html
category: d.ts模板
order: 01
---

# 01 · 模块 d.ts

> [!abstract] 一句话概括
> 真正的 JS 模块导出什么，`.d.ts` 就要声明什么。本篇用一组「**JS 写法 vs 声明写法**」对照，讲清常见 CommonJS/ES 模块模式怎么翻译：命名导出、默认导出、函数带属性、导出类型、命名空间合并、UMD 全局。文末还给出一份可直接复用的模块声明模板。

> [!info] 本篇定位
> 「d.ts 模板」系列的开篇，面向**为模块写声明文件**的作者。它是 [[03-库结构|库结构]] 判定「这是模块库」之后的具体落地，语法套路参考 [[02-声明参考手册|声明参考手册]]。若模块还能当函数/类用，可延伸看 `module-function` / `module-class` 模板。

---

## 🗺️ 本篇知识地图

```mermaid
flowchart TD
    A["模块 .d.ts 模板"] --> B["常见 CommonJS 模式<br/>module.exports"]
    B --> C["命名导出<br/>export function / const"]
    B --> D["默认导出<br/>export = / declare const"]
    B --> E["函数带属性<br/>declare function + namespace"]
    A --> F["处理多种引用导入"]
    A --> G["模块中的类型<br/>export type + 泛型"]
    G --> H["命名空间<br/>declare namespace 合并"]
    A --> I["可选全局用法<br/>export as namespace"]
    A --> J["参考模板 + 布局 + 测试"]
```

---

## 一、从 JS 对照写出声明

> [!question] 思考题
> 一段用 `module.exports = { ... }` 导出的 JS 代码，怎么变成一份干净的 `.d.ts`？

核心方法：**看运行时导出了什么，就声明什么**。官网通篇用「JS ↔ DTS」对照来演示。

### 1.1 命名导出

CommonJS 模块用 `module.exports` 描述导出值。下面这个模块导出一个函数和一个数值常量：

```typescript
const maxInterval = 12;

function getArrayLength(arr) {
  return arr.length;
}

module.exports = {
  getArrayLength,
  maxInterval,
};
```

对应的 `.d.ts`：

```typescript
export function getArrayLength(arr: any[]): number;
export const maxInterval: 12;
```

> [!tip] 解读
> 注意两点：`.d.ts` 语法**故意长得像 ES 模块**（用 `export`）；`maxInterval` 的值是字面量 `12`，声明里也写成字面量类型 `12`——保留了常量精度。TypeScript 的在线运行环境能直接显示一段 JS 的 `.d.ts` 等效内容。

如果 JS 本来就用 ES 模块：

```typescript
export function getArrayLength(arr) {
  return arr.length;
}
```

声明更简单：

```typescript
export function getArrayLength(arr: any[]): number;
```

---

## 二、默认导出

在 CommonJS 中，可以把**任意值**作为默认导出。例如一个正则表达式模块：

```typescript
module.exports = /hello( world)?/;
```

声明为：

```typescript
declare const helloWorld: RegExp;
export = helloWorld;
```

或一个数字：

```typescript
module.exports = 3.142;
```

```typescript
declare const pi: number;
export = pi;
```

> [!important] `export =` 的含义
> `export =` 表示「**整个模块就是这个值**」，对应 CommonJS 里 `module.exports = 某值` 的语义。而 `export xxx` 表示「模块有若干具名属性」。两者不可混用于同一文件。

---

## 三、函数带属性：函数也是对象

在 CommonJS 中，可以导出一个函数；因为函数本身也是对象，所以还能给它挂额外属性，这些属性也会一起被导出：

```typescript
function getArrayLength(arr) {
  return arr.length;
}
getArrayLength.maxInterval = 12;

module.exports = getArrayLength;
```

声明方式是**函数声明 + 同名 namespace 合并**：

```typescript
declare function getArrayLength(arr: any[]): number;
declare namespace getArrayLength {
  declare const maxInterval: 12;
}

export = getArrayLength;
```

> [!tip] 解读
> 函数 `getArrayLength` 和命名空间 `getArrayLength` 同名——TS 会把它们**合并**：函数提供可调用签名，命名空间提供挂在函数上的属性。这样 `getArrayLength(arr)` 和 `getArrayLength.maxInterval` 都有类型。这是「可调用且带属性」的经典写法，详见 [[02-声明参考手册|声明参考手册]]。

---

## 四、处理大量引用导入

现代代码里导入模块的方式多种多样：

```typescript
const fastify = require("fastify");
const { fastify } = require("fastify");
import fastify = require("fastify");
import * as Fastify from "fastify";
import { fastify, FastifyInstance } from "fastify";
import fastify from "fastify";
import fastify, { FastifyInstance } from "fastify";
```

要覆盖所有这些形态，JS 代码本身得真的支持这些模式。一个 CommonJS 模块可能要写成这样：

```typescript
class FastifyInstance {}

function fastify() {
  return new FastifyInstance();
}

fastify.FastifyInstance = FastifyInstance;

// Allows for { fastify }
fastify.fastify = fastify;
// Allows for strict ES Module support
fastify.default = fastify;
// Sets the default export
module.exports = fastify;
```

> [!important] 为什么要「自引用」和 `default`
> `fastify.fastify = fastify` 让 `const { fastify } = require("fastify")` 能解构到函数；`fastify.default = fastify` 让 `import fastify from "fastify"`（严格 ES 模块风格）也能拿到它。这是在 JS 侧「讨好所有导入方式」的常见手法。

---

## 五、模块中的类型

有时你想为 JS 代码提供一个**运行时不存在、仅用于类型**的具名类型：

```typescript
function getArrayMetadata(arr) {
  return {
    length: getArrayLength(arr),
    firstObject: arr[0],
  };
}

module.exports = {
  getArrayMetadata,
};
```

声明为：

```typescript
export type ArrayMetadata = {
  length: number;
  firstObject: any | undefined;
};
export function getArrayMetadata(arr: any[]): ArrayMetadata;
```

用泛型能提供更丰富的类型信息：

```typescript
export type ArrayMetadata<ArrType> = {
  length: number;
  firstObject: ArrType | undefined;
};

export function getArrayMetadata<ArrType>(
  arr: ArrType[]
): ArrayMetadata<ArrType>;
```

> [!tip] 解读
> 泛型版让「数组元素类型」**传播**进 `ArrayMetadata`——传 `number[]` 就得到 `ArrayMetadata<number>`，`firstObject` 是 `number | undefined`。导出的类型随后可被使用者通过 `import`、`import type` 或 JSDoc 复用。

### 5.1 用命名空间收纳复杂类型

当类 ES 模块语法不足以描述导出关系时，可用 namespace。比如类型复杂、想把它们收进 `.d.ts` 的命名空间：

```typescript
// This represents the JavaScript class which would be available at runtime
export class API {
  constructor(baseURL: string);
  getInfo(opts: API.InfoRequest): API.InfoResponse;
}

// This namespace is merged with the API class and allows for consumers, and this file
// to have types which are nested away in their own sections.
declare namespace API {
  export interface InfoRequest {
    id: string;
  }

  export interface InfoResponse {
    width: number;
    height: number;
  }
}
```

> [!important] 类 + 命名空间合并
> `API` 类和 `API` 命名空间同名合并后，`API` 既是可 `new` 的类，又「携带」了 `API.InfoRequest`、`API.InfoResponse` 这些类型。方法签名里用 `API.InfoRequest` 引用，整洁又不污染外部命名。

---

## 六、可选全局用法：export as namespace

用 `export as namespace` 声明模块在 UMD 环境中**也以全局作用域可用**：

```typescript
export as namespace moduleName;
```

> [!tip] 解读
> 这就是 UMD 模块的声明技巧：主体用 ES 模块的 `export` 写法描述「作为模块时」的形态，再加一行 `export as namespace` 声明「在没有模块加载器的全局环境里」它叫什么名字。可配合 [[03-库结构|库结构]] 里 UMD 的识别方法一起用。

---

## 七、参考模板

把以上各部分组合起来，就是一份可在新建模块时直接复用的 `.d.ts` 参考：

```typescript
// Type definitions for [~THE LIBRARY NAME~] [~OPTIONAL VERSION NUMBER~]
// Project: [~THE PROJECT NAME~]
// Definitions by: [~YOUR NAME~] <[~A URL FOR YOU~]>

/*~ This is the module template file. You should rename it to index.d.ts
 *~ and place it in a folder with the same name as the module.
 *~ For example, if you were writing a file for "super-greeter", this
 *~ file should be 'super-greeter/index.d.ts'
 */

/*~ If this module is a UMD module that exposes a global variable 'myLib' when
 *~ loaded outside a module loader environment, declare that global here.
 *~ Otherwise, delete this declaration.
 */
export as namespace myLib;

/*~ If this module exports functions, declare them like so.
 */
export function myFunction(a: string): string;
export function myOtherFunction(a: number): number;

/*~ You can declare types that are available via importing the module */
export interface SomeType {
  name: string;
  length: number;
  extras?: string[];
}

/*~ You can declare properties of the module using const, let, or var */
export const myField: number;
```

### 7.1 库文件布局

声明文件的布局应**反映库的布局**。一个库可由多个模块组成：

```typescript
myLib
  +---- index.js
  +---- foo.js
  +---- bar
         +---- index.js
         +---- baz.js
```

可被这样导入：

```typescript
var a = require("myLib");
var b = require("myLib/foo");
var c = require("myLib/bar");
var d = require("myLib/bar/baz");
```

因此声明文件应是：

```typescript
@types/myLib
  +---- index.d.ts
  +---- foo.d.ts
  +---- bar
         +---- index.d.ts
         +---- baz.d.ts
```

> [!important] 一一对应
> 子路径导入 `require("myLib/bar/baz")` 能否被解析到类型，取决于 `@types` 里有没有**同路径**的 `.d.ts`。目录树要镜像库的目录树。

### 7.2 测试你的类型

若计划把改动提交给 DefinitelyTyped 供所有人使用，官网建议对声明做测试（可配合 [[04-从js创建dts|从 JS 创建 d.ts]] 提到的 tsd / TSTyche 思路）。

---

## 📌 核心要点速查

| 场景 | JS 写法 | 声明写法 |
| :--- | :--- | :--- |
| 命名导出 | `module.exports = { a, b }` | `export function a(); export const b` |
| 默认导出值 | `module.exports = /re/` | `declare const x: RegExp; export = x` |
| 函数带属性 | `fn.prop = ...; module.exports = fn` | `declare function fn(); declare namespace fn {}` |
| 导出类型 | 仅在类型层 | `export type T = ...` |
| 类 + 类型 | `class API {}` | `export class API` + `declare namespace API` |
| UMD 全局 | 检查 module/define | `export as namespace name` |
| 多入口 | 多文件 | 镜像目录的 `.d.ts` |

---

## ⚠️ 常见误区

> [!warning] 误区 1：`export =` 和 `export` 可以随便混用
> 不行。`export =` 表示「整个模块就是该值」（CommonJS `module.exports = x`）；`export xxx` 表示「具名属性」。同一文件里二者不共存。

> [!warning] 误区 2：函数上的属性无法声明
> 可以。用 `declare function` 加同名 `declare namespace` **合并**，函数给调用签名，namespace 给属性。

> [!warning] 误区 3：`export type` 的类型在运行时会存在
> 不会。`export type` 仅存在于类型层，运行时被擦除。它只是给使用者的类型契约。

> [!warning] 误区 4：子路径导入无需额外声明文件
> 不对。`require("myLib/bar/baz")` 要有对应的 `bar/baz.d.ts` 才能被解析，声明目录必须镜像库目录。

---

## ✏️ 巩固例题（5 道）

> [!note] 说明
> 前 2 题基础、中间 2 题进阶、最后 1 题综合。建议先独立思考，再展开答案。

### 第 1 题 · 命名导出

把下面的 JS 改写成 `.d.ts`：

```typescript
const maxInterval = 12;
function getArrayLength(arr) { return arr.length; }
module.exports = { getArrayLength, maxInterval };
```

> [!quote]- 答案与解析
> **答案：**
> ```typescript
> export function getArrayLength(arr: any[]): number;
> export const maxInterval: 12;
> ```
>
> 解析：`module.exports = { ... }` 的具名属性对应具名 `export`。常量值 `12` 写成字面量类型 `12` 以保留精度。`.d.ts` 语法故意采用 ES 模块风格。

### 第 2 题 · 默认导出

`module.exports = 3.142;` 的声明该怎么写？

> [!quote]- 答案与解析
> **答案：**
> ```typescript
> declare const pi: number;
> export = pi;
> ```
>
> 解析：`export =` 表达「整个模块就是该值」，对应 `module.exports = 某值`。先用 `declare const` 描述值的类型，再 `export =` 它。

### 第 3 题 · 函数带属性

一个导出函数 `fn`，且 `fn.version = 1`。如何声明？

> [!quote]- 答案与解析
> **答案：**
> ```typescript
> declare function fn(...args: any[]): any;
> declare namespace fn {
>   declare const version: 1;
> }
> export = fn;
> ```
>
> 解析：函数与同名 namespace 合并——函数提供可调用签名，namespace 提供挂在函数上的 `version` 属性。最后 `export = fn` 导出整个函数。

### 第 4 题 · 泛型类型传播

`getArrayMetadata` 返回 `{ length, firstObject }`，如何用泛型让 `firstObject` 的类型跟随数组元素类型？

> [!quote]- 答案与解析
> **答案：**
> ```typescript
> export type ArrayMetadata<ArrType> = {
>   length: number;
>   firstObject: ArrType | undefined;
> };
> export function getArrayMetadata<ArrType>(
>   arr: ArrType[]
> ): ArrayMetadata<ArrType>;
> ```
>
> 解析：用类型参数 `ArrType` 绑定数组元素类型，使其传播进返回类型。传 `number[]` 得 `ArrayMetadata<number>`，`firstObject` 即 `number | undefined`。这比 `any` 版提供了更丰富的类型信息。

### 第 5 题 · 融会贯通

你有一个名为 `super-greeter` 的 UMD 库：CommonJS 下导出函数 `greet(name)`，函数上挂了 `version` 常量，还有一个只在类型层使用的 `GreeterOptions` 接口，且浏览器全局名是 `superGreeter`。请写出一份完整的 `index.d.ts`。

> [!quote]- 答案与解析
> **答案：**
> ```typescript
> // Type definitions for super-greeter
> export as namespace superGreeter;
>
> export interface GreeterOptions {
>   name: string;
>   loud?: boolean;
> }
>
> declare function greet(name: string): string;
> declare namespace greet {
>   declare const version: string;
> }
>
> export = greet;
> ```
>
> 解析：
> - `export as namespace superGreeter`：声明 UMD 全局名（浏览器无模块加载器时可用）。
> - `export interface GreeterOptions`：仅类型的接口，供使用者 `import type` 复用。
> - `declare function greet` + 同名 `declare namespace greet`：函数调用签名 + 挂载的 `version` 属性。
> - `export = greet`：整个模块就是函数（对应 CommonJS `module.exports = greet`）。
>
> 注意 `export =` 与具名 `export` 不可混用同一导出目标——但**类型接口**用 `export interface` 声明是允许且常见的。实际发布时把文件放到 `super-greeter/index.d.ts`，并按 [[04-从js创建dts|package.json 的 types 字段]] 指路。

---

> [!success] 完成本篇！
> 本篇是 d.ts 模板系列的开篇。若你的模块还能当**函数调用**或 **`new` 构造**，请继续阅读 `module-function.d.ts` 与 `module-class.d.ts` 模板；结构判定参见 [[03-库结构|库结构]]。
