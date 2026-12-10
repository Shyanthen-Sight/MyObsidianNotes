---
title: 第2章 Promise 链
tags: [JavaScript, Promise, 异步编程, 读书总结]
book: Understanding JavaScript Promises (Nicholas C. Zakas, 2022)
chapter: 2
---

# 2️⃣ Promise 链

> [!quote] 一句话核心
> **每次调用 then / catch / finally 都会创建并返回一个新 Promise**，它在前一个 Promise settled 后才 settled。这让错误能沿链传播（一个 catch 覆盖整条链），也让数据能从一环传到下一环。

⬅️ 上一章 [[01-Promise基础|Promise 基础]] ｜ 📖 [[00-导航目录|返回导航目录]] ｜ ➡️ 下一章 [[03-多Promise协作|多 Promise 协作]]

---

## 2.1 链的本质

每次 `then()` / `catch()` / `finally()` 都返回**新的 Promise**，它在前一个 settled 后才 settled：

```js
Promise.resolve(42)
  .then(v => console.log(v))   // 返回 promise2
  .then(() => console.log("Finished"));  // 挂在 promise2 上
// 输出：42 → Finished
```

## 2.2 错误捕获

链上的 `catch()` 能捕获**前面任何环节**抛的错误——executor、兑现处理器、拒绝处理器抛的都算。相当于整条链的 `try-catch`：

```js
fetch("books.json")
  .then(response => {
    if (response.ok) console.log(response.status);
    else throw new Error(`Unexpected status: ${response.status}`);
  })
  .catch(reason => console.error(reason.message));  // 统一捕获两种错误
```

> [!warning] 纪律
> **每条 Promise 链末尾都要有一个拒绝处理器**。一个环节被拒绝，后面所有派生 Promise 都会连锁拒绝直到链尾；不捕获就会输出到控制台 / 抛错（取决于运行时）。

## 2.3 finally 的特殊性

`finally()` 会**复制前一个 Promise 的状态和值**到新 Promise，但有两个例外：

- 处理器**返回值被忽略**——下游仍拿原值（`finally(() => 43)` 后 then 拿到 42）。
- 处理器**抛错或返回 rejected Promise**——不再复制原状态，新 Promise 以该错误拒绝。

```js
Promise.reject(43).finally(() => { throw 44; }).catch(r => console.log(r)); // 44（不是 43）
Promise.resolve(42).finally(() => Promise.resolve(44)).then(v => console.log(v)); // 42（44 被忽略）
```

因此 `finally()` **不宜放链尾**（万一它自己抛错没人接）。典型顺序：`then → finally → catch`——finally 夹在中间既做 UI 清理，又能把上游抛出的拒绝状态传给末尾的 catch。

## 2.4 return 值 / return Promise

- **return 原始值**：沿链传给下一个处理器。`catch` 里 return 值会**恢复**整条链（下游走 fulfilled）——"失败后可补救"。
- **return Promise**：下一个处理器**不是挂在你 return 的那个 Promise 上，而挂在链中新创建的下一个 Promise 上**——它采用你 return 的 Promise 的状态和值。这正是 `fetch().then(r => r.json()).then(...)` 能用一个 `catch` 覆盖两步错误的原因。

```js
fetch("books.json")
  .then(response => response.json())  // return 另一个 Promise
  .then(payload => console.log(payload))
  .catch(reason => console.error(reason.message));  // 一处捕获 fetch + json 两步错误
```

> [!tip] 延迟执行
> 在兑现处理器里 `return new Promise(...)`（内部用 setTimeout 等）能把新异步操作的开始推迟到前一个 Promise 兑现之后。注意 executor 的执行顺序仍是先定义的先执行，return Promise 只是定义了对结果的后续响应。

> [!quote]- 本章速记口诀（点击展开）
> - **链的真谛**：每次 then/catch/finally 都新生一个 Promise，前一个 settled 它才 settled。
> - **错误沿链传**：一个末尾 catch 覆盖整条链；被拒绝后连锁拒绝到链尾。
> - **catch 里 return 值 = 恢复链**，下游转 fulfilled。
> - **finally 复制状态与值**：自己的 return 被忽略，抛错/返回 rejected 才翻盘；别放链尾。
> - **return Promise** → 下游采用其状态值；`fetch().then(r => r.json())` 就靠这个用单个 catch。

---

⬅️ 上一章 [[01-Promise基础|Promise 基础]] ｜ 📖 [[00-导航目录|返回导航目录]] ｜ ➡️ 下一章 [[03-多Promise协作|多 Promise 协作]]
