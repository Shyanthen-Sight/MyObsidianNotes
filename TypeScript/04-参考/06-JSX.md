---
title: "06 · JSX"
aliases:
  - JSX
  - TypeScript 中的 JSX
tags:
  - TypeScript
  - 参考
  - JSX
  - React
source: https://ts.nodejs.cn/docs/handbook/jsx.html
category: 参考
order: 06
---

# 06 · JSX

> [!abstract] 一句话概括
> JSX 是一种能嵌在 TypeScript 里的「类 XML 语法"，最终会被编译成普通 JavaScript。TypeScript 不只是把 JSX 原样输出，还能**给标签、属性、子元素做完整的类型检查**——它靠一个叫 `JSX` 的特殊命名空间来判断「哪些标签合法、属性该是什么类型、组件返回什么」。

> [!info] 本篇定位
> 属于手册「参考」部分，面向**要在 TS 项目里写 JSX（尤其是 React/Preact）**的开发者。它不教你 React 怎么用，而是讲清楚：**TS 如何理解 JSX、如何区分内置标签和自定义组件、类型从哪里查、如何定制**。文中大量 `namespace JSX` 的写法，建议先了解 [[08-命名空间|命名空间]] 再读更顺。

---

## 🗺️ 本篇知识地图

```mermaid
flowchart TD
    A["JSX = 可嵌入的 XML 语法"] --> B["前置条件<br/>.tsx 扩展名 + jsx 选项"]
    A --> C["as 运算符<br/>替代尖括号断言"]
    A --> D["类型检查核心"]
    D --> E["内置元素<br/>小写开头<br/>查 JSX.IntrinsicElements"]
    D --> F["基于值的元素<br/>大写开头<br/>查作用域标识符"]
    F --> F1["函数组件 FC"]
    F --> F2["类组件<br/>元素类类型 / 实例类型"]
    D --> G["属性检查<br/>ElementAttributesProperty"]
    D --> H["children 检查<br/>ElementChildrenAttribute"]
    A --> I["结果类型<br/>JSX.Element<br/>ElementType（5.1+）"]
    A --> J["React 集成<br/>@types/react"]
```

---

## 一、基本用法与编译模式

JSX（JavaScript XML）本质是**语法糖**：你写 `<div />`，编译器把它翻译成函数调用。至于翻译成什么，取决于 `jsx` 编译选项——这就是「转换的语义取决于具体实现」。

要用 JSX，必须同时满足两件事：

1. 文件名用 **`.tsx`** 扩展名（`.ts` 里写 JSX 会报错）。
2. 在 `tsconfig.json` 里启用 **`jsx`** 选项。

> [!question] 思考题
> 为什么把尖括号断言 `<Foo>bar` 放到 `.tsx` 文件里会出问题？提示：JSX 标签也用尖括号。

TypeScript 提供了 5 种 JSX 模式，官网对照表（verbatim）：

| 模式 | 输入 | 输出 | 输出文件扩展名 |
| :--- | :--- | :--- | :--- |
| `preserve` | `<div />` | `<div />` | `.jsx` |
| `react` | `<div />` | `React.createElement("div")` | `.js` |
| `react-native` | `<div />` | `<div />` | `.js` |
| `react-jsx` | `<div />` | `_jsx("div", {}, void 0);` | `.js` |
| `react-jsxdev` | `<div />` | `_jsxDEV("div", {}, void 0, false, {...}, this);` | `.js` |

> [!tip] 解读
> 这张表是理解全局的钥匙：
> - **preserve / react-native**：**保留** JSX 不动，交给下游工具（Babel、React Native 打包器）再处理。区别只在输出扩展名。
> - **react（经典运行时）**：翻译成 `React.createElement(...)`，所以文件里必须有 `React` 在作用域中。
> - **react-jsx / react-jsxdev（自动运行时，React 17+ 推荐）**：自动从 `react/jsx-runtime` 导入 `_jsx`，**不再需要手动 `import React`**。`dev` 版本会带上额外调试信息。
>
> 可以用命令行 `jsx` 标志或 `tsconfig.json` 里的 `jsx` 选项指定。针对经典运行时时，`jsxFactory` 可指定工厂函数（默认 `React.createElement`）。

---

## 二、as 运算符

先看官网的「类型断言」写法：

```typescript
const foo = <Foo>bar;
```

这把 `bar` 断言成 `Foo` 类型。问题在于：TypeScript 本身也用尖括号做断言，而 JSX 标签也用尖括号。两者一结合就产生了**解析歧义**——编译器没法判断 `<Foo>bar` 到底是断言还是 JSX 的开始。

因此规则很明确：**`.tsx` 文件里禁止使用尖括号类型断言**，必须改用 `as`：

```typescript
const foo = bar as Foo;
```

> [!important] 关键结论
> `as` 在 `.ts` 和 `.tsx` 里都能用，行为与尖括号断言完全一致。所以一个实用习惯是：**统一用 `as`，永远不用尖括号断言**，这样代码在任何文件里都能无缝迁移。

---

## 三、类型检查：内置元素 vs 基于值的元素

理解 JSX 类型检查的关键，是先分清 `<expr />` 里的 `expr` 属于哪一类：

- **内置元素（intrinsic element）**：环境里本来就有的东西，比如 DOM 里的 `div`、`span`。
- **基于值的元素（value-based element）**：你自己创建/导入的组件，比如 `MyComponent`。

之所以要区分，有两个原因（官网列出）：

1. **运行时输出不同**：React 里内置元素输出成字符串（`React.createElement("div")`），自定义组件则输出成变量（`React.createElement(MyComponent)`）。
2. **属性类型查找方式不同**：内置元素的属性是「固有的」，自定义组件的属性由组件自己声明。

TypeScript 沿用 React 的约定来区分：**内置元素小写开头，基于值的元素大写开头**。

```mermaid
flowchart LR
    A["JSX 标签 &lt;expr /&gt;"] --> B{"首字母大小写?"}
    B -->|小写| C["内置元素<br/>查 JSX.IntrinsicElements"]
    B -->|大写| D["基于值的元素<br/>查作用域标识符"]
    C --> C1["如 div / span / foo"]
    D --> D1["函数组件 FC"]
    D --> D2["类组件"]
```

### 3.1 JSX 命名空间

TypeScript 用 **`JSX` 命名空间**来承载所有 JSX 类型定义。它定义在哪里，取决于 `jsx` 选项用哪套运行时。

**经典运行时**（`preserve` / `react` / `react-native`）：要求工厂函数在作用域中，JSX 命名空间定义在**工厂函数最顶层标识符**上。React 默认工厂是 `React.createElement`，所以它的 JSX 命名空间是 `React.JSX`：

```typescript
export function createElement(): any;

export namespace JSX {
  // …
}
```

因此用户应始终把 React 导入为 `React`：

```typescript
import * as React from 'react';
```

Preact 用工厂 `h`，所以类型定义在 `h.JSX` 上，用户用命名导入：

```typescript
export function h(props: any): any;

export namespace h.JSX {
  // …
}
```

```typescript
import { h } from 'preact';
```

**自动运行时**（`react-jsx` / `react-jsxdev`）：JSX 命名空间从匹配的入口点导出——`${jsxImportSource}/jsx-runtime` 或 `jsx-dev-runtime`。因为不带文件扩展名，得靠 `package.json` 的 `exports` 字段支持 ESM：

```json
{
  "exports": {
    "./jsx-runtime": "./jsx-runtime.js",
    "./jsx-dev-runtime": "./jsx-dev-runtime.js",
  }
}
```

然后在 `jsx-runtime.d.ts` / `jsx-dev-runtime.d.ts` 中：

```typescript
export namespace JSX {
  // …
}
```

> [!tip] 解读
> 导出 `JSX` 命名空间对**类型检查**够了，但**生产运行时**还需要 `jsx`、`jsxs`、`Fragment` 导出，开发环境需要 `jsxDEV`、`Fragment`。理想情况下也应该给它们补上类型。
>
> 无论在经典还是自动运行时，如果在对应位置找不到 `JSX` 命名空间，两者都会**回退到全局 `JSX` 命名空间**。

### 3.2 内置元素（IntrinsicElements）

内置元素在特殊接口 **`JSX.IntrinsicElements`** 上查找。默认情况下若不声明这个接口，内置元素完全不检查类型；一旦声明，标签名会作为该接口的属性来查：

```typescript
declare namespace JSX {
  interface IntrinsicElements {
    foo: any;
  }
}

<foo />; // ok
<bar />; // error
```

`bar` 报错是因为它没在 `IntrinsicElements` 上登记。

也可以用**通配字符串索引器**一劳永逸地放行所有标签：

```typescript
declare namespace JSX {
  interface IntrinsicElements {
    [elemName: string]: any;
  }
}
```

> [!important] 关键结论
> `IntrinsicElements` 就是「合法 HTML/SVG 标签白名单」。React 的 `@types/react` 里有一份超长的 `IntrinsicElements` 接口，逐个声明了 `div`、`a`、`input` 各自允许的属性——这就是你写 `<div class...>` 报错、写 `className` 通过的原因。

### 3.3 基于值的元素：函数组件与类组件

基于值的元素通过作用域里的标识符查找：

```typescript
import MyComponent from "./myComponent";

<MyComponent />; // ok
<SomeOtherComponent />; // error
```

它有两种定义方式：**函数组件（FC）** 和 **类组件**。因为 JSX 表达式里无法区分二者，TS 的解析策略是：先尝试按**重载解析**当函数组件，成功就定位到声明；失败再尝试当类组件；还失败就报错。

**函数组件**：一个 JavaScript 函数，第一个参数是 props 对象，返回类型必须能赋值给 `JSX.Element`。

```typescript
interface FooProp {
  name: string;
  X: number;
  Y: number;
}

declare function AnotherComponent(prop: { name: string });
function ComponentFoo(prop: FooProp) {
  return <AnotherComponent name={prop.name} />;
}

const Button = (prop: { value: string }, context: { color: string }) => (
  <button />
);
```

函数组件本质就是函数，所以函数重载也能用：

```typescript
interface ClickableProps {
  children: JSX.Element[] | JSX.Element;
}

interface HomeProps extends ClickableProps {
  home: JSX.Element;
}

interface SideProps extends ClickableProps {
  side: JSX.Element | string;
}

function MainButton(prop: HomeProps): JSX.Element;
function MainButton(prop: SideProps): JSX.Element;
function MainButton(prop: ClickableProps): JSX.Element {
  // ...
}
```

> [!note] 术语沿革
> 函数组件以前叫「无状态函数组件（SFC）」。由于 React 新版本里函数组件可以有 state（Hooks），已不再是「无状态」，所以 `SFC` 及其别名 `StatelessComponent` 已被弃用。

**类组件**：需要先理解两个术语。

- **元素类类型（element class type）**：`<Expr />` 中 `Expr` 的类型。若 `MyComponent` 是 ES6 类，类类型就是它的构造函数和静态成员；若是工厂函数，类类型就是该函数本身。
- **元素实例类型（element instance type）**：由类类型的构造签名或调用签名的返回类型决定。ES6 类是该类实例的类型；工厂函数则是函数返回值的类型。

```typescript
class MyComponent {
  render() {}
}

// use a construct signature
const myComponent = new MyComponent();

// element class type => MyComponent
// element instance type => { render: () => void }

function MyFactoryFunction() {
  return {
    render: () => {},
  };
}

// use a call signature
const myComponent = MyFactoryFunction();

// element class type => MyFactoryFunction
// element instance type => { render: () => void }
```

元素实例类型必须能赋值给 `JSX.ElementClass`，否则报错。默认 `JSX.ElementClass` 是 `{}`（来者不拒），但可以增强它来限制哪些类型能当组件：

```typescript
declare namespace JSX {
  interface ElementClass {
    render: any;
  }
}

class MyComponent {
  render() {}
}
function MyFactoryFunction() {
  return { render: () => {} };
}

<MyComponent />; // ok
<MyFactoryFunction />; // ok

class NotAValidComponent {}
function NotAValidFactoryFunction() {
  return {};
}

<NotAValidComponent />; // error
<NotAValidFactoryFunction />; // error
```

---

## 四、属性类型检查

属性检查第一步是确定「元素属性类型」。内置元素和基于值的元素查法不同。

**内置元素**：取 `JSX.IntrinsicElements` 上对应属性的类型。

```typescript
declare namespace JSX {
  interface IntrinsicElements {
    foo: { bar?: boolean };
  }
}

// element attributes type for 'foo' is '{bar?: boolean}'
<foo bar />;
```

**基于值的元素**：稍复杂，由前面说的「元素实例类型」的属性决定，用哪个属性由 `JSX.ElementAttributesProperty` 指定（声明为单个属性，取该属性名）。从 TS 2.8 起，如果没提供它，就改用类构造函数或函数组件调用的第一个参数的类型。

```typescript
declare namespace JSX {
  interface ElementAttributesProperty {
    props; // specify the property name to use
  }
}

class MyComponent {
  // specify the property on the element instance type
  props: {
    foo?: string;
  };
}

// element attributes type for 'MyComponent' is '{foo?: string}'
<MyComponent foo="bar" />;
```

拿到元素属性类型后，就能像检查普通对象一样检查 JSX 属性——支持可选和必需属性：

```typescript
declare namespace JSX {
  interface IntrinsicElements {
    foo: { requiredProp: string; optionalProp?: number };
  }
}

<foo requiredProp="bar" />; // ok
<foo requiredProp="bar" optionalProp={0} />; // ok
<foo />; // error, requiredProp is missing
<foo requiredProp={0} />; // error, requiredProp should be a string
<foo requiredProp="bar" unknownProp />; // error, unknownProp does not exist
<foo requiredProp="bar" some-unknown-prop />; // ok, because 'some-unknown-prop' is not a valid identifier
```

> [!warning] 注意
> 如果属性名不是合法的 JS 标识符（如 `data-*`），即使元素属性类型里没找到，也**不算错误**。这解释了为什么 `<div data-id="x">` 能通过——框架约定这些是透传的自定义属性。

**扩展运算符**同样适用：

```typescript
const props = { requiredProp: "bar" };
<foo {...props} />; // ok

const badProps = {};
<foo {...badProps} />; // error
```

此外，`JSX.IntrinsicAttributes` 接口用于指定框架使用、但不进入组件 props 的额外属性——比如 React 的 `key`。更专门的泛型 `JSX.IntrinsicClassAttributes<T>` 只为类组件指定这类属性（泛型参数是类实例类型），React 用它允许 `ref` 属性。这些接口的属性一般都应声明为可选。

---

## 五、children 子类型检查

TS 2.3 起引入对 `children` 的检查。children 是元素属性类型里的特殊属性，子 JSX 表达式会被当成插入到这个属性里。TS 用 `JSX.ElementChildrenAttribute` 来确定 children 在 props 里的名字（同样声明为单个属性）：

```typescript
declare namespace JSX {
  interface ElementChildrenAttribute {
    children: {}; // specify children name to use
  }
}
```

于是下面这些都能正确检查：

```typescript
<div>
  <h1>Hello</h1>
</div>;

<div>
  <h1>Hello</h1>
  World
</div>;

const CustomComp = (props) => <div>{props.children}</div>
<CustomComp>
  <div>Hello World</div>
  {"This is just a JS expression..." + 1000}
</CustomComp>
```

你可以像声明其他属性一样给 `children` 指定类型。用了 React typings 时会覆盖默认类型：

```typescript
interface PropsType {
  children: JSX.Element
  name: string
}

class Component extends React.Component<PropsType, {}> {
  render() {
    return (
      <h2>
        {this.props.children}
      </h2>
    )
  }
}

// OK
<Component name="foo">
  <h1>Hello World</h1>
</Component>

// Error: children is of type JSX.Element not array of JSX.Element
<Component name="bar">
  <h1>Hello World</h1>
  <h2>Hello World</h2>
</Component>

// Error: children is of type JSX.Element not array of JSX.Element or string.
<Component name="baz">
  <h1>Hello</h1>
  World
</Component>
```

> [!tip] 解读
> 第一个 OK 是因为只有一个子元素、类型是 `JSX.Element`；后两个报错是因为出现多个子元素（变成数组）或混入了文本 `World`（变成 `string`），而 props 里声明的 `children` 只允许单个 `JSX.Element`。想允许多子元素，应声明 `children: JSX.Element[]` 或 `React.ReactNode`。

---

## 六、JSX 结果类型与函数返回类型

**结果类型**：默认情况下，JSX 表达式的结果类型是 `any`。可以指定 `JSX.Element` 接口来自定义，但官网强调它是一**黑箱**——无法从中获取元素、属性或子元素的类型信息。

**函数返回类型**：默认函数组件必须返回 `JSX.Element | null`。但这不总符合运行时行为（比如组件返回字符串、数组）。从 **TS 5.1** 起，可以用 `JSX.ElementType` 覆盖「什么算合法的 JSX 组件类型」。注意：它**不定义 props**，props 始终由组件第一个参数决定。默认定义如下：

```typescript
namespace JSX {
    export type ElementType =
        // All the valid lowercase tags
        | keyof IntrinsicElements
        // Function components
        | (props: any) => Element
        // Class components
        | new (props: any) => ElementClass;
    export interface IntrinsicAttributes extends /*...*/ {}
    export type Element = /*...*/;
    export type ElementClass = /*...*/;
}
```

> [!important] 关键结论
> `ElementType` 是三个分支的联合：所有合法小写标签名 + 函数组件签名 + 类组件构造签名。改它就能让「返回 Promise 的异步组件」或「返回字符串的组件」通过检查。

---

## 七、嵌入表达式与 React 集成

JSX 允许用大括号 `{ }` 在标签间嵌入表达式：

```typescript
const a = (
  <div>
    {["foo", "bar"].map((i) => (
      <span>{i / 2}</span>
    ))}
  </div>
);
```

官网指出这会报错——因为不能用数字去除字符串 `"foo" / 2`。用 `preserve` 选项时输出保持原样（只是把箭头函数转成了普通函数）：

```typescript
const a = (
  <div>
    {["foo", "bar"].map(function (i) {
      return <span>{i / 2}</span>;
    })}
  </div>
);
```

**React 集成**：要在 React 里用 JSX，应使用 React 类型定义（`@types/react`），它会正确定义 React 用的 `JSX` 命名空间：

```typescript
/// <reference path="react.d.ts" />

interface Props {
  foo: string;
}

class MyComponent extends React.Component<Props, {}> {
  render() {
    return <span>{this.props.foo}</span>;
  }
}

<MyComponent foo="bar" />; // ok
<MyComponent foo={0} />; // error
```

最后，官网列出三个可定制 JSX 的编译器标志（也可通过每个文件的内联指令设置）：

- `jsxFactory`
- `jsxFragmentFactory`
- `jsxImportSource`

---

## 📌 核心要点速查

| 要点 | 一句话 | 例子 / 位置 |
| :--- | :--- | :--- |
| 前置条件 | `.tsx` 扩展名 + `jsx` 选项 | `tsconfig.json` |
| 尖括号断言禁用 | `.tsx` 里一律用 `as` | `bar as Foo` |
| 内置 vs 值元素 | 小写内置、大写组件 | `<div>` / `<MyComp>` |
| JSX 命名空间 | 承载所有 JSX 类型 | `React.JSX` / `h.JSX` |
| 内置元素白名单 | `JSX.IntrinsicElements` | `foo: any` |
| 函数组件 | 返回类型可赋给 `JSX.Element` | `(props) => JSX` |
| 类组件 | 实例类型须可赋给 `JSX.ElementClass` | 有 `render` |
| 属性来源 | `ElementAttributesProperty` / 首参 | `props` |
| children | `ElementChildrenAttribute` | `children` |
| 结果类型 | `JSX.Element`（黑箱）/ `ElementType` | TS 5.1+ |
| React 集成 | `@types/react` 定义好命名空间 | `React.Component<P, S>` |

---

## ⚠️ 常见误区

> [!warning] 误区 1：把 `<Foo>bar` 断言写进 `.tsx` 文件
> 会解析失败，因为它和 JSX 标签语法冲突。`.tsx` 里必须用 `bar as Foo`。

> [!warning] 误区 2：自动运行时还需要 `import React`
> 用 `react-jsx` / `react-jsxdev` 时编译器自动导入 `react/jsx-runtime`，**不需要**手动导入 React。只有经典 `react` 模式才需要。

> [!warning] 误区 3：自定义组件写成小写也能用
> 不行。小写开头被当作内置元素去 `IntrinsicElements` 里查，查不到就报错。组件名必须大写开头。

> [!warning] 误区 4：`data-*` 这类属性会因为没声明而报错
> 不会。非合法 JS 标识符的属性名（连字符等）被视为框架透传属性，即使类型里没声明也放行。

> [!warning] 误区 5：`JSX.Element` 能告诉你 children 和属性的类型
> 不能。官网明确说它是「黑箱」，只能表达「这是个 JSX 结果」，取不到内部类型信息。属性类型要去查 `IntrinsicElements` 或组件首参。

---

## ✏️ 巩固例题（5 道）

> [!note] 说明
> 前 2 题基础、中间 2 题进阶、最后 1 题综合。建议先独立思考，再展开答案。

### 第 1 题 · 编译模式

写一个 `<div />`，在 `react` 模式和 `react-jsx` 模式下分别会被翻译成什么？输出文件扩展名各是什么？

> [!quote]- 答案与解析
> **答案：**
> - `react`（经典运行时）：翻译成 `React.createElement("div")`，输出 `.js`，且需要 `React` 在作用域中。
> - `react-jsx`（自动运行时）：翻译成 `_jsx("div", {}, void 0);`，输出 `.js`，自动从 `react/jsx-runtime` 导入，无需手动导入 React。
>
> 解析：两者都输出 `.js`。真正保留 JSX 的是 `preserve`（输出 `.jsx`）和 `react-native`（输出 `.js`）。

### 第 2 题 · as 运算符

为什么在 `.tsx` 文件里必须写 `const foo = bar as Foo;` 而不能写 `const foo = <Foo>bar;`？`as` 在 `.ts` 里能用吗？

> [!quote]- 答案与解析
> **答案：** 尖括号断言 `<Foo>bar` 与 JSX 标签语法都用尖括号，会产生解析歧义，所以 TS 禁止在 `.tsx` 中使用它。`as` 在 `.ts` 和 `.tsx` 里都能用，行为与尖括号断言完全一致。
>
> 解析：最稳妥的习惯是统一用 `as`，避免切换文件时语法失效。

### 第 3 题 · 内置元素

下面代码中 `<bar />` 为什么报错？如何让它合法（两种改法）？

```typescript
declare namespace JSX {
  interface IntrinsicElements {
    foo: any;
  }
}
<foo />; // ok
<bar />; // error
```

> [!quote]- 答案与解析
> **答案：** 因为 `IntrinsicElements` 只登记了 `foo`，没有 `bar`，编译器认为 `bar` 不是合法的内置标签。
>
> 两种改法：
> 1. 显式登记：`interface IntrinsicElements { foo: any; bar: any; }`
> 2. 用通配索引器放行所有标签：`[elemName: string]: any;`
>
> 解析：`IntrinsicElements` 本质上就是内置标签的「类型白名单」。

### 第 4 题 · 属性检查

判断每行的对错并说明原因：

```typescript
declare namespace JSX {
  interface IntrinsicElements {
    foo: { requiredProp: string; optionalProp?: number };
  }
}
<foo requiredProp="bar" />;
<foo />;
<foo requiredProp={0} />;
<foo requiredProp="bar" data-id="x" />;
```

> [!quote]- 答案与解析
> **答案：**
> - `<foo requiredProp="bar" />` ✅ 必填属性类型是 string，合法。
> - `<foo />` ❌ 缺少必填的 `requiredProp`。
> - `<foo requiredProp={0} />` ❌ `requiredProp` 应为 string，却给了 number。
> - `<foo requiredProp="bar" data-id="x" />` ✅ `data-id` 不是合法 JS 标识符，被视为透传属性，即使未声明也不报错。
>
> 解析：属性检查等价于对「元素属性类型」做对象字面量检查，但对非标识符属性名网开一面。

### 第 5 题 · 综合

你要为公司设计一个 JSX 框架。请回答：
1. 用经典运行时，如何让框架的类型被 TS 识别？`JSX` 命名空间该放哪里？
2. 如何限制只有带 `render()` 方法的类才能当组件？
3. 想让组件返回字符串也合法，该用哪个类型（TS 5.1+）？

> [!quote]- 答案与解析
> **答案：**
> 1. 经典运行时（`react`/`preserve`/`react-native`）下，`JSX` 命名空间要定义在 **JSX 工厂最顶层标识符**上。例如工厂是 `React.createElement`，就写成 `React.JSX`；是 `h` 就写成 `h.JSX`。用户相应地把工厂按约定导入作用域。若找不到对应命名空间，会回退到全局 `JSX`。
> 2. 增强 `JSX.ElementClass` 接口，加入 `render` 要求：
>    ```typescript
>    declare namespace JSX {
>      interface ElementClass { render: any; }
>    }
>    ```
>    这样元素实例类型必须能赋值给它，没有 `render` 的类就会被拒绝。
> 3. 指定 `JSX.ElementType`（TS 5.1+），把「返回字符串的组件签名」加入它的联合分支即可。注意它只管「什么能当组件类型」，props 仍由组件第一个参数定义。
>
> 解析：这三问分别对应本篇的三大机制——命名空间定位、类组件约束、结果/组件类型定制，体现了 TS 对 JSX「可深度定制」的设计思路。

---

> [!success] 完成本篇！
> 下一篇推荐阅读 [[07-混入|07 · 混入]]，了解另一种「用泛型 + 类继承组合类」的代码复用方式；若对文中的 `namespace JSX` 写法还不熟，可回看 [[08-命名空间|08 · 命名空间]]。
