---
title: 01 Proxy 模式与实现技术
tags: [Node.js, 读书总结, 设计模式, Proxy]
book: Node.js Design Patterns 4e
chapter: 8
section: 01
doc_snapshot: Node.js v26.15.1 LTS (2026-12-22)
---

# 01 · Proxy 模式与实现技术

> [!quote] 一句话核心
> Proxy 提供一个**同接口的替身**，在请求到达真实对象前后插入控制（缓存、日志、访问控制、懒加载）。在 JS 里它既可以**手工实现**（同名方法转发），也可以直接用语言内置的 `Proxy` 对象拦截任意属性访问（`get`/`set`/`apply`…）。

⬅️ [[书籍阅读/NodeJs Design Patterns/第8章 结构型设计模式/00-第8章导读|🏠 本章导读]] ｜ 下一篇 [[书籍阅读/NodeJs Design Patterns/第8章 结构型设计模式/02-Proxy实战与ChangeObserver|02 Proxy 实战与 Change Observer]] ➡️

---

## 🧱 结构

![[书籍阅读/NodeJs Design Patterns/第8章 结构型设计模式/img/图8-1-Proxy模式结构.webp|420]]

*图 8.1　Proxy 与 Subject 实现同一接口，Client 只认接口，不知道手里是真实对象还是替身（原书 Figure 8.1）*

```js
// 手写 Proxy：暴露与真实对象相同的接口，在调用前后插入逻辑
class CachedRepo {
  #real
  #cache = new Map()
  constructor(real) { this.#real = real }
  async findById(id) {
    if (this.#cache.has(id)) return this.#cache.get(id)
    const v = await this.#real.findById(id)
    this.#cache.set(id, v)
    return v
  }
  // 其他方法原样转发（或直接用 Proxy 动态转发，见下）
  save(entity) { return this.#real.save(entity) }
}
```

## 🪄 语言级 Proxy：拦截属性访问

```js
// Proxy + Reflect：拦截点只写一次，所有属性/方法自动转发并增强
const timings = new Map()

function withTiming(target, label) {
  return new Proxy(target, {
    get(t, prop, receiver) {
      const orig = Reflect.get(t, prop, receiver)
      if (typeof orig !== 'function') return orig          // 非函数属性原样返回
      return (...args) => {
        const t0 = performance.now()
        try {
          const r = orig.apply(t, args)
          return r
        } finally {
          const ms = (performance.now() - t0).toFixed(2)
          timings.set(`${label}.${String(prop)}`, ms)
        }
      }
    },
  })
}

const db = withTiming(realDb, 'db')
await db.query('SELECT 1')          // 自动记录耗时，调用方无感
```

| 拦截 trap | 触发时机 | 模式用途 |
| :--- | :--- | :--- |
| `get` / `set` | 读写属性 | 缓存、日志、默认值、变更通知 |
| `apply` | 函数调用（目标为函数） | 包装函数而不改变接口 |
| `construct` | `new` 调用 | 返回被包装实例 |
| `has` / `deleteProperty` | `in` / `delete` | 虚拟字段、权限控制 |
| `getPrototypeOf` / `ownKeys` | 反射操作 | 隐藏内部字段（谨慎） |

## 💻 书中案例：给日志流加"着色"的代理

```js
// 原书示例：不改 Writable 的实现，用 Proxy 拦截 write，给文本着色
import { Writable } from 'node:stream'
import { styleText } from 'node:util'

function coloredProxy(stream, color) {
  return new Proxy(stream, {
    get(target, prop) {
      if (prop === 'write') {
        return (chunk, enc, cb) => target.write(styleText(color, String(chunk)), enc, cb)
      }
      const v = Reflect.get(target, prop, target)
      return typeof v === 'function' ? v.bind(target) : v      // 绑定 this，避免 receiver 变成代理
    },
  })
}

const out = coloredProxy(new Writable({ write(c, e, cb) { process.stdout.write(c); cb() } }), 'green')
out.write('hello\n')
```

> [!warning] 用语言级 Proxy 的三个坑
> 1. **`this` 指向代理而非目标**：内部用 `#private` 字段或依赖 `this` 的方法会报错；方法要 `bind(target)` 或在 trap 里 `apply` 到 target。
> 2. **性能**：每次属性访问都进 trap，热路径（循环里调用上万次）会被放慢；高频调用应改用手写包装或 `Object.defineProperty`。
> 3. **不透明**：`Object.keys`、`instanceof`、`JSON.stringify`、框架的类型检测可能因代理而异常；有些库不接受 Proxy 包装的对象。

> [!info]- 🔍 书 × 官网核对（Node.js v26.15.1 LTS）
> | 核对点 | 书中说法 | 官网当前口径 | 结论 |
> | :--- | :--- | :--- | :--- |
> | `Proxy`/`Reflect` | 语言内置 | ECMAScript 标准，Node 支持；官网无独立条目 | 一致 |
> | 书中着色示例用的色彩 API | 早期版本用第三方库/chalk | 官网 `util.styleText`（v20.12+）内置文本样式，无需依赖 | 书略旧（可用内置替代） |
> | 代理 Writable 的私有字段问题 | 书中提醒 `this` 绑定 | Node 内部流实现大量使用 `#private`，代理流对象需转发到目标 | 一致 |
>
> 官方出处：[util.styleText](https://nodejs.org/api/util.html#utilstyletextformat-text) ｜ [MDN: Proxy](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Proxy)

> [!quote]- 🧠 自测
> **Q1：** Proxy 模式与直接修改原对象（monkey patching）相比的优势？
> **A1：** 原对象不变、可控范围（只影响经代理的调用）、可叠加多个代理；补丁是全局副作用。
>
> **Q2：** 为什么 Proxy 包装流对象时方法要 `bind(target)`？
> **A2：** 否则方法里的 `this` 是代理对象，代理上没有目标的私有字段/内部槽，会抛错或行为异常。

🔗 **前置**：[[书籍阅读/NodeJs Design Patterns/第6章 流/03-Writable与背压机制|03 Writable 与背压机制]] ｜ **相关**：[[书籍阅读/NodeJs Design Patterns/第8章 结构型设计模式/02-Proxy实战与ChangeObserver|02 Proxy 实战与 Change Observer]] ｜ **易混**：[[书籍阅读/NodeJs Design Patterns/第8章 结构型设计模式/03-Decorator与ES装饰器|03 Decorator 与 ES 装饰器]]

⬅️ 🏠 [[书籍阅读/NodeJs Design Patterns/第8章 结构型设计模式/00-第8章导读|本章导读]] ｜ 下一篇 [[书籍阅读/NodeJs Design Patterns/第8章 结构型设计模式/02-Proxy实战与ChangeObserver|02 Proxy 实战与 Change Observer]] ➡️
