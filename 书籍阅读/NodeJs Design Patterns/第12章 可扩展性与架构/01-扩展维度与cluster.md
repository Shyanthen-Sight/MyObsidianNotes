---
title: 01 扩展维度与 cluster 模块
tags: [Node.js, 读书总结, 可扩展性, cluster]
book: Node.js Design Patterns 4e
chapter: 12
section: 01
doc_snapshot: Node.js v26.15.1 LTS (2026-12-22)
---

# 01 · 扩展维度与 cluster 模块

> [!quote] 一句话核心
> 扩展应用有三条独立维度（**Scale Cube**）：**X 轴**复制多个相同实例做负载均衡、**Y 轴**按功能拆分服务、**Z 轴**按数据分片。`cluster` 是 Node 内置的"单机 X 轴"工具：一个主进程 fork 多个工作进程，共享同一个端口。

⬅️ [[书籍阅读/NodeJs Design Patterns/第12章 可扩展性与架构/00-第12章导读|🏠 本章导读]] ｜ 下一篇 [[书籍阅读/NodeJs Design Patterns/第12章 可扩展性与架构/02-负载均衡与粘性会话|02 负载均衡与粘性会话]] ➡️

---

## 🧊 Scale Cube 三维

![[书籍阅读/NodeJs Design Patterns/第12章 可扩展性与架构/img/图12-1-ScaleCube.webp|420]]

*图 12.1　Scale Cube：原点（单实例单功能单数据集）沿三个轴扩展（原书 Figure 12.1）*

| 轴 | 做法 | 代价 |
| :--- | :--- | :--- |
| X：水平复制 | 多开完全相同的实例，前面挂负载均衡 | 需要无状态或共享会话；不能减少单实例复杂度 |
| Y：功能拆分 | 按业务拆成不同服务（微服务） | 分布式复杂度、运维、数据一致性 |
| Z：数据分片 | 按用户/地区/ID 把数据分到不同实例 | 分片策略、跨片查询、再平衡 |

```text
X 轴：  [ LB ] → [ app ] [ app ] [ app ]            （无差别复制，最常用）
Y 轴：  [ LB ] → [ users ] [ orders ] [ search ]   （按功能拆）
Z 轴：  [ router ] → [ shard-0 ] [ shard-1 ]        （按数据路由）
```

## 🧵 cluster 模块：单机多进程

![[书籍阅读/NodeJs Design Patterns/第12章 可扩展性与架构/img/图12-2-cluster模块示意.webp|460]]

*图 12.2　cluster：primary 进程 fork 多个 worker，worker 共享同一端口；primary 负责分发连接（原书 Figure 12.2）*

```js
import cluster from 'node:cluster'
import { availableParallelism } from 'node:os'
import { createServer } from 'node:http'

if (cluster.isPrimary) {
  const n = availableParallelism()              // 比 os.cpus().length 更懂容器限额/亲和性
  for (let i = 0; i < n; i++) cluster.fork()    // 每个核心一个 worker
  cluster.on('exit', (worker, code) => {
    console.log(`worker ${worker.process.pid} 退出 ${code}，重启`)
    if (!worker.exitedAfterDisconnect) cluster.fork()   // 意外退出才拉起
  })
} else {
  createServer((req, res) => res.end(`pid ${process.pid}\n`)).listen(8000)
}
```

| 特性 | 说明 |
| :--- | :--- |
| 端口共享 | 多个 worker 共享 `listen(8000)`；由主进程分派或 `SO_REUSEPORT` 由内核分派 |
| 调度策略 | `cluster.schedulingPolicy`：轮询（除 Windows 外默认）或内核分发（`SCHED_NONE`/`SCHED_RR`） |
| 进程间通信 | `worker.send()` / `process.send()`，走 IPC 通道，可传 JSON |
| 无状态假设 | 会话放共享存储（Redis）或粘性会话，否则 worker 重启就掉登录 |
| 崩溃隔离 | 一个 worker 崩了不影响其他；主进程负责重启（配合退避） |

> [!warning] cluster 不够用的时候
> - **单机上限**：cluster 只在同一台机器上扩展，跨机器要 X 轴的"多实例 + 负载均衡"（见 [[书籍阅读/NodeJs Design Patterns/第12章 可扩展性与架构/02-负载均衡与粘性会话|02 负载均衡与粘性会话]]）。
> - **不要把 cluster 当万能**：多进程共享端口在容器/K8s 里常不如"每容器一个进程、副本数交给编排"清晰。
> - **调试与日志**：worker 多，日志必须带 pid/实例标识。
> - **`availableParallelism()`** 会考虑 CPU 亲和性与 cgroup 限额，容器里比 `os.cpus().length` 更准。

> [!info]- 🔍 书 × 官网核对（Node.js v26.15.1 LTS）
> | 核对点 | 书中说法 | 官网当前口径 | 结论 |
> | :--- | :--- | :--- | :--- |
> | cluster 模块职责 | primary + workers，共享端口 | 官网 `cluster` 文档一致 | 一致 |
> | 调度策略 | 默认轮询（Windows 除外），可用 `SCHED_NONE` 交给 OS | 官网 `cluster.schedulingPolicy` 一致 | 一致 |
> | `availableParallelism()` | — | 官网 `os.availableParallelism()`（v18.14+），建议替代 `os.cpus().length` | 官网补充 |
>
> 官方出处：[cluster](https://nodejs.org/api/cluster.html) ｜ [os.availableParallelism](https://nodejs.org/api/os.html#osavailableparallelism)

> [!quote]- 🧠 自测
> **Q1：** Scale Cube 三个轴分别是什么？
> **A1：** X 水平复制、Y 功能拆分、Z 数据分片。
>
> **Q2：** cluster 的 worker 为什么能共享同一个端口？
> **A2：** 主进程监听端口并把连接分派给 worker，或在支持的系统上用 `SO_REUSEPORT` 让内核在多个监听套接字间分发。

🔗 **前置**：[[书籍阅读/NodeJs Design Patterns/第11章 高级配方/04-CPU密集任务|04 CPU 密集任务]] ｜ **相关**：[[书籍阅读/NodeJs Design Patterns/第12章 可扩展性与架构/02-负载均衡与粘性会话|02 负载均衡与粘性会话]]、[[书籍阅读/NodeJs Design Patterns/第12章 可扩展性与架构/03-动态扩展与容器化|03 动态扩展与容器化]]

⬅️ 🏠 [[书籍阅读/NodeJs Design Patterns/第12章 可扩展性与架构/00-第12章导读|本章导读]] ｜ 下一篇 [[书籍阅读/NodeJs Design Patterns/第12章 可扩展性与架构/02-负载均衡与粘性会话|02 负载均衡与粘性会话]] ➡️
