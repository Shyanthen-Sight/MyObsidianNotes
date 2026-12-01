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
> JSX 是一种能嵌入 TypeScript 的「类 XML 语法"，最终会被编译成普通 JavaScript。TS 不只是输出 JSX，还能**给标签、属性、子元素做完整类型检查**——它靠一个叫 `JSX` 的特殊命名空间判断「哪些标签合法、属性该是什么类型、组件返回什么」。

> [!info] 本篇定位
> 手册「参考」部分，面向要在 TS 里写 JSX（尤其 React/Preact）的开发者。它不教 React 用法，而是讲清 **TS 如何理解 JSX、如何区分内置标签与自定义组件、类型从哪里查、如何定制**。文中大量 `namespace JSX` 写法，建议先了解 [[08-命名空间|命名空间]]。

---

## 🗺️ 本篇知识地图

```mermaid
flowchart TD
    A["JSX = 可嵌入的 XML 语法"] --> B["前置：.tsx + jsx 选项"]
    A --> C["as 运算符<br/>替代尖括号断言"]
    A --> D["类型检查核心"]
    D --> E["内置元素 小写<br/>查 IntrinsicElements"]
    D --> F["值元素 大写<br/>查作用域标识符"]
    F --> F1["函数组件 FC"]
    F --> F2["类组件<br/>类类型 / 实例类型"]
    D --> G["属性检查<br/>ElementAttributesProperty"]
    D --> H["children 检查<br/>ElementChildrenAttribute"]
    A --> I["结果类型<br/>JSX.Element / ElementType"]
    A --> J["React 集成 @types/react"]
```

---

## 一、基本用法与编译模式

JSX 本质是**语法糖**：写 `<div />`，编译器翻译成函数调用。翻译成什么取决于 `jsx` 选项——这就是「转换语义取决于具体实现」。要用它必须同时满足两点：文件名用 **`.tsx`**（`.ts` 里写会报错），并在 `tsconfig.json` 启用 **`jsx`**。

官网的 5 种模式对照表（verbatim）：

| 模式 | 输入 | 输出 | 扩展名 |
| :--- | :--- | :--- | :--- |
| `preserve` | `<div />` | `<div />` | `.jsx` |
| `react` | `<div />` | `React.createElement("div")` | `.js` |
| `react-native` | `<div />` | `<div />` | `.js` |
| `react-jsx` | `<div />` | `_jsx("div", {}, void 0);` | `.js` |
| `react-jsxdev` | `<div />` | `_jsxDEV("div", {}, void 0, false, {...}, this);` | `.js` |

> [!tip] 解读
> - **preserve / react-native**：**保留** JSX 交给下游（Babel / RN 打包器），区别只在扩展名。
> - **react（经典运行时）**：翻译成 `React.createElement(...)`，文件里必须有 `React` 在作用域。
> - **react-jsx / react-jsxdev（自动运行时，React 17+ 推荐）**：自动从 `react/jsx-runtime` 导入 `_jsx`，**无需手动 `import React`**；`dev` 版带调试信息。
>
> 可用命令行 `jsx` 标志或 tsconfig 的 `jsx` 选项指定；经典运行时下 `jsxFactory` 可指定工厂函数（默认 `React.createElement`）。

---

## 二、as 运算符

官网的类型断言写法：

```typescript
const foo = <Foo>bar;
```

问题在于 TS 本身也用尖括号做断言，JSX 标签也用尖括号——两者结合产生**解析歧义**，编译器无法判断 `<Foo>bar` 是断言还是 JSX 开始。因此 **`.tsx` 里禁止尖括号断言**，必须改用 `as`：

```typescript
const foo = bar as Foo;
```

> [!important] 关键结论
> `as` 在 `.ts` 和 `.tsx` 里都能用，行为与尖括号断言一致。实用习惯是**统一用 `as`**，代码在任何文件里都能无缝迁移。

---

## 三、类型检查：内置元素 vs 基于值的元素

理解 JSX 类型检查的关键是分清 `<expr />` 中 `expr` 的类型：

- **内置元素（intrinsic element）**：环境里本来就有的，如 DOM 的 `div`、`span`。
- **基于值的元素（value-based element）**：自己创建/导入的组件，如 `MyComponent`。

必须区分的原因有二：① 运行时输出不同——React 里内置元素输出字符串（`React.createElement("div")`），组件输出变量（`React.createElement(MyComponent)`）；② 属性查找方式不同——内置元素属性是「固有的」，组件属性由自己声明。TS 沿用 React 约定：**内置小写开头，组件大写开头**。

### 3.1 JSX 命名空间

TS 用 **`JSX` 命名空间**承载所有 JSX 类型定义，定义位置取决于 `jsx` 选项用的是哪套运行时。

**经典运行时**（`preserve`/`react`/`react-native`）：工厂须在作用域中，JSX 命名空间定义在**工厂最顶层标识符**上。React 默认工厂是 `React.createElement`，其命名空间是 `React.JSX`：

```typescript
export function createElement(): any;

export namespace JSX {
  // …
}
```

故用户应始终把 React 导入为 `React`：`import * as React from 'react';`。Preact 用工厂 `h`，类型定义在 `h.JSX`，用命名导入 `import { h } from 'preact';`。

**自动运行时**（`react-jsx`/`react-jsxdev`）：命名空间从 `${jsxImportSource}/jsx-runtime`（或 `jsx-dev-runtime`）导出；因不带扩展名，需靠 `package.json` 的 `exports` 字段支持 ESM，再在 `jsx-runtime.d.ts` 中 `export namespace JSX { /* ... */ }`。

> [!tip] 解读
> 导出 `JSX` 命名空间对**类型检查**够了，但**生产运行时**还需要 `jsx`、`jsxs`、`Fragment` 导出，开发环境需要 `jsxDEV`、`Fragment`。无论在经典还是自动运行时，若在对应位置找不到 `JSX` 命名空间，都会**回退到全局 `JSX` 命名空间**。

### 3.2 内置元素（IntrinsicElements）

内置元素在特殊接口 **`JSX.IntrinsicElements`** 上查找。不声明它则内置元素完全不检查类型；一旦声明，标签名作为接口属性来查：

```typescript
declare namespace JSX {
  interface IntrinsicElements {
    foo: any;
  }
}

<foo />; // ok
<bar />; // error
```

也可用**通配字符串索引器**放行所有标签：

```typescript
declare namespace JSX {
  interface IntrinsicElements {
    [elemName: string]: any;
  }
}
```

> [!important] 关键结论
> `IntrinsicElements` 就是「合法 HTML/SVG 标签白名单」。`@types/react` 里有一份超长接口，逐个声明 `div`、`a`、`input` 各自允许的属性——这就是写 `<div class...>` 报错、写 `className` 通过的原因。

### 3.3 基于值的元素

基于值的元素通过作用域标识符查找——大写开头如 `<MyComponent />` 才能找到，未导入的 `<SomeOtherComponent />` 报错。它有两种定义方式：**函数组件（FC）** 与 **类组件**。因 JSX 表达式无法区分二者，TS 先尝试按**重载解析**当函数组件，成功即定位；失败再尝试类组件；仍失败则报错。

**函数组件**：一个 JS 函数，首参是 props 对象，返回类型须可赋给 `JSX.Element`。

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

函数组件本质是函数，所以能用函数重载：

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
> 函数组件旧称「无状态函数组件（SFC）」。因 React 新版本函数组件可用 Hooks 持有 state，已非「无状态」，`SFC` 及 `StatelessComponent` 已弃用。

**类组件**：需理解两个术语——**元素类类型**是 `<Expr />` 中 `Expr` 的类型（ES6 类是构造函数+静态成员，工厂函数则是该函数本身）；**元素实例类型**由类类型的构造/调用签名返回值决定（ES6 类是实例类型，工厂函数是返回值类型）。元素实例类型须可赋给 `JSX.ElementClass`，默认是 `{}`（来者不拒），可增强它来限制哪些类型能当组件：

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

属性检查第一步是确定「元素属性类型」，内置元素与值元素查法不同。

**内置元素**：取 `JSX.IntrinsicElements` 上对应属性的类型，例如声明 `foo: { bar?: boolean }` 后，`<foo bar />` 中 `bar` 的类型即 `{bar?: boolean}`。

**基于值的元素**：由「元素实例类型」的属性决定，用哪个属性由 `JSX.ElementAttributesProperty` 指定（声明为单个属性，取该属性名）。从 TS 2.8 起，若未提供它，就改用类构造函数或函数组件调用的首参类型：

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

拿到元素属性类型后，就能像检查普通对象一样检查属性，支持可选与必需：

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
> 若属性名不是合法 JS 标识符（如 `data-*`），即使类型里没找到也**不算错误**——框架约定这些是透传属性。扩展运算符同样适用：`<foo {...props} />` 在 `props` 齐全时 ok，空对象则 error。

此外 `JSX.IntrinsicAttributes` 用于指定框架用、但不进组件 props 的额外属性（如 React 的 `key`）；泛型 `JSX.IntrinsicClassAttributes<T>` 只为类组件指定同类属性（React 用它允许 `ref`）。这些接口的属性一般应声明为可选。

---

## 五、children 子类型检查

TS 2.3 起检查 `children`——它是元素属性类型里的特殊属性，子 JSX 表达式会被当成插入到这个属性里。TS 用 `JSX.ElementChildrenAttribute` 确定 children 在 props 中的名字（声明为单个属性）：

```typescript
declare namespace JSX {
  interface ElementChildrenAttribute {
    children: {}; // specify children name to use
  }
}
```

可像声明其他属性一样给 children 指定类型，React typings 会覆盖默认类型：

```typescript
interface PropsType {
  children: JSX.Element
  name: string
}

class Component extends React.Component<PropsType, {}> {
  render() {
    return <h2>{this.props.children}</h2>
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
```

> [!tip] 解读
> 第一个 OK 是因只有一个子元素、类型是 `JSX.Element`；第二个报错是因出现多个子元素（变成数组），而 props 声明的 children 只允许单个 `JSX.Element`。想允许多子元素应声明 `children: JSX.Element[]` 或 `React.ReactNode`。若混入文本 `World` 还会变成 `string`，同样报错。

---

## 六、结果类型与函数返回类型

**结果类型**：默认 JSX 表达式结果是 `any`。可指定 `JSX.Element` 接口自定义，但官网强调它是**黑箱**——无法从中取到元素、属性或子元素的类型信息。

**函数返回类型**：默认函数组件须返回 `JSX.Element | null`，但这不总符合运行时（如返回字符串、数组）。从 **TS 5.1** 起可用 `JSX.ElementType` 覆盖「什么算合法组件类型」。注意它**不定义 props**——props 始终由组件首参决定。默认定义：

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
> `ElementType` 是三分支的联合：合法小写标签名 + 函数组件签名 + 类组件构造签名。改它就能让「返回 Promise 的异步组件」「返回字符串的组件」通过检查。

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

这会报错——因为不能用数字除字符串 `"foo" / 2`。要在 React 里用 JSX，应使用 React 类型定义（`@types/react`），它会正确定义 React 用的 `JSX` 命名空间：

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

官网列出三个可定制 JSX 的编译器标志（也可通过每文件内联指令设置）：`jsxFactory`、`jsxFragmentFactory`、`jsxImportSource`。

---

## 📌 核心要点速查

| 要点 | 一句话 | 例子 |
| :--- | :--- | :--- |
| 前置条件 | `.tsx` + `jsx` 选项 | tsconfig |
| 尖括号断言禁用 | `.tsx` 里一律用 `as` | `bar as Foo` |
| 内置 vs 值元素 | 小写内置、大写组件 | `<div>` / `<MyComp>` |
| JSX 命名空间 | 承载所有 JSX 类型 | `React.JSX` / `h.JSX` |
| 内置白名单 | `JSX.IntrinsicElements` | `foo: any` |
| 函数组件 | 返回类型可赋给 `JSX.Element` | `(props) => JSX` |
| 类组件 | 实例须可赋给 `JSX.ElementClass` | 有 `render` |
| 属性来源 | `ElementAttributesProperty` / 首参 | `props` |
| children | `ElementChildrenAttribute` | `children` |
| 结果类型 | `JSX.Element` 黑箱 / `ElementType` | TS 5.1+ |
| React 集成 | `@types/react` 定义命名空间 | `React.Component<P,S>` |

---

## ⚠️ 常见误区

> [!warning] 误区 1：把 `<Foo>bar` 断言写进 `.tsx`
> 会和 JSX 标签语法冲突，必须改成 `bar as Foo`。

> [!warning] 误区 2：自动运行时还需 `import React`
> `react-jsx`/`react-jsxdev` 自动导入 `react/jsx-runtime`，**无需**手动导入；只有经典 `react` 模式才需要。

> [!warning] 误区 3：组件写成小写也能用
> 不行。小写被当作内置元素去 `IntrinsicElements` 查，查不到就报错。组件名必须大写开头。

> [!warning] 误区 4：`data-*` 因没声明而报错
> 不会。非合法 JS 标识符的属性名被视为框架透传属性，即使未声明也放行。

> [!warning] 误区 5：`JSX.Element` 能告诉你 children / 属性类型
> 不能。它是「黑箱」，只表达「这是个 JSX 结果」。属性类型要去查 `IntrinsicElements` 或组件首参。

---

## ✏️ 巩固例题（5 道）

> [!note] 说明
> 前 2 题基础、中间 2 题进阶、最后 1 题综合。建议先独立思考，再展开答案。

### 第 1 题 · 编译模式

`<div />` 在 `react` 和 `react-jsx` 模式下分别翻译成什么？输出扩展名各是什么？

> [!quote]- 答案与解析
> **答案：** `react`（经典）翻译成 `React.createElement("div")`，输出 `.js`，需 `React` 在作用域；`react-jsx`（自动）翻译成 `_jsx("div", {}, void 0);`，输出 `.js`，自动导入 `react/jsx-runtime`。
>
> 解析：两者都输出 `.js`。真正保留 JSX 的是 `preserve`（`.jsx`）和 `react-native`（`.js`）。

### 第 2 题 · as 运算符

为什么 `.tsx` 里必须写 `const foo = bar as Foo;` 而不能写 `<Foo>bar`？`as` 在 `.ts` 里能用吗？

> [!quote]- 答案与解析
> **答案：** 尖括号断言与 JSX 标签都用尖括号，产生解析歧义，故 `.tsx` 禁用。`as` 在 `.ts`、`.tsx` 里都能用，行为完全一致。
>
> 解析：统一用 `as` 最稳妥，切换文件时不会失效。

### 第 3 题 · 内置元素

下面 `<bar />` 为什么报错？如何让它合法（两种改法）？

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
> **答案：** `IntrinsicElements` 只登记了 `foo`，`bar` 不是合法内置标签。两种改法：① 显式加 `bar: any`；② 用通配索引器 `[elemName: string]: any;` 放行所有标签。
>
> 解析：`IntrinsicElements` 就是内置标签的「类型白名单」。

### 第 4 题 · 属性检查

判断每行对错并说明原因：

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
> **答案：** `<foo requiredProp="bar" />` ✅ 必填 string 合法；`<foo />` ❌ 缺 `requiredProp`；`<foo requiredProp={0} />` ❌ 应为 string 却是 number；`<foo ... data-id="x" />` ✅ `data-id` 非合法 JS 标识符，视为透传属性。
>
> 解析：属性检查等价于对「元素属性类型」做对象字面量检查，但对非标识符属性名网开一面。

### 第 5 题 · 综合

为设计 JSX 框架回答：① 经典运行时下 `JSX` 命名空间该放哪里？② 如何限制只有带 `render()` 的类能当组件？③ 想让组件返回字符串也合法，用哪个类型（TS 5.1+）？

> [!quote]- 答案与解析
> **答案：**
> 1. 经典运行时下 `JSX` 命名空间要定义在 **JSX 工厂最顶层标识符**上：工厂是 `React.createElement` 就写 `React.JSX`，是 `h` 就写 `h.JSX`。找不到时回退到全局 `JSX`。
> 2. 增强 `JSX.ElementClass` 加入 `render` 要求（`interface ElementClass { render: any; }`），没有 `render` 的类实例无法赋值，被拒绝。
> 3. 指定 `JSX.ElementType`，把「返回字符串的组件签名」加入其联合分支。它只管什么能当组件类型，props 仍由首参定义。
>
> 解析：三问对应三大机制——命名空间定位、类组件约束、组件类型定制，体现 TS 对 JSX「可深度定制」的设计。

---

> [!success] 完成本篇！
> 下一篇推荐阅读 [[07-混入|07 · 混入]]，了解「泛型 + 类继承组合类」的复用方式；对 `namespace JSX` 不熟可回看 [[08-命名空间|08 · 命名空间]]。
