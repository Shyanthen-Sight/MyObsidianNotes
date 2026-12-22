---
title: 04 async/await 与错误处理
tags: [Node.js, 读书总结, async, 错误处理]
book: Node.js Design Patterns 4e
chapter: 5
section: 04
doc_snapshot: Node.js v26.15.1 LTS (2026-12-22)
---

# 04 · async/await 与错误处理

> [!quote] 一句话核心
> `async` 函数**必定返回 Promise**，`await` 把 Promise 拆开取值并把异步写法"同步化"。错误处理因此统一到 `try/catch/finally`，但两个陷阱必须记牢：**`return` 与 `return await` 不同**、**`forEach` 不会等待**。

⬅️ [[书籍阅读/NodeJs Design Patterns/第5章 Promise与async-await/03-串行并发与限流|03 串行、并发与限流]] ｜ 🏠 [[书籍阅读/NodeJs Design Patterns/第5章 Promise与async-await/00-第5章导读|本章导读]] ｜ 下一篇 [[书籍阅读/NodeJs Design Patterns/第5章 Promise与async-await/05-无限递归Promise解析链|05 无限递归 Promise 解析链]] ➡️

---

## ⚙️ async / await 的本质

```js
// async 函数 = 返回 Promise 的函数；return x 等价于 resolve(x)，throw e 等价于 reject(e)
async function f() { return 1 }
console.log(f() instanceof Promise)      // true

// await = 挂起当前 async 函数，等 Promise 落定；不阻塞线程
async function main() {
  console.log('1')
  const v = await Promise.resolve('2')
  console.log(v)
  console.log('3')
}
main()
console.log('4')                          // 输出顺序：1 4 2 3
```

```js
// 顶层 await：ESM 模块顶层可直接用（详见第 2 章）
const res = await fetch('https://example.com/api/health')
console.log(res.status)
```

## 🧯 错误处理：统一 try / catch / finally

```js
async function loadUser(id) {
  try {
    const res = await fetch(`/api/users/${id}`)
    if (!res.ok) throw new Error(`HTTP ${res.status}`)     // 业务错误也用 throw
    return await res.json()
  } catch (err) {
    console.error('加载用户失败', err)
    throw err                                               // 不吞错，继续上抛
  } finally {
    metrics.end('loadUser')                                 // 清理逻辑必走
  }
}
```

| 写法 | 行为 |
| :--- | :--- |
| `await p` | 成功取值；失败在当前位置抛出，可被 `try/catch` 捕获 |
| `return p`（async 内） | **不等待**：直接把这个 Promise 作为返回值交出，外层 `try` 里包不住它的 rejection |
| `return await p` | 等待落定后再返回；rejection 在函数内被 `catch` 捕获，栈也更完整 |
| 没 `await` 的 Promise | 未处理 rejection，可能让进程退出（`unhandledRejection`） |

```js
// ❌ return 的坑：try/catch 抓不到内层失败
async function bad() {
  try {
    return fetchData()                // 返回的是 Promise，不是结果
  } catch (e) {
    console.log('永远不会执行')        // fetchData 的 rejection 不会被这里捕获
  }
}

// ✅ 需要在这里处理错误 / 需要清理 / 需要保留调用栈 → 用 return await
async function good() {
  try {
    return await fetchData()
  } catch (e) {
    console.log('捕获到了', e)
    throw e
  }
}
```

## ⚠️ `forEach` + `async`：最经典的"以为串行其实没等"

```js
// ❌ forEach 不关心回调返回的 Promise，循环瞬间结束
items.forEach(async (item) => { await save(item) })
console.log('全部保存完毕')          // 提前打印，且错误成为 unhandledRejection

// ✅ 串行
for (const item of items) await save(item)

// ✅ 并发（需要限流就换成 TaskQueue / p-limit）
await Promise.all(items.map((item) => save(item)))
```

## 🧩 并发与限流在 async/await 下的写法

```js
// 并发：await Promise.all([...]) 即可；注意 map 里不要误写成 async 后什么都不返回
const users = await Promise.all(ids.map(async (id) => await loadUser(id)))

// 限流：async 迭代 + 小批量窗口（简单写法）；工程上更推荐 p-limit 或 TaskQueue
async function mapLimit(items, limit, fn) {
  const results = new Array(items.length)
  let next = 0
  async function worker() {
    while (next < items.length) {
      const i = next++
      results[i] = await fn(items[i])
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker))
  return results
}
```

> [!info]- 🔍 书 × 官网核对（Node.js v26.15.1 LTS）
> | 核对点 | 书中说法 | 官网当前口径 | 结论 |
> | :--- | :--- | :--- | :--- |
> | 顶层 await | 仅 ESM 可用 | 官网 ESM 文档：仅模块顶层支持，CJS 不支持 | 一致 |
> | `return` vs `return await` | 前者不捕获 rejection、不保留栈；后者会 | ESLint `no-return-await` 曾建议省略，但保留 `try` 内 `await` 仍是社区共识 | 一致 |
> | async 函数返回值展平 | thenable 会被采用 | Promise 规范一致 | 一致 |
>
> 官方出处：[async function](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/async_function) ｜ [Top-level await](https://nodejs.org/api/esm.html#top-level-await)

> [!quote]- 🧠 自测
> **Q1：** `return p` 与 `return await p` 在 `try/catch` 中有什么不同？
> **A1：** `return p` 立即返回 Promise，p 的 rejection 不在本函数 `catch` 范围；`return await p` 会等 p 落定，失败可在本函数 `catch` 捕获，栈信息也更完整。
>
> **Q2：** 为什么 `arr.forEach(async (x) => await f(x))` 不对？
> **A2：** `forEach` 丢弃回调返回的 Promise，既不等待也不处理错误；应改为 `for...of` + `await` 或 `Promise.all(map)`。
>
> **Q3：** 想限流并发处理 1000 条数据，用 `Promise.all(items.map(...))` 有什么问题？
> **A3：** 1000 个任务会瞬间同时启动，压垮下游或内存；应使用限流工具（TaskQueue、`p-limit`）或分窗处理。

🔗 **前置**：[[书籍阅读/NodeJs Design Patterns/第5章 Promise与async-await/03-串行并发与限流|03 串行、并发与限流]] ｜ **相关**：[[书籍阅读/NodeJs Design Patterns/第5章 Promise与async-await/05-无限递归Promise解析链|05 无限递归 Promise 解析链]] ｜ **跨书**：[[书籍阅读/Understanding JavaScript Promise/第4章 async与await/04-async与await|async 与 await]]

⬅️ [[书籍阅读/NodeJs Design Patterns/第5章 Promise与async-await/03-串行并发与限流|03 串行、并发与限流]] ｜ 🏠 [[书籍阅读/NodeJs Design Patterns/第5章 Promise与async-await/00-第5章导读|本章导读]] ｜ 下一篇 [[书籍阅读/NodeJs Design Patterns/第5章 Promise与async-await/05-无限递归Promise解析链|05 无限递归 Promise 解析链]] ➡️
