---
title: 02 Node.js 回调约定
tags: [Node.js, 读书总结, 回调, 错误处理]
book: Node.js Design Patterns 4e
chapter: 3
section: 02
doc_snapshot: Node.js v26.15.1 LTS (2026-12-22)
---

# 02 · Node.js 回调约定

> [!quote] 一句话核心
> Node 的回调有两条铁律：**回调是最后一个参数**、**错误永远是回调的第一个参数（error-first）**。照着写，错误就能沿着回调链一路传回发起者；不照写，异常就会在无人预料的地方炸成 `uncaughtException`。

⬅️ [[书籍阅读/NodeJs Design Patterns/第3章 回调与事件/01-回调模式与CPS及Zalgo|01 回调模式、CPS 与 Zalgo]] ｜ 🏠 [[书籍阅读/NodeJs Design Patterns/第3章 回调与事件/00-第3章导读|本章导读]] ｜ 下一篇 [[书籍阅读/NodeJs Design Patterns/第3章 回调与事件/03-EventEmitter基础与错误传播|03 EventEmitter 基础与错误传播]] ➡️

---

## 📜 两条铁律 + 一条配套纪律

```js
// 形式：function (err, result1, result2, ...) —— err 为 null 表示成功
import { readFile } from 'node:fs'
readFile('./config.json', 'utf8', (err, data) => {
  if (err) {                       // ① 必须第一时间判错并 return
    return console.error('读配置失败', err.code)
  }
  const cfg = JSON.parse(data)     // ② 成功路径才不会拿到 null
})
```

| 规则 | 原因 | 反例 |
| :--- | :--- | :--- |
| 回调放最后 | 回调之前的参数都可能是可选参数；调用时也一眼看出"这是异步调用" | `onDone(cb, path, opts)` 无法优雅省略 `opts` |
| 错误放第一 | 统一 `if (err)` 判断，工具与约定（如 `util.promisify`）才能自动适配 | `(data, err)` 顺序错 = 全世界的库都不兼容 |
| 只回调一次 | 重复调用会让上层逻辑执行两遍 | 忘了 `return`，出错后继续走成功分支 |

```js
// ❌ 忘了 return：既报错又继续跑成功分支，还可能二次回调
function load(p, cb) {
  readFile(p, 'utf8', (err, data) => {
    if (err) cb(err)                 // 缺 return
    cb(null, JSON.parse(data))       // err 时 data 是 undefined → 抛异常
  })
}

// ✅ 正确：立刻 return，成功路径也不再抛同步异常
function loadFixed(p, cb) {
  readFile(p, 'utf8', (err, data) => {
    if (err) return cb(err)
    let parsed
    try {
      parsed = JSON.parse(data)      // 解析错误要转成回调错误，而不是抛出
    } catch (e) {
      return cb(e)
    }
    cb(null, parsed)
  })
}
```

## 🔗 错误如何一路往上传

```js
// 三个嵌套回调，错误靠"不继续调用下一层"自然短路
function buildReport(userId, cb) {
  loadUser(userId, (err, user) => {
    if (err) return cb(err)                        // 第 1 层错误
    loadOrders(user.id, (err, orders) => {
      if (err) return cb(err)                      // 第 2 层错误
      render(user, orders, (err, html) => {
        if (err) return cb(err)                    // 第 3 层错误
        cb(null, html)
      })
    })
  })
}
```

这就是后面所有控制流库的"母版"：**每个回调先判错，错误原样透传，只有成功才进入下一环**。用 `util.promisify(buildReport)` 就能零改动得到一个 Promise 版本——前提是遵守了 error-first 约定（注意 `cb(err)` 与 `cb(null, html)` 两种调用形态都要规范）。

## ⚠️ 别让异常逃逸：`try/catch` 抓不到异步回调里的错

```js
// ❌ try/catch 对异步回调无效
try {
  readFile('./nope.txt', 'utf8', (err, data) => {
    throw new Error('这里抛的错不在 try 的作用域里')   // 直接冒到 uncaughtException
  })
} catch (e) {
  console.error('抓不到', e)      // 永远不会执行
}

// ✅ 回调内部自己兜住
process.nextTick(() => {
  try {
    dangerousSyncWork()
  } catch (e) {
    handle(e)
  }
})

// ✅ 异步边界上的同步抛错 → 转成回调错误
function safeRead(p, cb) {
  try {
    const data = readFileSync(p, 'utf8')   // 举例：同步调用在异步函数里
    process.nextTick(cb, null, data)
  } catch (e) {
    process.nextTick(cb, e)
  }
}
```

> [!warning] 一张状态图记住"回调链的异常边界"
> 只要代码"跑在回调里"，它就不在任何外层 `try` 里。所以：`JSON.parse`、空指针、数组越界这些**同步异常**必须就地 `try/catch` 转成 `cb(err)`；否则它们会变成进程级 `uncaughtException`，让整个服务挂掉（见 [[书籍阅读/NodeJs Design Patterns/第3章 回调与事件/03-EventEmitter基础与错误传播|03 EventEmitter 基础与错误传播]]）。

## 🧩 书中案例：把回调约定用在"一句话也能出错"的地方

```js
// 约定不只用于读文件；任何可能失败的操作（查库、发请求、校验）都该 error-first
function reserveSeat(seatId, userId, cb) {
  if (!userId) return process.nextTick(cb, new Error('userId 必填'))   // 参数错误也用回调返回
  db.run('UPDATE seats SET user_id = ? WHERE id = ? AND user_id IS NULL', [userId, seatId], function (err) {
    if (err) return cb(err)
    if (this.changes === 0) return cb(new Error('座位已被占用'))       // 业务失败也是 error
    cb(null, { seatId, userId })
  })
}
```

对比一下：如果这里用 `throw` 报参数错误，调用方写成 `reserveSeat(id, uid, done)` 时就可能没包 `try`，错误直接炸进程；而用回调传错，调用方只要遵循铁律就一定能处理。

> [!info]- 🔍 书 × 官网核对（Node.js v26.15.1 LTS）
> | 核对点 | 书中说法 | 官网当前口径 | 结论 |
> | :--- | :--- | :--- | :--- |
> | error-first 约定 | 回调第一个参数是错误对象或 null | 官网文档与 Learn 指南沿用该约定（如 `fs.readFile(path, encoding, callback)`） | 一致 |
> | `util.promisify` | 可将 error-first 回调函数转为 Promise 版本 | 官网 `util.promisify` 文档一致；`util.promisify.custom` 可自定义 | 一致 |
> | 异步回调抛错 | 会冒到 `uncaughtException` | 官网 `process` 文档：`uncaughtException` 仅作为最后兜底，建议退出进程 | 一致（官网更强调"不要靠它恢复"） |
>
> 官方出处：[util.promisify](https://nodejs.org/api/util.html#utilpromisifyoriginal) ｜ [Error events](https://nodejs.org/api/events.html#error-events)

> [!quote]- 🧠 自测 3 题
> **Q1：** 为什么回调要放最后一个参数？错误要放第一个？
> **A1：** 放最后便于前面的可选参数省略、调用点一眼识别异步；错误放第一让所有 API 有统一的 `if (err)` 检查模式，也便于 `promisify` 等工具适配。
>
> **Q2：** 回调里 `JSON.parse` 失败会怎样？怎么改？
> **A2：** 会同步抛出，外层 `try/catch` 抓不到，最终成为 `uncaughtException`；应在回调内 `try { ... } catch (e) { return cb(e) }`。
>
> **Q3：** `cb(err)` 之后又执行了 `cb(null, result)` 会出什么问题？
> **A3：** 上层逻辑被执行两次，可能重复写库、重复响应；常见原因是漏了 `return`，或异步分支没有互斥控制。

🔗 **前置**：[[书籍阅读/NodeJs Design Patterns/第3章 回调与事件/01-回调模式与CPS及Zalgo|01 回调模式、CPS 与 Zalgo]] ｜ **相关**：[[书籍阅读/NodeJs Design Patterns/第3章 回调与事件/03-EventEmitter基础与错误传播|03 EventEmitter 基础与错误传播]]、[[书籍阅读/NodeJs Design Patterns/第5章 Promise与async-await/01-Promise概念与API|01 Promise 概念与 API]]

⬅️ [[书籍阅读/NodeJs Design Patterns/第3章 回调与事件/01-回调模式与CPS及Zalgo|01 回调模式、CPS 与 Zalgo]] ｜ 🏠 [[书籍阅读/NodeJs Design Patterns/第3章 回调与事件/00-第3章导读|本章导读]] ｜ 下一篇 [[书籍阅读/NodeJs Design Patterns/第3章 回调与事件/03-EventEmitter基础与错误传播|03 EventEmitter 基础与错误传播]] ➡️
