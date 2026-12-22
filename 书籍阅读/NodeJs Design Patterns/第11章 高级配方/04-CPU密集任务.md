---
title: 04 CPU 密集任务
tags: [Node.js, 读书总结, 高级配方, worker_threads]
book: Node.js Design Patterns 4e
chapter: 11
section: 04
doc_snapshot: Node.js v26.15.1 LTS (2026-12-22)
---

# 04 · CPU 密集任务

> [!quote] 一句话核心
> Node 的并发是"事件循环 + 单线程执行 JS"，**一段同步长计算就会阻塞所有 I/O**。解法从轻到重：**用 `setImmediate` 把计算切片交错** → **丢给外部进程** → **用 `worker_threads` 在进程内开工作线程**（真正并行、共享内存）。

⬅️ [[书籍阅读/NodeJs Design Patterns/第11章 高级配方/03-取消异步操作|03 取消异步操作]] ｜ 🏠 [[书籍阅读/NodeJs Design Patterns/第11章 高级配方/00-第11章导读|本章导读]] ｜ 下一章 [[书籍阅读/NodeJs Design Patterns/第12章 可扩展性与架构/00-第12章导读|第12章 可扩展性与架构]] ➡️

---

## 🧮 问题：子集和（Subset Sum）

```js
// 求所有和为给定 target 的子集：纯 CPU 回溯，几秒钟能把事件循环占死
function subsetSum(arr, target, i = 0, chosen = [], out = []) {
  if (target === 0) { out.push([...chosen]); return out }
  if (i === arr.length || target < 0) return out
  chosen.push(arr[i]); subsetSum(arr, target - arr[i], i + 1, chosen, out); chosen.pop()
  subsetSum(arr, target, i + 1, chosen, out)
  return out
}
// 直接在主线程跑：期间所有 HTTP 请求、定时器、心跳全部停摆
```

## ① 交错执行：用 `setImmediate` 让出事件循环

```js
// 把"一棵递归树"拆成"一个待办队列"，每处理 N 个节点就让出一次
function subsetSumInterleaved(arr, target, onDone) {
  const out = []
  const stack = [{ i: 0, target, chosen: [] }]
  let steps = 0
  function step() {
    const budget = 1000                      // 每次切片处理 1000 个节点
    while (budget-- > 0 && stack.length) {
      const { i, target: t, chosen } = stack.pop()
      if (t === 0) { out.push(chosen); continue }
      if (i === arr.length || t < 0) continue
      stack.push({ i: i + 1, target: t, chosen })                     // 不选 arr[i]
      stack.push({ i: i + 1, target: t - arr[i], chosen: [...chosen, arr[i]] })  // 选
    }
    if (stack.length) setImmediate(step)      // 让出一次，事件循环得以处理 I/O
    else onDone(null, out)
  }
  setImmediate(step)
}
```

代价：**总耗时变长**（多出调度开销），而且仍然只有一个核在算。适合"计算量不大但不想卡住请求"的场景。

## ② 外部进程与 ③ 工作线程

```js
// 外部进程：把计算丢给独立程序（C/Rust/另一个 Node 脚本），主进程只负责通信
import { execFile } from 'node:child_process'
execFile('python3', ['solver.py', JSON.stringify(arr), String(target)], (err, stdout) => {
  if (err) return console.error(err)
  console.log(JSON.parse(stdout))
})

// 工作线程：进程内并行，能共享内存、开销远小于子进程
import { Worker } from 'node:worker_threads'

function solveInWorker(arr, target) {
  return new Promise((resolve, reject) => {
    const w = new Worker(new URL('./solver.worker.js', import.meta.url))
    w.once('message', resolve)
    w.once('error', reject)
    w.once('exit', (code) => { if (code !== 0) reject(new Error(`worker exited ${code}`)) })
    w.postMessage({ arr, target })
  })
}
```

```js
// solver.worker.js —— 在 worker 里可以放心用同步阻塞计算
import { parentPort } from 'node:worker_threads'
parentPort.on('message', ({ arr, target }) => {
  parentPort.postMessage(subsetSum(arr, target))    // 计算完把结果发回
})
```

| 方案 | 并行核数 | 内存隔离 | 启动开销 | 适用 |
| :--- | :--- | :--- | :--- | :--- |
| `setImmediate` 切片 | 1 | 同线程 | 无 | 计算量中等、想保持响应 |
| 子进程 `child_process` | 多 | 完全隔离 | 高（几十 ms） | 调用外部程序、隔离崩溃风险 |
| `worker_threads` | 多 | 堆隔离，可 `SharedArrayBuffer` 共享 | 中（可复用 worker 池） | Node 内 CPU 密集、图像/加密/解析 |
| 原生插件/CLI（Rust/C++） | 多 | 视实现 | 中 | 极致性能、已有原生实现 |

> [!warning] 生产环境里的四个注意点
> - **别为每个请求 new Worker**：启动成本（~10ms+ 与内存）比计算还贵；用 **worker 池**（`piscina` 等）复用。
> - **数据传递要可结构化克隆**：`postMessage` 不能传函数、类实例会丢原型；大 Buffer 可转移（TransferList）避免拷贝。
> - **worker 崩溃要能恢复**：监听 `exit`/`error`，重启或降级；队列要有超时。
> - **注意容器 CPU 限制**：`os.cpus().length` 在容器里可能返回宿主机核数，worker 数量要按 cgroup 限额配置（`UV_THREADPOOL_SIZE` 只管 libuv 线程池，不管 worker）。

> [!info]- 🔍 书 × 官网核对（Node.js v26.15.1 LTS）
> | 核对点 | 书中说法 | 官网当前口径 | 结论 |
> | :--- | :--- | :--- | :--- |
> | `worker_threads` 模块 | 稳定核心模块，可传 `workerData`/`postMessage` | 官网 `worker_threads` 文档一致；`isMainThread`、`parentPort`、`Worker` 稳定 | 一致 |
> | `setImmediate` 让出 | 切分计算以维持响应 | 官网事件循环文档一致 | 一致 |
> | 子进程 | `child_process` 适合跑外部程序 | 官网一致；另提醒 `exec` 有 shell 注入风险，优先 `execFile` | 一致（官网补充安全） |
>
> 官方出处：[worker_threads](https://nodejs.org/api/worker_threads.html) ｜ [child_process](https://nodejs.org/api/child_process.html) ｜ [事件循环](https://nodejs.org/en/learn/asynchronous-work/event-loop-timers-and-nexttick)

> [!quote]- 🧠 自测
> **Q1：** 为什么一段同步计算会拖慢整个服务？
> **A1：** Node 的 JS 执行在事件循环的单线程上，同步计算期间循环无法推进，所有 I/O 回调与定时器都得不到执行。
>
> **Q2：** `worker_threads` 与 `child_process` 怎么选？
> **A2：** 需要进程内并行、共享内存、频繁大量调用 → worker（配池）；要运行外部程序或需要强隔离（崩溃/依赖冲突）→ 子进程。
>
> **Q3：** 为什么生产环境不建议"每个请求启一个 Worker"？
> **A3：** Worker 启动开销与内存占用不低，请求量一大反而拖垮服务；应使用可复用的 worker 池并设队列上限。

🔗 **前置**：[[书籍阅读/NodeJs Design Patterns/第11章 高级配方/03-取消异步操作|03 取消异步操作]] ｜ **相关**：[[书籍阅读/NodeJs Design Patterns/第1章 Node.js平台/06-Node.js运行机制|06 Node.js 运行机制]]、[[书籍阅读/NodeJs Design Patterns/第12章 可扩展性与架构/01-扩展维度与cluster|01 扩展维度与 cluster]]

⬅️ [[书籍阅读/NodeJs Design Patterns/第11章 高级配方/03-取消异步操作|03 取消异步操作]] ｜ 🏠 [[书籍阅读/NodeJs Design Patterns/第11章 高级配方/00-第11章导读|本章导读]] ｜ 下一章 [[书籍阅读/NodeJs Design Patterns/第12章 可扩展性与架构/00-第12章导读|第12章 可扩展性与架构]] ➡️
