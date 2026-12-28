---
title: 02 三原语注册 API（v1.x）
tags: [MCP, TS SDK, Tools, Resources, Prompts]
source: https://ts.sdk.modelcontextprotocol.io/server.html
sdk_version: v1.x
---

# 2️⃣ 三原语注册 API

> [!quote] 一句话核心
> `registerTool` / `registerResource` / `registerPrompt` 用 Zod 推导输入模式；工具错误通过 `isError: true` 返回给模型自纠，而**不是**抛 JSON-RPC 错误。

📖 [[计算机工具类/MCP/TS的SDK/00-导航目录|返回导航目录]] ｜ ⬅️ 上一篇 [[01-Server概览与传输|01 Server 概览与传输]] ｜ 下一篇 [[03-多节点部署与版本差异|03 多节点部署与版本差异]] ➡️

---

## 🧠 本篇知识树

```mermaid
mindmap
  root((注册 API))
    registerTool
      inputSchema / outputSchema Zod
      structuredContent
      isError
      maxToolInputElements
    registerResource
      静态 URI
      ResourceTemplate
      blob 二进制
      completable
    registerPrompt
      参数与内容块
    内容块
      text / image / audio
      resource / resource_link
```

## 2.1 工具：Zod 模式 + 结构化内容

```typescript
import { z } from 'zod';

server.registerTool(
  'calculate-bmi',
  {
    title: 'BMI Calculator',
    description: 'Calculate Body Mass Index',
    inputSchema: { weightKg: z.number(), heightM: z.number() },
    outputSchema: { bmi: z.number() }
  },
  async ({ weightKg, heightM }) => {
    const output = { bmi: weightKg / (heightM * heightM) };
    return {
      content: [{ type: 'text', text: JSON.stringify(output) }],
      structuredContent: output
    };
  }
);
```

- `structuredContent` 与文本序列化**并行返回**，兼顾结构化消费与向后兼容。
- 图像/音频：`{ type: 'image', data: base64, mimeType: 'image/png' }`、`{ type: 'audio', ... }`。
- 嵌入资源：`{ type: 'resource', resource: { uri, mimeType, text } }`。
- 错误必须回给模型自纠：

```typescript
server.registerTool('risky-operation', { description: 'An operation that might fail' }, async () => {
  try {
    const result = await doSomething();
    return { content: [{ type: 'text', text: result }] };
  } catch (err) {
    return { content: [{ type: 'text', text: `Error: ${err.message}` }], isError: true };
  }
});
```

- `maxToolInputElements`（如 `10_000`）是 SDK 提供的 DoS 防护，在模式校验前拦截超大参数；规范本身不定义该参数。

## 2.2 资源与模板

```typescript
server.registerResource(
  'config', 'config://app',
  { title: 'Application Config', description: '...', mimeType: 'text/plain' },
  async uri => ({ contents: [{ uri: uri.href, text: 'App configuration here' }] })
);

// 二进制资源
server.registerResource('logo', 'images://logo.png',
  { title: 'Logo', mimeType: 'image/png' },
  async uri => ({ contents: [{ uri: uri.href, blob: logoPngBase64 }] })
);

// URI 模板
import { ResourceTemplate } from '@modelcontextprotocol/sdk/server/mcp.js';
server.registerResource(
  'user-profile',
  new ResourceTemplate('users://{userId}/profile', { list: undefined }),
  { title: 'User Profile', mimeType: 'application/json' },
  async (uri, { userId }) => ({
    contents: [{ uri: uri.href, text: JSON.stringify(await getUser(userId)) }]
  })
);
```

## 2.3 显示名与版本差异速查

| 项目 | v1.x SDK | `2026-07-28` 规范 |
| :--- | :--- | :--- |
| 列表变更 | `sendToolListChanged()` 等直接推送 | 客户端经 `subscriptions/listen` 过滤器接收 |
| 资源订阅 | `SubscribeRequestSchema` / `UnsubscribeRequestSchema` | 合并入 `resourceSubscriptions` 过滤器 |
| 日志级别 | `logging/setLevel` + 会话存储 | 逐请求 `_meta.io.modelcontextprotocol/logLevel`，特性已废弃 |
| 显示名优先级 | `title` > `annotations.title` > `name` | 一致 |

---

📖 [[计算机工具类/MCP/TS的SDK/00-导航目录|返回导航目录]] ｜ ⬅️ 上一篇 [[01-Server概览与传输|01 Server 概览与传输]] ｜ 下一篇 [[03-多节点部署与版本差异|03 多节点部署与版本差异]] ➡️
