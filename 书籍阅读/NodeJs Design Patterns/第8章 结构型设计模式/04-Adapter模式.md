---
title: 04 Adapter 适配器
tags: [Node.js, 读书总结, 设计模式, Adapter]
book: Node.js Design Patterns 4e
chapter: 8
section: 04
doc_snapshot: Node.js v26.15.1 LTS (2026-12-22)
---

# 04 · Adapter 适配器

> [!quote] 一句话核心
> **Adapter** 把一个类的接口**翻译**成另一个接口，让原本不兼容的两个对象能协作。它不改任何一方，只是夹在中间做"协议转换"——是**遗留系统接入**与**统一抽象**最常用的手法。

⬅️ [[书籍阅读/NodeJs Design Patterns/第8章 结构型设计模式/03-Decorator与ES装饰器|03 Decorator 与 ES 装饰器]] ｜ 🏠 [[书籍阅读/NodeJs Design Patterns/第8章 结构型设计模式/00-第8章导读|本章导读]] ｜ 下一章 [[书籍阅读/NodeJs Design Patterns/第9章 行为型设计模式/00-第9章导读|第9章 行为型设计模式]] ➡️

---

## 🧱 结构

![[书籍阅读/NodeJs Design Patterns/第8章 结构型设计模式/img/图8-3-Adapter模式结构.webp|420]]

*图 8.3　Adapter 实现 Client 期望的接口，内部调用 Adaptee 的（不兼容的）接口（原书 Figure 8.3）*

```js
// 场景：业务层想用"统一的 key-value 存储接口"，但手里有一堆不同 API 的实现
// 目标接口（Client 只认它）：
//   async get(key): Promise<any>
//   async set(key, value): Promise<void>
//   async del(key): Promise<void>

// Adaptee：Level 数据库（真实 API 是 get/put/del 的事件式或回调式）
// 适配器：把 Level 的回调/Promise API 翻译成我们的接口，并处理值编码
export class LevelAdapter {
  #db
  constructor(levelDb) { this.#db = levelDb }

  async get(key) {
    try {
      const raw = await this.#db.get(key)
      return JSON.parse(raw)                 // 写入时序列化，读出时还原
    } catch (err) {
      if (err.code === 'LEVEL_NOT_FOUND') return undefined    // 找不到不是错误
      throw err
    }
  }
  async set(key, value) { await this.#db.put(key, JSON.stringify(value)) }
  async del(key) { await this.#db.del(key) }
}
```

```js
// 另一个方向：把回调式老库适配成 Promise/await
import { promisify } from 'node:util'
import * as legacyStore from 'old-store'

export const store = {
  get: promisify(legacyStore.get),
  set: promisify(legacyStore.put),
  del: promisify(legacyStore.remove),
}
```

## 📊 与 Proxy、Decorator、Facade 的边界

| 模式 | 目的 | 接口是否变化 | 典型使用时机 |
| :--- | :--- | :--- | :--- |
| **Adapter** | 接口**不兼容** → 翻译成兼容 | 变（换成期望的接口） | 接旧系统、接第三方库、多实现统一 |
| Proxy | 接口**相同**，控制访问 | 不变 | 缓存、鉴权、懒加载 |
| Decorator | 接口**相同**，叠加职责 | 不变 | 功能可叠加、可组合 |
| Facade | 接口**更简单**，隐藏子系统 | 变（简化、聚合） | 给复杂模块提供统一门面、跨层调用 |

> [!warning] 什么时候该用、什么时候不该用
> - **该用**：无法修改对方代码（第三方、历史遗留），又想让自己的业务代码只依赖一个干净接口。
> - **该用**：同一领域有多个实现（SQLite/MySQL/S3/内存），适配器能抹平差异，配合工厂/DI 切换。
> - **不该用**：只是为了"以后可能换"就提前加一层；对方 API 稳定且就是你想要的形态时，直接调用更清晰。

## 🧩 与工厂/DI 的组合

```js
// 适配器 + 工厂：按配置返回适配后的统一接口，业务代码零感知
export function createKeyValueStore(cfg) {
  switch (cfg.driver) {
    case 'level': return new LevelAdapter(new Level(cfg.path))
    case 'memory': return new MemoryAdapter()
    case 'redis': return new RedisAdapter(new Redis(cfg.url))
    default: throw new Error(`不支持的驱动 ${cfg.driver}`)
  }
}
```

> [!info]- 🔍 书 × 官网核对（Node.js v26.15.1 LTS）
> | 核对点 | 书中说法 | 官网当前口径 | 结论 |
> | :--- | :--- | :--- | :--- |
> | `util.promisify` 充当"回调 → Promise 适配器" | 书中有 promisify 章节（第 5 章） | 官网 `util.promisify` 一致 | 一致 |
> | Level/Redis 适配器 | 第三方库，非核心 | 需另查库官方文档 | 非 Node 核心 |
> | 模式本身 | GoF 结构型 | nodejs.org 无对应概念条目 | 非 Node 核心概念 |
>
> 官方出处：[util.promisify](https://nodejs.org/api/util.html#utilpromisifyoriginal)

> [!quote]- 🧠 自测
> **Q1：** 用一句话区分 Adapter 与 Proxy。
> **A1：** Adapter 改变接口使之可用，Proxy 保持接口一致但控制访问。
>
> **Q2：** 为什么"回调式老库 → Promise"也算 Adapter？
> **A2：** 它把一种调用约定（error-first 回调）翻译成另一种（Promise/await），未改动被适配方，调用方接口因此统一。

🔗 **前置**：[[书籍阅读/NodeJs Design Patterns/第8章 结构型设计模式/03-Decorator与ES装饰器|03 Decorator 与 ES 装饰器]] ｜ **相关**：[[书籍阅读/NodeJs Design Patterns/第7章 创建型设计模式/01-工厂与建造者|01 工厂与建造者]]、[[书籍阅读/NodeJs Design Patterns/第7章 创建型设计模式/04-依赖注入DI|04 依赖注入 DI]]

⬅️ [[书籍阅读/NodeJs Design Patterns/第8章 结构型设计模式/03-Decorator与ES装饰器|03 Decorator 与 ES 装饰器]] ｜ 🏠 [[书籍阅读/NodeJs Design Patterns/第8章 结构型设计模式/00-第8章导读|本章导读]] ｜ 下一章 [[书籍阅读/NodeJs Design Patterns/第9章 行为型设计模式/00-第9章导读|第9章 行为型设计模式]] ➡️
