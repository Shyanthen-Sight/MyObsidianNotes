---
title: 02 创建 Promise、Promisify 与惰性 Promise
tags: [Node.js, 读书总结, Promise, promisify]
book: Node.js Design Patterns 4e
chapter: 5
section: 02
doc_snapshot: Node.js v26.15.1 LTS (2026-12-22)
---

# 02 · 创建 Promise、Promisify 与惰性 Promise

> [!quote] 一句话核心
> 创建 Promise 有两条正路：**把已有的 error-first 回调函数 `promisify`**，或**手写执行器包住事件/定时器**。而 **惰性 Promise** 指"只有在被 `then`/`await` 时才真正启动"——避免创建即执行带来的副作用与"未处理 rejection"。

⬅️ [[书籍阅读/NodeJs Design Patterns/第5章 Promise与async-await/01-Promise概念与API|01 Promise 概念与 API]] ｜ 🏠 [[书籍阅读/NodeJs Design Patterns/第5章 Promise与async-await/00-第5章导读|本章导读]] ｜ 下一篇 [[书籍阅读/NodeJs Design Patterns/第5章 Promise与async-await/03-串行并发与限流|03 串行、并发与限流]] ➡️

---

## 💻 三种创建方式

```js
import { promisify } from 'node:util'
import { readFile } from 'node:fs'

// ① promisify：遵守 error-first 的回调函数一行转 Promise
const readFileP = promisify(readFile)
const data = await readFileP('./config.json', 'utf8')

// ② 手写执行器：包住"只有一个成功回调"的 API（如定时器、EventEmitter）
function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

// ③ 工厂化：把回调风格函数批量转换（书里自定义的 promisify 思路）
function myPromisify(fn) {
  return function (...args) {
    return new Promise((resolve, reject) => {
      fn.call(this, ...args, (err, ...results) => {
        if (err) return reject(err)
        resolve(results.length > 1 ? results : results[0])   // 多返回值原样打包
      })
    })
  }
}
```

```js
// 带自定义 promisify 的实现：util.custom 让库作者决定怎么被转换
import util from 'node:util'
function query(sql, cb) {
  // 甚至调用形式都不同：@return Promise 直接返回，不走回调
  if (typeof cb !== 'function') return doQuery(sql)
  doQuery(sql).then((r) => cb(null, r)).catch(cb)
}
query[util.promisify.custom] = (sql) => doQuery(sql)
const queryP = util.promisify(query)
```

> [!warning] promisify 只认两条约定
> 回调必须在最后、错误必须在第一个；否则 `promisify` 得到的 Promise 会拿到错误的参数或永远不落定。`util.promisify(fn)[util.promisify.custom]` 的存在就是为了处理"不符合这两条但作者想支持转换"的函数。

## ⏳ Promise 的执行时机：创建即执行

```js
// 注意：执行器里的代码在 new Promise 的瞬间就同步执行了
const p = new Promise((resolve) => {
  console.log('立刻执行')            // 先打印
  doHeavyWork().then(resolve)
})
console.log('然后才轮到这行')

// ❌ 把 Promise 存进 map 当"缓存"，其实是缓存了"已经开始执行的一次性任务"
const cache = new Map()
function getUser(id) {
  if (!cache.has(id)) cache.set(id, new Promise((r) => r(loadUser(id))))   // 创建即开始
  return cache.get(id)
}
// 适合"并发去重"（同 id 只发一次），但不适合"现在不用、以后可能会用"
```

## 🦥 惰性 Promise

```js
// 惰性 Promise：包一层，只有 then 时才真正执行（返回 Promise 兼容对象）
function lazyPromise(fn) {
  let promise
  return {
    then(onFulfilled, onRejected) {
      promise ??= Promise.resolve().then(fn)     // 真正启动一次，之后共享
      return promise.then(onFulfilled, onRejected)
    },
    catch(onRejected) { return this.then(undefined, onRejected) },
    finally(onFinally) { return this.then().finally(onFinally) },
  }
}

const expensiveReport = lazyPromise(() => generateReport())   // 此时什么都没发生
// ... 直到有人 await / .then 才开始生成
```

| 需求 | 用哪种 |
| :--- | :--- |
| 同 id 的并发请求只要发一次 | 普通 Promise 缓存（"early promise"） |
| 任务可能根本用不到（按需加载） | 惰性 Promise / 直接写 async 函数调用 |
| 需要 `Promise` 实例方法（`Promise.all` 等） | 普通 Promise；惰性对象需自定义类似 thenable，`Promise.all` 也能接受 |

> [!info]- 🔍 书 × 官网核对（Node.js v26.15.1 LTS）
> | 核对点 | 书中说法 | 官网当前口径 | 结论 |
> | :--- | :--- | :--- | :--- |
> | `util.promisify` 与 `custom` 符号 | 可自定义转换规则 | 官网 `util.promisify` 文档：`util.promisify.custom` 支持覆盖 | 一致 |
> | Promise 执行器同步运行 | 创建即执行 | ECMAScript 规范：执行器在构造时同步调用；Node 文档无冲突 | 一致 |
> | 惰性 Promise | 书中自实现 thenable 实现惰性 | Promise 规范支持任意 thenable 被采用；无内置惰性 API | 一致 |
>
> 官方出处：[util.promisify](https://nodejs.org/api/util.html#utilpromisifyoriginal)

> [!quote]- 🧠 自测
> **Q1：** `promisify(fn)` 对 `fn` 有什么要求？不满足时怎么办？
> **A1：** 回调最后、错误第一、只调用一次；不满足时可用 `util.promisify.custom` 或手动包一层 `new Promise`。
>
> **Q2：** 为什么"缓存 Promise"不等于"缓存结果"？
> **A2：** 缓存的是一次已启动的操作；若该 Promise 被 reject，后续所有借用者都拿到同一个失败结果，需要缓存层决定是否删除缓存重试。
>
> **Q3：** 惰性 Promise 与直接写 `async () => {...}` 的区别？
> **A3：** 惰性对象可被多次 `then` 且只启动一次、启动延迟到首次订阅；async 函数一调用就立即开始执行。

🔗 **前置**：[[书籍阅读/NodeJs Design Patterns/第5章 Promise与async-await/01-Promise概念与API|01 Promise 概念与 API]] ｜ **相关**：[[书籍阅读/NodeJs Design Patterns/第5章 Promise与async-await/03-串行并发与限流|03 串行、并发与限流]]、[[书籍阅读/NodeJs Design Patterns/第11章 高级配方/02-请求批处理与缓存|02 请求批处理与缓存]]

⬅️ [[书籍阅读/NodeJs Design Patterns/第5章 Promise与async-await/01-Promise概念与API|01 Promise 概念与 API]] ｜ 🏠 [[书籍阅读/NodeJs Design Patterns/第5章 Promise与async-await/00-第5章导读|本章导读]] ｜ 下一篇 [[书籍阅读/NodeJs Design Patterns/第5章 Promise与async-await/03-串行并发与限流|03 串行、并发与限流]] ➡️
