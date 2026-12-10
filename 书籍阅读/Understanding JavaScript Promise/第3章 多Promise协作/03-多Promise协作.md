---
title: 第3章 多 Promise 协作
tags: [JavaScript, Promise, 异步编程, 读书总结]
book: Understanding JavaScript Promises (Nicholas C. Zakas, 2022)
chapter: 3
---

# 3️⃣ 多 Promise 协作

> [!quote] 一句话核心
> 四个方法都让多个 Promise **并行执行**再作为一组响应，区别只在"**何时短路、返回什么**"：all 全成、allSettled 全定、any 首成、race 首定。

⬅️ 上一章 [[02-Promise链|Promise 链]] ｜ 📖 [[00-导航目录|返回导航目录]] ｜ ➡️ 下一章 [[04-async与await|async 与 await]]

---

## 3.1 四大方法速查表（全书最重要）

| 方法 | 何时 fulfilled | 何时 rejected | 结果值 | 典型场景 |
| :--- | :--- | :--- | :--- | :--- |
| **`all`** | 全部 fulfilled | 任一 rejected（立即短路） | 结果**数组**（按传入顺序） | 多文件/多 API 全成功才继续，任一失败即停 |
| **`allSettled`** | 全部 settled（**永不 rejected**） | 从不 | 结果对象数组 `{status, value\|reason}` | 允许部分成功、分别处理失败 |
| **`any`** | 第一个 fulfilled（短路） | 全部 rejected（`AggregateError`，含 `errors` 数组） | 首个成功的值 | 对冲请求、缓存/网络取最快、容错 |
| **`race`** | 第一个 settled 是 fulfilled | 第一个 settled 是 rejected | 首个落定者的值/原因 | 给操作加超时、任一先定即响应 |

> [!tip] allSettled 的结果对象
> fulfilled → `{ status: "fulfilled", value }`；rejected → `{ status: "rejected", reason }`。适合"先忽略失败，之后再筛 `status === 'rejected'` 的记录去重试"。

> [!tip] any vs race（最易混）
> - `any` 等**第一个成功**，忽略先来的失败（除非全失败）。
> - `race` 等**第一个落定**（无论成败）——哪怕 rejection 先到，整个操作就失败。
> - 记忆：**any 挑赢家，race 抢头名**。

## 3.2 三个实战范式

**① 并行读多文件（all）**

```js
import { readFile } from "node:fs/promises";
Promise.all(filenames.map(f => readFile(f, "utf8")))
  .then(fileContents => fileContents.map(t => JSON.parse(t)))
  .catch(reason => console.error(reason.message));
// 任一读/解析失败则整体停
```

**② 人为延迟（all）**：把 `delay(1500)` 塞进 all 数组，避免 loading 转瞬即逝；完成后 `slice` 去掉延迟位。

**③ 超时控制（race）**

```js
function timeout(ms) {
  return new Promise((_, reject) => setTimeout(() => reject(new Error("Timeout")), ms));
}
function fetchWithTimeout(...args) {
  return Promise.race([fetch(...args), timeout(5000)]);
}
```

> [!warning] 超时不取消
> `fetchWithTimeout()` 超时会 reject，但**底层请求不会取消**——它在后台继续跑，只是结果被忽略。

## 3.3 any 的两个高级用法

- **对冲请求（hedged request）**：向多台服务器同时发同一请求，取第一个回复——降低尾延迟。
- **Service Worker 取最快**：`Promise.any([fetch().catch(() => cached), cached])` 在网络与缓存间取更快者。

> [!quote]- 本章速记口诀（点击展开）
> - **四方法**：all 全成、allSettled 全定、any 首成、race 首定。
> - **all 一拒即短路**（但其他 Promise 仍跑完，只是不等）；结果数组按传入顺序。
> - **allSettled 永不拒绝**，返回 `{status, value/reason}` 数组，允许部分成功。
> - **any 全拒抛 `AggregateError`**（`errors` 数组），适合对冲/容错。
> - **race 首个落定即定**（含失败），适合超时控制。
> - **any 挑赢家，race 抢头名**；超时用 race，容错用 any。

---

⬅️ 上一章 [[02-Promise链|Promise 链]] ｜ 📖 [[00-导航目录|返回导航目录]] ｜ ➡️ 下一章 [[04-async与await|async 与 await]]
