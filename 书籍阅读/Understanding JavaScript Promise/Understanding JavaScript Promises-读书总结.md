---
title: Understanding JavaScript Promises 读书总结
tags: [JavaScript, Promise, 异步编程, 读书总结]
book: Understanding JavaScript Promises (Nicholas C. Zakas, 2022)
---

# 🟡 Understanding JavaScript Promises 读书总结

> [!quote] 一句话核心
> **Promise 是"未来值的占位符"**——它代表一个稍后才会知道的异步结果，并显式标记成功（fulfilled）或失败（rejected）。全书 5 章层层递进：① 单个 Promise 的基础 → ② 把 Promise 串成链 → ③ 并行监控多个 Promise → ④ 用 async/await 把 Promise 写得像同步代码 → ⑤ 追踪没人管的拒绝（unhandled rejection）。

## 🧠 全书知识树

```mermaid
mindmap
  root((Promise))
    1 基础
      三态: pending→fulfilled/rejected
      then: 兑现/拒绝处理器
      catch: 仅拒绝
      finally: 无论成败
      微任务: 当前任务后立即执行
      构造器: executor(resolve,reject)
      resolve/reject: 创建已定Promise
      thenable: 可then对象
    2 链
      每次调用返回新Promise
      错误沿链传播
      finally复制状态与值
      return值→下一个Promise
      return Promise→采用其状态
    3 多Promise
      all: 全成功 / 一拒即拒
      allSettled: 都落定,永不拒
      any: 首成即成 / 全拒聚错
      race: 首个落定即定
    4 async/await
      async四大不同
      await: 成功得值/失败抛错
      for-await-of
      顶层await
    5 拒绝追踪
      浏览器: globalThis双事件
      Node: process双事件
      Map+定时器延迟上报
```

---

## 第 1 章 · Promise 基础

### Promise 是什么

Promise 不是"异步操作"本身，而是**一个值的占位符（placeholder）**——这个值可能已经知道，更常见的是异步操作未来的结果。`fetch()` 不会立即完成网络请求，而是返回一个 Promise 对象代表这次操作。

### 三态生命周期

```mermaid
stateDiagram-v2
    [*] --> pending: new Promise()
    pending --> fulfilled: resolve(value)
    pending --> rejected: reject(reason) / 抛错
    fulfilled --> [*]
    rejected --> [*]
```

- **pending（未定）**：初始状态，此时 Promise 是 *unsettled*。
- **fulfilled（已兑现）**：成功完成。
- **rejected（已拒绝）**：因错误或其他原因失败。
- fulfilled 和 rejected 都是 *settled（已定）* 状态。
- 内部 `[[PromiseState]]` 属性记录状态，但**不暴露给代码**——不能用程序判断状态，只能通过处理器响应状态变化。

### 三个处理器方法

| 方法 | 作用 | 参数 | 记忆点 |
| :--- | :--- | :--- | :--- |
| `then(onFulfilled, onRejected)` | 注册成功/失败处理器 | 两个都可选 | 最基础，可只传其一 |
| `catch(onRejected)` | 只注册失败处理器 | 1 个 | 等价 `then(null, fn)`，语义更清晰 |
| `finally(onSettled)` | 无论成败都执行 | 1 个，**无参数** | 适合做清理（如关 loading） |

> [!tip] fetch 的一个坑
> `fetch()` 只要**收到 HTTP 状态**就 fulfilled——哪怕是 404、500。只有网络层面失败才 rejected。想让非 2xx 也能被 catch 捕获，要在 then 里检查 `response.ok`，不满足就 `throw new Error(...)`。

### 微任务（Microtask）——关键机制

**所有 Promise 处理器都作为微任务执行**：排在当前任务（task）完成后、引擎空闲前立即运行。它和 `setTimeout` / `setInterval` 创建的**任务（task）**不同——同一轮里微任务永远先于定时器执行。

```js
setTimeout(() => {
  console.log("timer");
  queueMicrotask(() => console.log("microtask in timer"));
}, 0);
queueMicrotask(() => console.log("microtask"));
// 输出顺序：microtask → timer → microtask in timer
```

> [!tip] 已定 Promise 也能加处理器
> 即使在 Promise 已 settled 之后才 `then()`，处理器依然会执行——它被加入微任务队列，等当前脚本跑完就调用。

### 创建 Promise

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
- **executor 立即执行**（同步），但 `resolve()` / `reject()` 之后，处理器仍是微任务，要等当前脚本结束才跑：

  ```js
  const p = new Promise((resolve) => { console.log("Executor"); resolve(42); });
  p.then(v => console.log(v));
  console.log("Hi!");
  // 输出：Executor → Hi! → 42
  ```

- **Promise 只能兑现一次**，executor 里多次调用 `resolve()` 只有第一次有效。
- **executor 内抛错会自动转 rejection**（隐式 try-catch），等价于 `try { ... } catch (ex) { reject(ex) }`。

**已定 Promise** 用两个静态方法：

| 方法 | 行为 | 特殊规则 |
| :--- | :--- | :--- |
| `Promise.resolve(value)` | 返回 fulfilled Promise | 传入 Promise 则**原样返回**（`p === Promise.resolve(p)` 为 true） |
| `Promise.reject(reason)` | 返回 rejected Promise | 传入值包装成拒绝态 |

**thenable**：任何带 `then(resolve, reject)` 方法的对象。`Promise.resolve(thenable)` 会调用它的 `then()` 来确定状态，转成真正的 Promise。这是为了兼容 2015 年 Promise 之前的大量 thenable 库。不确定某值是不是 Promise 时，过一遍 `Promise.resolve()` 最稳妥（真正的 Promise 会原样穿过）。

---

## 第 2 章 · Promise 链

### 链的本质

**每次调用 `then()` / `catch()` / `finally()` 都会创建并返回一个新的 Promise**，它在前一个 Promise settled 后才 settled：

```js
Promise.resolve(42)
  .then(v => console.log(v))   // 返回 promise2
  .then(() => console.log("Finished"));  // 挂在 promise2 上
```

### 错误捕获

链上的 `catch()` 能捕获**前面任何环节**抛出的错误——无论是 executor、兑现处理器还是拒绝处理器抛的。它相当于整个链的 `try-catch`：

```js
fetch("books.json")
  .then(response => {
    if (response.ok) console.log(response.status);
    else throw new Error(`Unexpected status: ${response.status}`);
  })
  .catch(reason => console.error(reason.message));  // 统一捕获两种错误
```

> [!warning] 纪律
> **每条 Promise 链末尾都要有一个拒绝处理器**，否则未被捕获的拒绝会输出到控制台 / 抛错（取决于运行时）。

### finally 的特殊性

`finally()` 会**复制前一个 Promise 的状态和值**到它返回的新 Promise，但有两个例外：

- 处理器**返回值被忽略**——下游仍拿到原值（`finally(() => 43)` 后 then 拿到的是原值 42）。
- 处理器**抛错或返回 rejected Promise**——此时不再复制原状态，新 Promise 以该错误拒绝。

```js
Promise.reject(43).finally(() => { throw 44; }).catch(r => console.log(r)); // 44（不是 43）
```

因此 `finally()` **不宜放在链尾**（万一它自己抛错没人接）；典型顺序是 `then → finally → catch`。

### return 值 / return Promise

- **return 原始值**：沿链传给下一个处理器。`catch` 里 return 值会**恢复**整条链（下游走 fulfilled）。
- **return Promise**：下一个处理器**不是挂在你 return 的那个 Promise 上，而是挂在新创建的第三个 Promise 上**——它会采用你 return 的 Promise 的状态和值。这正是 `fetch().then(r => r.json()).then(...)` 能用一个 `catch` 覆盖两步错误的原因。

> [!tip] 延迟执行
> 在兑现处理器里 `return new Promise(...)`（内部用 setTimeout 等）能把新异步操作的开始时间推迟到前一个 Promise 兑现之后——但注意 executor 的**执行顺序**仍是先定义的先执行，返回 Promise 只是定义了对结果的后续响应。

---

## 第 3 章 · 多 Promise 协作

四个方法都让多个 Promise **并行执行**，再作为一组统一响应。核心区别在"何时短路、返回什么"。

### 四大方法速查表（全书最重要的一张表）

| 方法 | 返回 Promise 何时 fulfilled | 何时 rejected | 结果值 | 典型场景 |
| :--- | :--- | :--- | :--- | :--- |
| **`all`** | 全部都 fulfilled | 任一 rejected（立即短路） | 结果**数组**（按传入顺序） | 多文件/多 API 全成功才继续，任一失败即停 |
| **`allSettled`** | 全部都 settled（**永不 rejected**） | 从不 | 结果对象数组 `{status, value\|reason}` | 允许部分成功、分别处理失败 |
| **`any`** | 第一个 fulfilled（短路） | 全部 rejected（`AggregateError`，含 `errors` 数组） | 首个成功的值 | 对冲请求、缓存/网络取最快、容错 |
| **`race`** | 第一个 settled 是 fulfilled | 第一个 settled 是 rejected | 首个落定者的值/原因 | 给操作加超时、任一先定即响应 |

> [!tip] allSettled 的结果对象
> fulfilled → `{ status: "fulfilled", value }`；rejected → `{ status: "rejected", reason }`。因此它适合"先忽略失败，之后再筛 `status === 'rejected'` 的记录去重试"。

> [!tip] any vs race（最易混）
> - `any` 等的是**第一个成功**，忽略先来的失败（除非全失败）。
> - `race` 等的是**第一个落定**（无论成败）——哪怕 rejection 先到，整个操作就失败。
> - 记忆：**any 挑赢家，race 抢头名**。

### 三个实战范式

- **并行读多文件**（all）：`Promise.all(filenames.map(f => readFile(f, "utf8")))`，任一读失败则整体停。
- **人为延迟**（all）：把 `delay(1500)` 塞进 all 数组，避免 loading 转瞬即逝；完成后 `slice` 去掉延迟位。
- **超时控制**（race）：`Promise.race([fetch(url), timeout(5000)])`，超时就 reject。注意——**超时并不会取消底层请求**，它只是在后台继续跑、结果被忽略。

---

## 第 4 章 · async 函数与 await 表达式

Promise 是"底层工具"，async 函数是建立在它之上的**高层语法糖**，让代码回归自上而下的熟悉写法。加 `async` 关键字即可，可用于函数声明、箭头函数、对象方法、类方法。

### async 的四大不同

1. **返回值永远是 Promise**：`return 42` → fulfilled Promise（相当于后台调用 `Promise.resolve(42)`）；`return promise` → **复制**其状态值到新 Promise（不是同一个对象）；不写 return → resolve 为 `undefined`。
2. **抛错变成 Promise rejection**：async 函数内 `throw` 不会把错误抛到函数外，**外部 try-catch 抓不到**，必须用 `.catch()`：

   ```js
   async function throwError() { throw new Error("Oh no!"); }
   throwError().catch(reason => console.log(reason.message)); // ✅
   // try { throwError(); } catch {}  ← 抓不到
   ```

3. **可以用 await 表达式**。
4. **可以用 for-await-of 循环**。

### await 表达式

`await promise` 让 Promise 表现得像同步代码：**成功时返回兑现值，失败时把拒绝值作为错误抛出**，于是可以用 try-catch 捕获：

```js
async function retrieveJsonData(url) {
  try {
    const response = await fetch(url);
    if (response.ok) {
      return await response.json();   // ← 加 await，失败也能被本函数的 catch 抓到
    }
    throw new Error(`Unexpected status: ${response.status}`);
  } catch (error) {
    console.error(error.message);
  }
}
```

> [!tip] `return await` vs `return`
> 若写 `return response.json()`（不加 await），`response.json()` 的拒绝**不会**被本函数的 try-catch 捕获，只能由调用方的 `.catch()` 处理。加不加取决于你想在函数内部还是外部处理错误。

**await 非 Promise 值**：任何值都先过 `Promise.resolve()`——Promise 原样穿过、thenable 转成 Promise、其他值包装。所以"猜错类型"不会受惩罚。

**await 多 Promise**：用 `await Promise.all([...])`（也可用 allSettled / any / race）在await 里并发等待多个。

### for-await-of 与顶层 await

- **`for await (const x of iterable)`**：对可迭代对象（数组、ReadStream 等）的每个值调用 `Promise.resolve()` 并**顺序等待**每个 Promise 兑现再进入下一轮。用于 Node.js 的 `ReadStream` 逐块读大文件/网络流很方便；任一 Promise 拒绝会抛错，用 try-catch 捕获。
- **顶层 await**：在 JavaScript **模块（module）**的顶层可直接用 `await`，如 `const m = await import(filename)` 实现动态导入。模块默认被当作一个 async 函数包裹；**普通 script 中不能用顶层 await**，必须 `import` 或 `<script type="module">`。

---

## 第 5 章 · 未处理拒绝追踪

### 背景与判定

早期 Promise 的未捕获拒绝会**静默失败**——这是当年最大争议点。后来加入规范追踪。关键判定规则：

- 只要调用了 Promise 的 `then()`（含内部的 `catch` / `finally`）就算"已处理"，**与你传不传处理器无关**。
- 运行时实际追踪的是**链尾的最后一个 Promise**有没有处理器。如果 `p1.then(fn)` 里 p1 已处理但派生出的 p2 没处理器，报告的是 p2。
- 规范只定义"如何追踪"，**具体反应交给运行时**决定。

### 浏览器 / Deno（HTML 规范）

在 `globalThis` 上发两个事件：

| 事件 | 触发时机 | 事件对象属性 |
| :--- | :--- | :--- |
| `unhandledrejection` | Promise 被拒绝，且一轮事件循环内没有拒绝处理器 | `type` / `promise` / `reason` |
| `rejectionhandled` | 之前未处理的拒绝，后来加了处理器 | 同上 |

**延迟上报范式**（避免把稍后会被处理的拒绝误报）：用 `Map` 记录"未处理"的 Promise，`rejectionhandled` 时删除，再用 `setInterval` 定期（如 60 秒）把还留在 Map 里的上报。用 `Map` 而非 `WeakMap` 是因为需要定期遍历。

三个细节：
- `event.preventDefault()` 可阻止浏览器的控制台警告（不影响后续 `rejectionhandled`）。
- 在 `onunhandledrejection` 里直接 `promise.catch(() => {})` 会**阻止** `rejectionhandled` 触发（浏览器认为你已处理）。
- Deno 按 HTML 规范实现（写作时仅 worker 支持，主线程待补）。

### Node.js（自有方案）

在 `process` 对象上发两个事件，**大小写不同、无事件对象**：

| 事件 | 参数 |
| :--- | :--- |
| `unhandledRejection` | `(reason, promise)` |
| `rejectionHandled` | `(promise)`（**不传 reason**） |

**`--unhandled-rejection` 命令行选项**（生产推荐 `strict`）：

| 模式 | 行为 |
| :--- | :--- |
| `throw`（默认） | 发事件；无处理器则 reason 被抛，可被 `uncaughtException` 捕获，否则进程以 code 1 退出 |
| **`strict`（生产推荐）** | 不发事件，直接抛 reason；`unhandledRejection` 处理器不执行。拒绝可能让应用处于不稳定状态，应像未捕获错误一样严肃对待 |
| `warn` | 发事件且总是输出警告，不改变退出码 |
| `warn-with-error-code` | 同 warn，但无其他退出码时以 code 1 退出 |
| `none` | 完全忽略，无输出、继续执行 |

上报范式与浏览器相同（Map + setInterval），只是换成 `process.on(...)`。

---

## 📊 全书易混对比汇总

| 对比 | 关键点 |
| :--- | :--- |
| `catch` vs `then(null, fn)` | 功能相同，catch 语义更清晰 |
| `finally` vs `then(fn, fn)` | finally 无参数、复制状态值；且不会被自己的 return 覆盖 |
| `Promise.resolve(p)` | 若 p 已是 Promise → 原样返回（`===`） |
| `all` vs `allSettled` | 前者一拒即短路，后者永不拒绝、等全部落定 |
| `any` vs `race` | any 挑第一个**成功**；race 抢第一个**落定**（含失败） |
| async 抛错 | 变 rejected Promise，外部 try-catch 抓不到，用 `.catch()` |
| 浏览器 vs Node 追踪 | `globalThis` 双事件（小写 r）/ `process` 双事件（大写 R、无事件对象） |

> [!quote]- 速记口诀（点击展开）
> - **Promise 三态**：pending 起步，resolve 兑现，reject 拒绝；兑现/拒绝皆已定。
> - **处理器皆微任务**，当前任务跑完就执行，永远抢在 setTimeout 前头。
> - **executor 立即跑**，处理器靠边等；resolve 只认第一次，抛错自动转拒绝。
> - **链的真谛**：每次 then/catch/finally 都新生一个 Promise；错误沿链传，末尾必挂 catch。
> - **finally 特殊**：复制状态与值，自己的 return 被忽略，抛错才会翻盘。
> - **四方法**：all 全成、allSettled 全定、any 首成、race 首定；all 一拒即倒，any 全拒聚错。
> - **any 挑赢家，race 抢头名**；超时用 race，容错用 any。
> - **async 四不同**：恒返回 Promise、抛错变拒绝、能 await、能 for-await-of。
> - **await 成功得值、失败抛错**，try-catch 接得住；`return await` 才能内部捕获。
> - **追踪双事件**：浏览器 globalThis 小写 rejection，Node process 大写 Rejection；Map 记录 + 定时器延迟上报。
> - **生产 Node 用 `--unhandled-rejection=strict`**，拒绝当错误严肃处理。

---

## 结语

Promise 在 2015 年加入 JS 时饱受争议，但 2017 年 async 函数出现后尘埃落定——**所有新的异步 API 都基于 Promise 构建**，掌握它已是前端/Node 的必备基本功。本书的一句话精髓：**Promise 让"成功/失败"变得显式且可组合，而 async/await 让这种组合写起来像同步代码一样自然。**

> [!quote] 配套资源
> 作者提供的配套材料（速查表、全部示例、FAQ）：https://bit.ly/promises-extras
