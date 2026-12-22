---
title: 05 Redis Streams 与请求应答
tags: [Node.js, 读书总结, 消息, RedisStreams, 请求应答]
book: Node.js Design Patterns 4e
chapter: 13
section: 05
doc_snapshot: Node.js v26.15.1 LTS (2026-12-22)
---

# 05 · Redis Streams 与请求应答

> [!quote] 一句话核心
> **Redis Streams** 是有序、可重放、可分组消费的追加日志：**消费者组**让同一组内多个消费者分工、且**每条消息只被组内一个消费者处理**；处理失败可 `XACK` 前重新认领。**请求/应答**在消息系统里靠**相关 ID（correlation identifier）** 与 **返回地址（reply-to）** 实现。

⬅️ [[书籍阅读/NodeJs Design Patterns/第13章 消息与集成模式/04-可靠投递与任务管道|04 可靠投递与任务管道]] ｜ 🏠 [[书籍阅读/NodeJs Design Patterns/第13章 消息与集成模式/00-第13章导读|本章导读]] ｜ 下一章 [[书籍阅读/NodeJs Design Patterns/第13章 消息与集成模式/00-第13章导读|本章导读]] ➡️

---

## 🌊 Redis Streams 消费者组

![[书籍阅读/NodeJs Design Patterns/第13章 消息与集成模式/img/图13-14-流可靠投递.webp|420]]

*图 13.14　基于流的可靠投递：消息持久化在日志里，消费者按 offset 读取、确认后提交位点，重启可从未确认处继续（原书 Figure 13.14）*

![[书籍阅读/NodeJs Design Patterns/第13章 消息与集成模式/img/图13-20-Redis消费者组.webp|460]]

*图 13.20　消费者组：两条消息被组内两个消费者分别领取；未确认的进入 PEL（待处理列表），可被重新认领（原书 Figure 13.20）*

```js
import { createClient } from 'redis'
const redis = createClient(); await redis.connect()

// 生产：XADD 写入，* 让 Redis 生成递增 ID（毫秒时间戳-序号）
await redis.xAdd('tasks', '*', { type: 'resize', url: 'a.jpg', w: '800' })

// 建组：从最新位置开始（$）；已存在则忽略错误
await redis.xGroupCreate('tasks', 'workers', '$', { MKSTREAM: true }).catch(() => {})

// 消费：每次读 10 条、阻塞 5s；处理成功后 XACK
while (true) {
  const res = await redis.xReadGroup('workers', 'worker-1', [{ key: 'tasks', id: '>' }], { COUNT: 10, BLOCK: 5000 })
  if (!res) continue
  for (const { messages } of res) {
    for (const { id, message } of messages) {
      try {
        await handle(message)
        await redis.xAck('tasks', 'workers', id)          // 确认后移出 PEL
      } catch (err) {
        // 不 ack：消息留在 PEL，可用 XAUTOCLAIM 让别的消费者接手
      }
    }
  }
}
```

```js
// 崩溃恢复：认领"超时未确认"的消息（空闲超过 60s 的消息转给当前消费者）
const claimed = await redis.xAutoClaim('tasks', 'workers', 'worker-2', 60_000, '0-0', { COUNT: 10 })
for (const m of claimed.messages) { await handle(m.message); await redis.xAck('tasks', 'workers', m.id) }
```

| Redis 结构 | 能力 | 与流的对应 |
| :--- | :--- | :--- |
| List（`LPUSH`/`BRPOP`） | 简单队列、阻塞取 | 近似队列，但不支持多消费组 |
| Pub/Sub | 即发即忘广播 | 无持久化 |
| **Stream** | 追加日志、ID 定位、消费组、PEL、可重放 | 兼具"队列（组内分工）+ 发布订阅（多组各读一份）" |
| Sorted Set（如 BullMQ 用） | 延迟任务、优先级 | 用 ZSET 实现延迟/重复调度 |

## ✉️ 请求/应答：相关 ID 与返回地址

![[书籍阅读/NodeJs Design Patterns/第13章 消息与集成模式/img/图13-18-索引树.webp|380]]

*图 13.18　书中案例的索引数据结构（n 叉树）——用一棵树把"待分发/待归并"的任务索引起来（原书 Figure 13.18）*

![[书籍阅读/NodeJs Design Patterns/第13章 消息与集成模式/img/图13-19-MQ任务分发.webp|420]]

*图 13.19　用消息代理做任务分发：请求方把任务发到任务队列，结果通过专用回复通道返回（原书 Figure 13.19）*

![[书籍阅读/NodeJs Design Patterns/第13章 消息与集成模式/img/图13-21-关联ID请求应答.webp|420]]

*图 13.21　关联 ID：请求带 `correlationId` 与 `replyTo`，响应带回同一 ID 供请求方匹配（原书 Figure 13.21）*

![[书籍阅读/NodeJs Design Patterns/第13章 消息与集成模式/img/图13-22-AMQP请求应答.webp|420]]

*图 13.22　基于 AMQP 的请求/应答：每个请求方有一个独占回复队列（或共享队列 + correlationId 过滤）（原书 Figure 13.22）*

```js
// 请求方：发请求 + 等回复（用一次性回复队列最省心，避免"自己的回复被别人拿到"）
import { randomUUID } from 'node:crypto'
async function rpc(ch, queue, payload) {
  const { queue: replyTo } = await ch.assertQueue('', { exclusive: true })   // 临时队列
  const corrId = randomUUID()
  return new Promise(async (resolve, reject) => {
    let consumerTag
    const timeout = setTimeout(() => { ch.cancel(consumerTag); reject(new Error('rpc 超时')) }, 5000)
    const { consumerTag: tag } = await ch.consume(replyTo, (msg) => {
      if (!msg || msg.properties.correlationId !== corrId) return   // 只取自己那条
      clearTimeout(timeout); ch.cancel(tag); ch.ack(msg)
      resolve(JSON.parse(msg.content.toString()))
    })
    consumerTag = tag
    ch.sendToQueue(queue, Buffer.from(JSON.stringify(payload)), {
      correlationId: corrId, replyTo, expiration: '5000',      // 重要：过期防止堆积
    })
  })
}
```

```js
// 应答方：处理完把结果发回 msg.properties.replyTo，并原样带回 correlationId
ch.consume(queue, async (msg) => {
  const result = await handle(JSON.parse(msg.content.toString()))
  ch.sendToQueue(msg.properties.replyTo, Buffer.from(JSON.stringify(result)), {
    correlationId: msg.properties.correlationId,
  })
  ch.ack(msg)
})
```

> [!warning] 请求/应答在异步消息上的坑
> - **没有超时**：RPC 可能永远等不到；必须设超时并清理临时队列/消费者。
> - **共享回复队列**：多个请求方共用一个队列时，必须用 `correlationId` 精确匹配，否则"别人的回复被你先拿到"。
> - **回复丢失**：调用方重启后临时队列消失，回复无处可去 → 需要幂等重试或改用"异步作业 + 查询结果"模式。
> - **别把 RPC 做成长链路**：链路越长同步等待越脆弱；能异步化的步骤改成事件/任务（"提交 → 返回 jobId → 轮询或回调"）。

> [!info]- 🔍 书 × 官网核对（Node.js v26.15.1 LTS）
> | 核对点 | 书中说法 | 官网当前口径 | 结论 |
> | :--- | :--- | :--- | :--- |
> | Redis Streams 命令 | 书中使用 `XADD`/`XGROUP`/`XREADGROUP`/`XACK`/`XAUTOCLAIM` | 属 Redis 官方命令集，需查 Redis 文档 | 非 Node 核心 |
> | `node:crypto.randomUUID()` | — | 官网 crypto 文档：全局 `crypto.randomUUID()` 可用于生成关联 ID | 一致 |
> | AMQP RPC（`replyTo`/`correlationId`） | 书中做法 | 属 AMQP 0-9-1 协议约定（RabbitMQ 教程 "RPC"），非 Node 核心 | 非 Node 核心 |
>
> 官方出处：[Redis Streams](https://redis.io/docs/latest/develop/data-types/streams/) ｜ [RabbitMQ: Remote procedure call (RPC)](https://www.rabbitmq.com/tutorials/tutorial-six-javascript) ｜ [crypto.randomUUID](https://nodejs.org/api/crypto.html#cryptorandomuuidoptions)

> [!quote]- 🧠 自测
> **Q1：** Redis Streams 的消费者组相比 Pub/Sub 多了什么？
> **A1：** 持久化 + 组内分工 + 确认与待处理列表（PEL），支持重放与失败重认领；Pub/Sub 即发即忘没有这些。
>
> **Q2：** 请求/应答中 `correlationId` 与 `replyTo` 各解决什么？
> **A2：** `correlationId` 把响应与请求一一对应（尤其在共享回复队列时）；`replyTo` 告诉服务端把结果发到哪里（通常是请求方的临时独占队列）。

🔗 **前置**：[[书籍阅读/NodeJs Design Patterns/第13章 消息与集成模式/04-可靠投递与任务管道|04 可靠投递与任务管道]] ｜ **相关**：[[书籍阅读/NodeJs Design Patterns/第12章 可扩展性与架构/04-单体微服务与集成模式|04 单体、微服务与集成模式]] ｜ **回看**：[[书籍阅读/NodeJs Design Patterns/第13章 消息与集成模式/01-消息基础与单向通信|01 消息基础与单向通信]]

⬅️ [[书籍阅读/NodeJs Design Patterns/第13章 消息与集成模式/04-可靠投递与任务管道|04 可靠投递与任务管道]] ｜ 🏠 [[书籍阅读/NodeJs Design Patterns/第13章 消息与集成模式/00-第13章导读|本章导读]] ｜ 下一章 [[书籍阅读/NodeJs Design Patterns/第13章 消息与集成模式/00-第13章导读|本章导读]] ➡️
