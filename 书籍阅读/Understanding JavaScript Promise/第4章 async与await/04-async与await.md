---
title: 第4章 async 函数与 await 表达式
tags: [JavaScript, Promise, 异步编程, 读书总结]
book: Understanding JavaScript Promises (Nicholas C. Zakas, 2022)
chapter: 4
---

# 4️⃣ async 函数与 await 表达式

> [!quote] 一句话核心
> Promise 是底层工具，async 函数是建立在它之上的**语法糖**，让代码回归自上而下的同步写法。核心四个不同：**恒返回 Promise、抛错变 rejection、能 await、能 for-await-of**。

⬅️ 上一章 [[03-多Promise协作|多 Promise 协作]] ｜ 📖 [[00-导航目录|返回导航目录]] ｜ ➡️ 下一章 [[05-未处理拒绝追踪|未处理拒绝追踪]]

---

## 4.1 定义 async 函数

在任意函数/方法前加 `async` 即可，可用于函数声明、箭头函数、对象方法、类方法：

```js
async function doSomething() { /* */ }
const doToo = async () => { /* */ };
const obj = { async doSomething() { /* */ } };
class C { async doSomething() { /* */ } }
```

## 4.2 async 的四大不同

1. **返回值永远是 Promise**：`return 42` → fulfilled Promise（后台相当于 `Promise.resolve(42)`）；`return promise` → **复制**其状态值到新 Promise（不是同一对象）；不写 return → resolve 为 `undefined`。
2. **抛错变成 Promise rejection**：async 函数内 `throw` 不抛到函数外，**外部 try-catch 抓不到**，必须 `.catch()`：

   ```js
   async function throwError() { throw new Error("Oh no!"); }
   throwError().catch(r => console.log(r.message)); // ✅
   // try { throwError(); } catch {}  ← 抓不到
   ```

3. **可以用 await 表达式**。
4. **可以用 for-await-of 循环**。

## 4.3 await 表达式

`await promise` 让 Promise 表现得像同步代码：**成功时返回兑现值，失败时把拒绝值作为错误抛出**，于是可用 try-catch 捕获：

```js
async function retrieveJsonData(url) {
  try {
    const response = await fetch(url);
    if (response.ok) {
      return await response.json();   // ← 加 await，失败也能被本函数 catch 抓到
    }
    throw new Error(`Unexpected status: ${response.status}`);
  } catch (error) {
    console.error(error.message);
  }
}
```

> [!tip] `return await` vs `return`
> 写 `return response.json()`（不加 await），其拒绝**不会**被本函数的 try-catch 捕获，只能由调用方 `.catch()` 处理。加不加取决于你想在函数内部还是外部处理错误。

**await 非 Promise 值**：任何值都先过 `Promise.resolve()`——Promise 原样穿过、thenable 转成 Promise、其他值包装。所以"猜错类型"不会受惩罚。

**await 多 Promise**：用 `await Promise.all([...])`（或其他组合方法）在 await 里并发等待多个。

## 4.4 for-await-of 循环

`for await (const x of iterable)` 对每个值调用 `Promise.resolve()` 并**顺序等待**每个 Promise 兑现再进下一轮。适用于数组、Node.js 的 `ReadStream` 等异步可迭代对象——逐块读大文件/网络流很方便。任一 Promise 拒绝会抛错，用 try-catch 捕获。

```js
async function readAll(readable) {
  readable.setEncoding("utf8");
  let data = "";
  for await (const chunk of readable) { data += chunk; }
  return data;
}
```

## 4.5 顶层 await

在 JavaScript **模块（module）**顶层可直接用 `await`，如 `const m = await import(filename)` 实现动态导入。模块默认被当成一个 async 函数包裹；**普通 script 中不能用顶层 await**，必须 `import` 或 `<script type="module">`。

> [!quote]- 本章速记口诀（点击展开）
> - **async 四不同**：恒返回 Promise、抛错变拒绝、能 await、能 for-await-of。
> - **async 抛错抓不到**：外部 try-catch 无效，必须 `.catch()`。
> - **await 成功得值、失败抛错**，try-catch 接得住。
> - **`return await` 才能内部捕获**；直接 `return promise` 的错误只能外部 catch。
> - **await 非 Promise** 也安全：过一遍 Promise.resolve。
> - **for-await-of 顺序等待**每个 Promise；**顶层 await 只在 module 可用**。

---

⬅️ 上一章 [[03-多Promise协作|多 Promise 协作]] ｜ 📖 [[00-导航目录|返回导航目录]] ｜ ➡️ 下一章 [[05-未处理拒绝追踪|未处理拒绝追踪]]
