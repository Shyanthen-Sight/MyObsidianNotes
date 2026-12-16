---
title: 第1章 Promise 基础
tags: [JavaScript, Promise, 异步编程, 读书总结]
book: Understanding JavaScript Promises (Nicholas C. Zakas, 2022)
chapter: 1
---

# 1️⃣ Promise 基础

> [!quote] 一句话核心
> Promise 不是异步操作本身，而是**一个值的占位符**（未来的结果）。它有 **pending → fulfilled / rejected** 三态，通过 then / catch / finally 注册处理器，而处理器都是**微任务**——当前任务跑完就执行，永远抢在 setTimeout 前头。

📖 [[00-导航目录|返回导航目录]] ｜ ➡️ 下一章 [[02-Promise链|Promise 链]]

---

## 1.1 Promise 是什么

Promise 是**一个值的占位符（placeholder）**——这个值可能已知，更常见的是异步操作未来的结果。`fetch()` 不会立即完成网络请求，而是返回一个 Promise 对象代表这次操作。

## 1.2 三态生命周期

```mermaid
stateDiagram-v2
    [*] --> pending: new Promise()
    pending --> fulfilled: resolve(value)
    pending --> rejected: reject(reason) / 抛错
    fulfilled --> [*]
    rejected --> [*]
```

- **pending（未定）**：初始状态，此时是 *unsettled*。
- **fulfilled（已兑现）**：成功完成。
- **rejected（已拒绝）**：因错误或其他原因失败。
- fulfilled / rejected 都是 *settled（已定）* 状态。
- 内部有个 `PromiseState` 属性（规范中以双方括号记法表示）记录状态，但**不暴露给代码**——不能用程序判断状态，只能靠处理器响应状态变化。

## 1.3 三个处理器方法

| 方法 | 作用 | 参数 | 记忆点 |
| :--- | :--- | :--- | :--- |
| `then(onFulfilled, onRejected)` | 注册成功/失败处理器 | 两个都可选 | 最基础，可只传其一 |
| `catch(onRejected)` | 只注册失败处理器 | 1 个 | 等价 `then(null, fn)`，语义更清晰 |
| `finally(onSettled)` | 无论成败都执行 | 1 个，**无参数** | 适合做清理（如关 loading） |

> [!tip] fetch 的一个坑
> `fetch()` 只要**收到 HTTP 状态**就 fulfilled——哪怕 404、500。只有网络层面失败才 rejected。想让非 2xx 也能被 catch 捕获，要在 then 里检查 `response.ok`，不满足就 `throw new Error(...)`。

> [!tip] 已定 Promise 也能加处理器
> 即使在 Promise 已 settled 之后才 `then()`，处理器依然会执行——它被加入微任务队列，等当前脚本跑完就调用。

## 1.4 微任务（Microtask）——关键机制

**所有 Promise 处理器都作为微任务执行**：排在当前任务（task）完成后、引擎空闲前立即运行。它和 `setTimeout` / `setInterval` 创建的**任务（task）**不同——同一轮里微任务永远先于定时器。

```js
setTimeout(() => {
  console.log("timer");
  queueMicrotask(() => console.log("microtask in timer"));
}, 0);
queueMicrotask(() => console.log("microtask"));
// 输出顺序：microtask → timer → microtask in timer
```

微任务让"Promise 兑现"到"响应兑现"之间的间隔最小，适合对运行时性能要求高的场景。

## 1.5 创建 Promise

**未定 Promise** 用构造器，唯一参数是 **executor（执行器）**，它立即执行，收到 `resolve` / `reject` 两个函数：

```js
function requestURL(url) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.addEventListener("load", () => resolve({ status: xhr.status, text: xhr.responseText }));
    xhr.addEventListener("error", error => reject(error));
    xhr.open("get", url);
    xhr.send();
  });
}
```

三个要点：
- **executor 立即执行**（同步），但 `resolve()` / `reject()` 之后处理器仍是微任务，等当前脚本结束才跑：

  ```js
  const p = new Promise((resolve) => { console.log("Executor"); resolve(42); });
  p.then(v => console.log(v));
  console.log("Hi!");
  // 输出：Executor → Hi! → 42
  ```

- **Promise 只能兑现一次**，executor 里多次 `resolve()` 只有第一次有效。
- **executor 内抛错自动转 rejection**（隐式 try-catch），等价 `try { ... } catch (ex) { reject(ex) }`。

**已定 Promise** 用两个静态方法：

| 方法 | 行为 | 特殊规则 |
| :--- | :--- | :--- |
| `Promise.resolve(value)` | 返回 fulfilled Promise | 传入 Promise 则**原样返回**（`p === Promise.resolve(p)` 为 true） |
| `Promise.reject(reason)` | 返回 rejected Promise | 传入值包装成拒绝态 |

## 1.6 thenable

**thenable**：任何带 `then(resolve, reject)` 方法的对象。`Promise.resolve(thenable)` 会调用它的 `then()` 来确定状态，转成真正的 Promise——这是为了兼容 2015 年 Promise 之前的大量 thenable 库。不确定某值是不是 Promise 时，过一遍 `Promise.resolve()` 最稳妥（真正的 Promise 会原样穿过）。

> [!quote]- 本章速记口诀（点击展开）
> - **Promise 三态**：pending 起步，resolve 兑现，reject 拒绝；兑现/拒绝皆已定。
> - **三大处理器**：then 管成功失败，catch 只管失败，finally 无论成败（无参数）。
> - **fetch 坑**：收到 HTTP 状态就 fulfilled（含 404/500），查 `response.ok` 才能识别业务失败。
> - **处理器皆微任务**，抢在 setTimeout 前头；当前任务跑完立即执行。
> - **executor 立即跑**，resolve 只认第一次，抛错自动转拒绝。
> - **Promise.resolve(p)** 传 Promise 原样返回；传 thenable 会调用其 then 转成真 Promise。

---

📖 [[00-导航目录|返回导航目录]] ｜ ➡️ 下一章 [[02-Promise链|Promise 链]]
