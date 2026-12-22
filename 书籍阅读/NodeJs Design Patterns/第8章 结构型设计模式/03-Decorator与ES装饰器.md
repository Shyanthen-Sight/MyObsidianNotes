---
title: 03 Decorator 与 ES 装饰器
tags: [Node.js, 读书总结, 设计模式, Decorator]
book: Node.js Design Patterns 4e
chapter: 8
section: 03
doc_snapshot: Node.js v26.15.1 LTS (2026-12-22)
---

# 03 · Decorator 与 ES 装饰器

> [!quote] 一句话核心
> **Decorator** 在**不改变原对象接口**的前提下，动态地叠加职责：每个装饰器持有一个被装饰对象，做点额外的事再转发。JS 里可以用**类继承/函数包装**手写，也可以等 **ECMAScript 装饰器**（`@decorator`）落地；它和 Proxy 结构像、意图不同。

⬅️ [[书籍阅读/NodeJs Design Patterns/第8章 结构型设计模式/02-Proxy实战与ChangeObserver|02 Proxy 实战与 Change Observer]] ｜ 🏠 [[书籍阅读/NodeJs Design Patterns/第8章 结构型设计模式/00-第8章导读|本章导读]] ｜ 下一篇 [[书籍阅读/NodeJs Design Patterns/第8章 结构型设计模式/04-Adapter模式|04 Adapter 适配器]] ➡️

---

## 🧱 结构

![[书籍阅读/NodeJs Design Patterns/第8章 结构型设计模式/img/图8-2-Decorator模式结构.webp|420]]

*图 8.2　Decorator 与组件实现同一接口，内部持有另一个组件（原书 Figure 8.2）*

```js
// 书中案例：给"存储层"叠加能力（Level 数据库示例的简化版）
class BaseStore {
  async get(key) { /* 读底层 */ }
  async put(key, value) { /* 写底层 */ }
}

// 装饰器 1：给值加时间戳/版本
class VersionedStore {
  constructor(inner, clock = Date.now) { this.inner = inner; this.clock = clock }
  get(key) { return this.inner.get(key) }
  put(key, value) { return this.inner.put(key, { value, at: this.clock() }) }
}

// 装饰器 2：写操作前校验
class ValidatedStore {
  constructor(inner) { this.inner = inner }
  get(key) { return this.inner.get(key) }
  put(key, value) {
    if (!key || typeof value === 'undefined') throw new Error('key/value 必填')
    return this.inner.put(key, value)
  }
}

// 任意顺序叠加，形成"洋葱"
const store = new ValidatedStore(new VersionedStore(new BaseStore()))
```

## 🎯 ES 装饰器（`@` 语法）

```js
// 方法装饰器：对"返回布尔值的查询方法"自动记录耗时（示意，按 Stage 3 提案写法）
function timed(value, context) {
  const orig = value
  return function (...args) {
    const t0 = performance.now()
    try { return orig.apply(this, args) }
    finally { console.log(`${context.name} ${(performance.now() - t0).toFixed(2)}ms`) }
  }
}

class UserRepo {
  @timed
  async findById(id) { /* ... */ }
}
```

| 装饰器类型 | 装饰谁 | 典型用途 |
| :--- | :--- | :--- |
| 类装饰器 | 整个类 | 注册、冻结、注入元信息 |
| 方法装饰器 | 类方法 | 计时、缓存、鉴权、重试 |
| 访问器装饰器 | getter/setter | 校验、懒计算 |
| 字段装饰器 | 类字段 | 序列化声明、校验规则 |
| 上下文 `context` | 提供 `name`/`kind`/`addInitializer` | 不靠反射拿信息，比老提案更清晰 |

```jsonc
// Node / TS 当前支持状态要看清
// - TS 5.0+ 支持标准（Stage 3）装饰器语义：experimentalDecorators: false
// - 传统实验装饰器（@Component 那一套）需要 experimentalDecorators: true
// - Node 直接运行 TS 的"类型剥离"模式不支持装饰器（需要生成代码，属不可擦除语法）
```

## ⚖️ Proxy vs Decorator：结构相似，意图不同

| 维度 | Proxy | Decorator |
| :--- | :--- | :--- |
| 接口 | 与原对象**完全一致** | 与组件一致（同一抽象） |
| 内部持有 | 一个真实对象 | 一个被装饰的组件 |
| 意图 | **控制访问**（缓存、鉴权、懒加载、日志） | **叠加职责**（一个对象可加多个独立功能） |
| 叠加方式 | 通常包一层拦截全部 | 可任意多层、顺序有语义 |
| 实现手段 | 手写 or 语言级 `Proxy` | 手写包装类/函数 or `@decorator` |
| 失败表现 | 代理任何方法都可能受影响 | 只改被装饰的方法/类 |

> [!warning] 实践点
> - **装饰器顺序有语义**：`A(B(x))` 与 `B(A(x))` 不同，注册/组合时要固定顺序并写清。
> - **别用继承做装饰**：`class CachedStore extends ValidatedStore extends ...` 会类爆炸；组合 + 转发更灵活。
> - **ES 装饰器正在标准化**：语法/语义与 babel legacy、TS experimental 有差异，跨工具链注意配置。

> [!info]- 🔍 书 × 官网核对（Node.js v26.15.1 LTS）
> | 核对点 | 书中说法 | 官网当前口径 | 结论 |
> | :--- | :--- | :--- | :--- |
> | 装饰器标准化进展 | 介绍 TC39 Stage 3 提案 | 提案仍处 Stage 3，未进入 ECMAScript 正式版；TS 5.0+ 支持新语义，Node 类型剥离不支持装饰器 | 一致（需注明工具链差异） |
> | 手写函数包装/类包装 | 可行 | 纯 JS 语义，无版本限制 | 一致 |
>
> 官方出处：[TypeScript 5.0 Decorators](https://www.typescriptlang.org/docs/handbook/decorators.html) ｜ [TC39 decorators proposal](https://github.com/tc39/proposal-decorators)

> [!quote]- 🧠 自测
> **Q1：** Proxy 和 Decorator 最容易混淆的一点是什么？一句话区分。
> **A1：** Proxy 偏"控制对同一对象的访问"，Decorator 偏"给对象叠加可组合的额外职责"。
>
> **Q2：** 为什么说"用继承做装饰"不好？
> **A2：** 每加一种能力就要多一个子类，能力组合会带来类数量组合爆炸，且编译期固定的继承关系不如运行期叠加灵活。

🔗 **前置**：[[书籍阅读/NodeJs Design Patterns/第8章 结构型设计模式/01-Proxy模式与实现技术|01 Proxy 模式与实现技术]] ｜ **相关**：[[书籍阅读/NodeJs Design Patterns/第8章 结构型设计模式/04-Adapter模式|04 Adapter 适配器]] ｜ **跨书**：[[书籍阅读/NodeJs Design Patterns/第9章 行为型设计模式/02-Template与Middleware|02 Template 与 Middleware]]

⬅️ [[书籍阅读/NodeJs Design Patterns/第8章 结构型设计模式/02-Proxy实战与ChangeObserver|02 Proxy 实战与 Change Observer]] ｜ 🏠 [[书籍阅读/NodeJs Design Patterns/第8章 结构型设计模式/00-第8章导读|本章导读]] ｜ 下一篇 [[书籍阅读/NodeJs Design Patterns/第8章 结构型设计模式/04-Adapter模式|04 Adapter 适配器]] ➡️
