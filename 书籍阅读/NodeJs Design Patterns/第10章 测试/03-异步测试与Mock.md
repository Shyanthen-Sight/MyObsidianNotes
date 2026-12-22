---
title: 03 异步测试与 Mock
tags: [Node.js, 读书总结, 测试, Mock]
book: Node.js Design Patterns 4e
chapter: 10
section: 03
doc_snapshot: Node.js v26.15.1 LTS (2026-12-22)
---

# 03 · 异步测试与 Mock

> [!quote] 一句话核心
> 异步测试的关键是**让运行器知道何时结束**（`await` / `return` Promise / 回调）；测试替身的关键是**只替换边界**（时间、网络、数据库、随机数），不要为了好测去 mock 被测代码自己的逻辑。

⬅️ [[书籍阅读/NodeJs Design Patterns/第10章 测试/02-node-test入门与组织|02 node:test 入门与组织]] ｜ 🏠 [[书籍阅读/NodeJs Design Patterns/第10章 测试/00-第10章导读|本章导读]] ｜ 下一篇 [[书籍阅读/NodeJs Design Patterns/第10章 测试/04-集成测试与E2E|04 集成测试与 E2E]] ➡️

---

## ⏱️ 异步测试的写法

```js
import { test, mock } from 'node:test'
import assert from 'node:assert/strict'

// ① async/await：最常见
test('加载用户', async () => {
  const u = await loadUser(1)
  assert.equal(u.id, 1)
})

// ② 回调风格：用 t.mock.timers 或手动 done（t 有 cleanup 钩子）
test('回调也能测', (t, done) => {
  legacyLoad(1, (err, u) => {
    assert.ifError(err)
    assert.equal(u.id, 1)
    done()
  })
})

// ③ 断言 rejection：一定要 await，否则测试"提前通过"
test('非法 id 抛错', async () => {
  await assert.rejects(() => loadUser(-1), /invalid id/)
})
```

```js
// 虚拟时间：不真等 30 秒，把 setTimeout 变成可控的
test('30s 后超时', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  let timedOut = false
  withTimeout(slowTask, 30_000).catch(() => { timedOut = true })
  t.mock.timers.tick(30_000)            // 虚拟推进时间
  assert.equal(timedOut, true)          // 注意：tick 后需要让微任务跑一轮
})
```

## 🎭 Mock：`node:test` 内置的 mock

```js
import { mock } from 'node:test'

// mock.fn：造一个带调用记录的替身函数
const send = mock.fn(async (to, body) => ({ to, ok: true }))
const notifier = createNotifier({ send })

await notifier.welcome('ada@example.com')
assert.equal(send.mock.callCount(), 1)
assert.deepEqual(send.mock.calls[0].arguments, ['ada@example.com', '欢迎'])

// mock.method：替换对象上的方法（并可用 restore 还原）
const db = { query: async () => ({ rows: [] }) }
const stub = mock.method(db, 'query', async () => ({ rows: [{ id: 1 }] }))
await getPost(db, 1)
assert.equal(stub.mock.callCount(), 1)
stub.mock.restore()
```

| 替身 | 用在哪 | 注意 |
| :--- | :--- | :--- |
| 函数替身 `mock.fn` | 注入依赖后验证调用/返回 | 优先依赖注入（第 7 章），避免全局替换 |
| 方法替身 `mock.method` | 老代码里难注入的对象 | 用完 `mock.restoreAll()` 防止串扰 |
| 时间替身 `mock.timers` | 超时、重试、定时任务 | 要配合微任务刷新 |
| 模块替身 `mock.module`（实验性） | 无法注入时替换导入模块 | 需 `--experimental-test-module-mocks`；实验性 API 易变 |
| 外部服务替身（nock/msw/容器） | HTTP、第三方 API | 比 mock 模块更贴近真实边界 |

```js
// 用"手写假实现"替代 mock 库，往往更清晰：显式、无魔法、可复用
class FakeClock {
  constructor(now = 0) { this.now = now }
  nowMs() { return this.now }
  advance(ms) { this.now += ms }
}
const clock = new FakeClock(1000)
assert.equal(expiresIn(clock, 500), 500)      // 纯逻辑测试，不需要真时间
```

> [!warning] Mock 的四个反模式
> 1. **什么都 mock**：所有依赖都是假的，测试只验证了"我写了自己的实现"，真实集成问题一个都抓不到。
> 2. **断言调用次数/顺序过细**：重构就红；断言"结果与副作用"更稳。
> 3. **mock 了被测对象自身**：等于没测。
> 4. **忘了还原**：`mock.method`/模块 mock 不 restore 会污染后续用例。

> [!info]- 🔍 书 × 官网核对（Node.js v26.15.1 LTS）
> | 核对点 | 书中说法 | 官网当前口径 | 结论 |
> | :--- | :--- | :--- | :--- |
> | `node:test` 内置 mock | 提供 `mock.fn`/`mock.method`/`mock.timers` | 官网 `node:test` Mocking 章节一致；`mock.module` 标注 Stability 1.0 Experimental | 一致 |
> | 断言 rejects | `assert.rejects` 检查 Promise 拒绝 | 官网 `node:assert` 文档一致 | 一致 |
> | 虚拟时间 | `mock.timers` 支持 | 官网：支持 `setTimeout`/`setInterval`/`Date` 等 APIs | 一致 |
>
> 官方出处：[Mocking](https://nodejs.org/api/test.html#mocking) ｜ [assert.rejects](https://nodejs.org/api/assert.html#assertrejectsasyncfn-error-message)

> [!quote]- 🧠 自测
> **Q1：** 为什么 `assert.rejects` 前面一定要 `await`？
> **A1：** 不 await 时断言还没完成测试就结束，运行器认为通过，导致"假绿"。
>
> **Q2：** 什么情况下该用真实依赖而不是 mock？
> **A2：** 当被依赖方的真实行为是你要验证的重点（SQL、路由、序列化、事务）时，应做集成测试用真实数据库或容器。
>
> **Q3：** `mock.timers` 解决了什么问题？
> **A3：** 让时间可控可加速，测试超时/重试/定时逻辑无需真实等待，且结果确定。

🔗 **前置**：[[书籍阅读/NodeJs Design Patterns/第10章 测试/02-node-test入门与组织|02 node:test 入门与组织]] ｜ **相关**：[[书籍阅读/NodeJs Design Patterns/第7章 创建型设计模式/04-依赖注入DI|04 依赖注入 DI]]、[[书籍阅读/NodeJs Design Patterns/第10章 测试/04-集成测试与E2E|04 集成测试与 E2E]]

⬅️ [[书籍阅读/NodeJs Design Patterns/第10章 测试/02-node-test入门与组织|02 node:test 入门与组织]] ｜ 🏠 [[书籍阅读/NodeJs Design Patterns/第10章 测试/00-第10章导读|本章导读]] ｜ 下一篇 [[书籍阅读/NodeJs Design Patterns/第10章 测试/04-集成测试与E2E|04 集成测试与 E2E]] ➡️
