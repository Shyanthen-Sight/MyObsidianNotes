---
title: 02 Template 与 Middleware
tags: [Node.js, 读书总结, 设计模式, 行为型]
book: Node.js Design Patterns 4e
chapter: 9
section: 02
doc_snapshot: Node.js v26.15.1 LTS (2026-12-22)
---

# 02 · Template 模板方法与 Middleware 中间件

> [!quote] 一句话核心
> **Template**：父类固定"算法骨架"，把可变步骤留成钩子由子类填（"骨架 + 填空"）。**Middleware**：把处理流程拆成一条**函数链**，每个函数只做一件事，再决定"继续下一个"还是"短路"——Express 的核心就是这个模式。

⬅️ [[书籍阅读/NodeJs Design Patterns/第9章 行为型设计模式/01-Strategy与State|01 Strategy 与 State]] ｜ 🏠 [[书籍阅读/NodeJs Design Patterns/第9章 行为型设计模式/00-第9章导读|本章导读]] ｜ 下一篇 [[书籍阅读/NodeJs Design Patterns/第9章 行为型设计模式/03-迭代器协议与生成器|03 迭代器协议与生成器]] ➡️

---

## 🧬 Template 模板方法

![[书籍阅读/NodeJs Design Patterns/第9章 行为型设计模式/img/图9-4-Template模式UML.webp|420]]

*图 9.4　Template：抽象类定义 `templateMethod()` 的步骤顺序，具体类实现各步骤（原书 Figure 9.4）*

```js
// 抽象配置解析器：固定"读文件 → 反序列化 → 校验 → 返回"的骨架
class ConfigLoader {
  async load(file) {
    const raw = await this.read(file)          // 步骤 1：可由子类改写
    const parsed = this.parse(raw)             // 步骤 2：子类必须实现
    this.validate(parsed)                      // 步骤 3：可选钩子
    return parsed
  }
  async read(file) { return readFile(file, 'utf8') }
  parse() { throw new Error('子类必须实现 parse') }
  validate() {}
}

class JsonLoader extends ConfigLoader {
  parse(raw) { return JSON.parse(raw) }
  validate(cfg) { if (!cfg.port) throw new Error('缺少 port') }
}
```

```js
// Node 里更常用函数式"模板"：把可变步骤当回调/函数传进去
async function withRetry(fn, { attempts = 3, delay = 200 } = {}) {
  let lastErr
  for (let i = 0; i < attempts; i++) {
    try { return await fn() } catch (e) { lastErr = e; await sleep(delay * 2 ** i) }
  }
  throw lastErr
}
```

## 🧱 Middleware 中间件

![[书籍阅读/NodeJs Design Patterns/第9章 行为型设计模式/img/图9-5-Middleware模式结构.webp|420]]

*图 9.5　Middleware：请求依次流过一排 handler；每个 handler 调用下一个，或提前结束（原书 Figure 9.5）*

```js
// 手写一个 40 行的中间件框架：数组 + 递归 dispatch（Express 的本质）
function createApp() {
  const stack = []
  const app = (req, res) => {
    let i = 0
    const next = (err) => {
      const layer = stack[i++]
      if (!layer) { if (err) throw err; return undefined }      // 走完所有中间件
      if (err) {
        if (layer.length === 4) return layer(err, req, res, next)   // 错误处理中间件 (err, req, res, next)
        return next(err)                                           // 跳过普通中间件
      }
      if (layer.length === 4) return next()                        // 跳过错误中间件
      return layer(req, res, next)
    }
    next()
  }
  app.use = (fn) => { stack.push(fn); return app }
  return app
}
```

```js
// 用起来：日志 → 鉴权（可能短路）→ 路由 → 错误兜底
const app = createApp()
app.use((req, res, next) => { console.log(req.method, req.url); next() })
app.use((req, res, next) => {
  if (!req.headers.authorization) return res.statusCode = 401, res.end('未登录')  // 不调 next 即短路
  next()
})
app.use((err, req, res, next) => { res.statusCode = 500; res.end(`出错: ${err.message}`) })
```

| Middleware 的约定 | 含义 |
| :--- | :--- |
| 签名 `(req, res, next)` | 缺一个参数也被用于区分错误处理中间件（4 参） |
| 调用 `next()` | 把控制权交给下一个；不调用即"短路" |
| `next(err)` | 跳入错误处理链；之后错误中间件按顺序找 `length === 4` 的层 |
| 注册顺序 | 就是执行顺序；全局中间件要写在路由前 |
| `async` 中间件 | Express 4 不会捕获 async 里的 rejection，需手写 `try/catch` 包裹或使用 Express 5（内置支持） |

## 🧩 书中另一处：用 ZeroMQ 做中间件框架

```js
// 书中用 ZeroMQ 的 PUB/SUB 构建可插拔的中间件：请求作为消息流过各层
// 每个"中间件"是一个独立的 zmq socket 订阅者/发布者，收到消息、加工、再发布
// 好处：中间件可跨进程、可独立伸缩；代价：延迟与运维复杂度上升
```

> [!warning] 自建中间件的三个坑
> - **忘记调 `next()`**：请求挂起不返回；忘记 `return next()` 又导致后面代码继续执行。
> - **错误吞掉**：async 中间件里未 capture 的 rejection 变成 unhandledRejection。
> - **顺序敏感**：解析 body、鉴权、日志之间的依赖需要排好序并写文档。

> [!info]- 🔍 书 × 官网核对（Node.js v26.15.1 LTS）
> | 核对点 | 书中说法 | 官网当前口径 | 结论 |
> | :--- | :--- | :--- | :--- |
> | Middleware/Express 属第三方 | Express/ZeroMQ 均非核心 | 需另查 Express 官方文档 | 非 Node 核心 |
> | 是否可只用核心实现 | 用函数数组即可 | 核心 `http` 提供 `(req,res)`；无内置中间件机制 | 一致 |
>
> 官方出处：[Express: Using middleware](https://expressjs.com/en/guide/using-middleware.html) ｜ [node:http](https://nodejs.org/api/http.html)

> [!quote]- 🧠 自测
> **Q1：** 模板方法与策略模式的差别？
> **A1：** 模板方法用继承，父类定骨架、子类填步骤；策略用组合，整体算法由外部替换。
>
> **Q2：** 中间件里"短路"是什么意思？怎么实现？
> **A2：** 不在 handler 里调用 `next()`，直接结束响应；后续中间件就不会被执行。

🔗 **前置**：[[书籍阅读/NodeJs Design Patterns/第9章 行为型设计模式/01-Strategy与State|01 Strategy 与 State]] ｜ **相关**：[[书籍阅读/NodeJs Design Patterns/第8章 结构型设计模式/03-Decorator与ES装饰器|03 Decorator 与 ES 装饰器]]、[[书籍阅读/NodeJs Design Patterns/第9章 行为型设计模式/03-迭代器协议与生成器|04 迭代器协议与生成器]]

⬅️ [[书籍阅读/NodeJs Design Patterns/第9章 行为型设计模式/01-Strategy与State|01 Strategy 与 State]] ｜ 🏠 [[书籍阅读/NodeJs Design Patterns/第9章 行为型设计模式/00-第9章导读|本章导读]] ｜ 下一篇 [[书籍阅读/NodeJs Design Patterns/第9章 行为型设计模式/03-迭代器协议与生成器|03 迭代器协议与生成器]] ➡️
