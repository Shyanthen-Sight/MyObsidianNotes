---
title: 02 Proxy 实战：Change Observer
tags: [Node.js, 读书总结, 设计模式, Proxy, 响应式]
book: Node.js Design Patterns 4e
chapter: 8
section: 02
doc_snapshot: Node.js v26.15.1 LTS (2026-12-22)
---

# 02 · Proxy 实战：Change Observer（变更观察）

> [!quote] 一句话核心
> 用 `Proxy` 拦截 `set`/`deleteProperty`，就能把"对象被改了"这件事变成可订阅的事件——这就是 **Change Observer**，也是 Vue 3 响应式、MobX 一类库的最小内核。

⬅️ [[书籍阅读/NodeJs Design Patterns/第8章 结构型设计模式/01-Proxy模式与实现技术|01 Proxy 模式与实现技术]] ｜ 🏠 [[书籍阅读/NodeJs Design Patterns/第8章 结构型设计模式/00-第8章导读|本章导读]] ｜ 下一篇 [[书籍阅读/NodeJs Design Patterns/第8章 结构型设计模式/03-Decorator与ES装饰器|03 Decorator 与 ES 装饰器]] ➡️

---

## ⚙️ 最小实现

```js
import { EventEmitter } from 'node:events'

function createObservable(target) {
  const bus = new EventEmitter()
  const proxy = new Proxy(target, {
    set(t, prop, value, receiver) {
      const prev = t[prop]
      const ok = Reflect.set(t, prop, value, receiver)
      if (ok && prev !== value) {
        bus.emit('change', { prop, prev, value })          // 只在值真的变化时通知
      }
      return ok
    },
    deleteProperty(t, prop) {
      const existed = prop in t
      const ok = Reflect.deleteProperty(t, prop)
      if (ok && existed) bus.emit('change', { prop, prev: t[prop], value: undefined, deleted: true })
      return ok
    },
  })
  return { proxy, on: (fn) => bus.on('change', fn) }
}
```

```js
const { proxy: user, on } = createObservable({ name: 'Ada', age: 36 })
on(({ prop, prev, value }) => console.log(`${prop}: ${prev} → ${value}`))
user.name = 'Grace'      // name: Ada → Grace
user.name = 'Grace'      // 值相同，不触发
delete user.age          // age: 36 → undefined
```

## 🧠 深度观察与数组

```js
// 默认只观察到第一层：改 user.address.city 不会触发，除非递归包装
function deepObservable(obj, onChange) {
  const seen = new WeakMap()                          // 防止同一对象被重复代理 / 循环引用
  const wrap = (target) => {
    if (target === null || typeof target !== 'object') return target
    if (seen.has(target)) return seen.get(target)
    const proxy = new Proxy(target, {
      get(t, prop, receiver) {
        const v = Reflect.get(t, prop, receiver)
        return typeof v === 'object' && v !== null ? wrap(v) : v   // 读到子对象时也包上
      },
      set(t, prop, value, receiver) {
        const prev = t[prop]
        const ok = Reflect.set(t, prop, wrap(value), receiver)
        if (ok && prev !== value) onChange?.({ target: t, prop, prev, value })
        return ok
      },
    })
    seen.set(target, proxy)
    return proxy
  }
  return wrap(obj)
}
```

| 难点 | 说明 | 处理 |
| :--- | :--- | :--- |
| 嵌套对象 | `set` 只拦一层 | `get` 时把子对象也包上（惰性深度代理） |
| 数组方法 | `push` 会先 `set` 索引再 `set` `length` | 可能触发两次通知，可合并/去抖 |
| 循环引用 | 对象互相引用导致无限包装 | `WeakMap` 缓存已代理对象 |
| 私有字段 | 代理后 `this` 变化 | 类实例不建议直接代理，改包装方法或使用 getter/setter |

## 🧩 与 EventEmitter / 不可变的对比

| 方案 | 通知粒度 | 侵入性 | 适用 |
| :--- | :--- | :--- | :--- |
| Proxy Change Observer | 任意属性变化自动捕获 | 对使用方透明（拿到的是代理） | 状态库、表单、配置热更新 |
| EventEmitter 手写事件 | 由代码显式 `emit` | 需要每个写入口都记得发事件 | 业务事件、领域事件 |
| 不可变数据（每次生成新对象） | 靠引用比较判断变化 | 写起来繁琐但可预测 | 函数式状态管理（Redux） |

> [!warning] 什么时候别用 Proxy 做观察
> - **高频写入的热数据**（每秒上万次）：每次 `set` 都进 trap + 发事件，开销明显。
> - **需要"历史/可回溯"**：不可变快照 + diff 更简单可靠。
> - **第三方类实例**：内部依赖 `this` 或私有字段，代理后容易出现奇怪错误，改用显式事件或包装方法更稳。

> [!info]- 🔍 书 × 官网核对（Node.js v26.15.1 LTS）
> | 核对点 | 书中说法 | 官网当前口径 | 结论 |
> | :--- | :--- | :--- | :--- |
> | 该模式性质 | 基于 `Proxy` 的应用模式 | 官网无对应 API；`Proxy`/`Reflect` 属 ECMAScript | 非 Node 核心概念 |
> | 通知机制 | 结合 `EventEmitter` 或回调 | `node:events` 为稳定核心模块 | 一致 |
>
> 官方出处：[node:events](https://nodejs.org/api/events.html) ｜ [MDN: Proxy](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Proxy)

> [!quote]- 🧠 自测
> **Q1：** 为什么在 `set` 里要比较 `prev !== value`？
> **A1：** 赋相同的值不应视为变化，否则会触发无意义的重渲染/通知风暴。
>
> **Q2：** 深层对象怎么观察？为什么用 `WeakMap`？
> **A2：** 在 `get` 返回子对象时顺带包装；`WeakMap` 缓存已包装对象，避免同一对象被多次代理，并允许垃圾回收。
>
> **Q3：** 为什么数组 `push` 可能触发两次变化通知？
> **A3：** `push` 先设置索引元素（触发一次 `set`），再更新 `length`（再触发一次）。

🔗 **前置**：[[书籍阅读/NodeJs Design Patterns/第8章 结构型设计模式/01-Proxy模式与实现技术|01 Proxy 模式与实现技术]] ｜ **相关**：[[书籍阅读/NodeJs Design Patterns/第3章 回调与事件/03-EventEmitter基础与错误传播|03 EventEmitter 基础与错误传播]]

⬅️ [[书籍阅读/NodeJs Design Patterns/第8章 结构型设计模式/01-Proxy模式与实现技术|01 Proxy 模式与实现技术]] ｜ 🏠 [[书籍阅读/NodeJs Design Patterns/第8章 结构型设计模式/00-第8章导读|本章导读]] ｜ 下一篇 [[书籍阅读/NodeJs Design Patterns/第8章 结构型设计模式/03-Decorator与ES装饰器|03 Decorator 与 ES 装饰器]] ➡️
