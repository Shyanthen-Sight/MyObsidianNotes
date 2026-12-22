---
title: 01 Strategy 与 State
tags: [Node.js, 读书总结, 设计模式, 行为型]
book: Node.js Design Patterns 4e
chapter: 9
section: 01
doc_snapshot: Node.js v26.15.1 LTS (2026-12-22)
---

# 01 · Strategy 策略模式与 State 状态模式

> [!quote] 一句话核心
> **Strategy**：把"可替换的算法"抽成一个对象/函数，让上下文在运行时切换——`if/switch` 的面向对象替身。**State**：当**行为取决于状态**时，把每个状态写成对象，状态自己决定"收到事件后变成哪个状态"。

⬅️ [[书籍阅读/NodeJs Design Patterns/第9章 行为型设计模式/00-第9章导读|🏠 本章导读]] ｜ 下一篇 [[书籍阅读/NodeJs Design Patterns/第9章 行为型设计模式/02-Template与Middleware|02 Template 与 Middleware]] ➡️

---

## 🎯 Strategy：把算法变成可插拔的"零件"

![[书籍阅读/NodeJs Design Patterns/第9章 行为型设计模式/img/图9-1-Strategy模式结构.webp|420]]

*图 9.1　Context 持有 Strategy 接口，具体策略可互换（原书 Figure 9.1）*

```js
// 书中案例：多格式配置加载（JSON / YAML / .env），用策略而非 switch
const strategies = {
  json: { ext: '.json', parse: (s) => JSON.parse(s) },
  yaml: { ext: '.yaml', parse: (s) => parseYaml(s) },
  env: { ext: '.env', parse: (s) => parseEnv(s) },
}

function createConfigLoader({ format, fs }) {
  const { parse, ext } = strategies[format]
  return {
    async load(base) {
      const raw = await fs.readFile(`${base}${ext}`, 'utf8')   // 依赖注入 fs，便于测试
      return parse(raw)
    },
  }
}
```

```js
// Node 里的"函数策略"更常见：策略就是一个函数，不必套类
const sorters = {
  byName: (a, b) => a.name.localeCompare(b.name),
  bySize: (a, b) => b.size - a.size,
}
items.sort(sorters[sortKey])          // 运行期切换，无需改 sort 调用
```

## 🔁 State：状态自己负责转移

![[书籍阅读/NodeJs Design Patterns/第9章 行为型设计模式/img/图9-2-State模式结构.webp|420]]

*图 9.2　Context 将行为委托给当前 State 对象，每个 State 可触发 Context 切换到下一个状态（原书 Figure 9.2）*

```js
// 酒店预订的状态机（原书案例）：可用、确认、完成、取消
class Booking {
  #state
  constructor() { this.#state = Available }
  setState(s) { this.#state = s }
  get state() { return this.#state.name }
  request() { this.#state.request(this) }
  confirm() { this.#state.confirm(this) }
  complete() { this.#state.complete(this) }
  cancel()  { this.#state.cancel(this) }
}

const Available = {
  name: 'available',
  request(b) { b.setState(Confirmed) },
  confirm(b) { throw new Error('还未请求') },
  complete(b) { throw new Error('还不允许完成') },
  cancel(b) { b.setState(Cancelled) },
}
const Confirmed = {
  name: 'confirmed',
  request(b) { throw new Error('已请求') },
  confirm(b) { throw new Error('已确认') },
  complete(b) { b.setState(Done) },
  cancel(b) { b.setState(Cancelled) },
}
// 非法转移由"当前状态对象没有该方法/直接抛错"表达，而不是一堆 if
```

![[书籍阅读/NodeJs Design Patterns/第9章 行为型设计模式/img/图9-3-State模式应用.webp|460]]

*图 9.3　预订流程里各状态间的合法转移（原书 Figure 9.3）*

| 维度 | Strategy | State |
| :--- | :--- | :--- |
| 谁决定用哪个 | 调用方/上下文显式选 | 状态对象自己在转移时决定 |
| 是否有"状态转移" | 没有 | 有，核心就是转移图 |
| 状态对象是否互相知晓 | 互不关心 | 需要知道可切换到哪些状态 |
| 典型场景 | 排序、解析、压缩策略、支付方式 | 订单/预订/工单、连接状态、状态机协议 |

> [!warning] 什么时候别硬套
> - 只有 2 个分支且不会变：`if` 更清楚。
> - 状态很多但转移简单：用表驱动（`transitions[state][event] = nextState`）比写 20 个状态类更实用。
> - 状态对象带状态（每次转移新建一个 vs 共享无状态对象）要想清：共享时状态对象不能存实例数据。

> [!info]- 🔍 书 × 官网核对（Node.js v26.15.1 LTS）
> | 核对点 | 书中说法 | 官网当前口径 | 结论 |
> | :--- | :--- | :--- | :--- |
> | Strategy / State 属 GoF 行为型模式 | 示例含 YAML/Level 等第三方 | 官网无对应概念；示例库需查各自文档 | 非 Node 核心概念 |
> | 示例中 YAML 解析 | 用 `js-yaml` 等 | Node 无内置 YAML，需第三方 | 事实一致 |
>
> 官方出处：[MDN: Object-oriented JavaScript](https://developer.mozilla.org/en-US/docs/Learn/JavaScript/Objects/Object-oriented_programming)

> [!quote]- 🧠 自测
> **Q1：** Strategy 与 State 都"委托给另一个对象"，差别在哪？
> **A1：** Strategy 由外部选择用哪个算法，策略之间不认识彼此；State 由当前状态驱动转移，状态之间构成迁移图。
>
> **Q2：** 用表驱动替代状态类时，表长什么样？
> **A2：** 形如 `{ 当前状态: { 事件: 下一状态或处理函数 } }`，收到事件时查表执行并更新状态，非法组合查不到即报错。

🔗 **前置**：[[书籍阅读/NodeJs Design Patterns/第7章 创建型设计模式/01-工厂与建造者|01 工厂与建造者]] ｜ **相关**：[[书籍阅读/NodeJs Design Patterns/第9章 行为型设计模式/02-Template与Middleware|02 Template 与 Middleware]] ｜ **跨书**：[[书籍阅读/NodeJs Design Patterns/第11章 高级配方/03-取消异步操作|03 取消异步操作]]

⬅️ 🏠 [[书籍阅读/NodeJs Design Patterns/第9章 行为型设计模式/00-第9章导读|本章导读]] ｜ 下一篇 [[书籍阅读/NodeJs Design Patterns/第9章 行为型设计模式/02-Template与Middleware|02 Template 与 Middleware]] ➡️
