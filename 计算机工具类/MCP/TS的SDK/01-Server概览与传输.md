---
title: 01 Server 概览与传输（v1.x）
tags: [MCP, TS SDK, 传输, 安全]
source: https://ts.sdk.modelcontextprotocol.io/server.html
sdk_version: v1.x
---

# 1️⃣ Server 概览与传输

> [!quote] 一句话核心
> 用 `@modelcontextprotocol/sdk/server/mcp.js` 的 `McpServer` 注册三原语，再 `connect(transport)` 接入 stdio 或 HTTP；两条长期有效的工程底线是 **DNS 重绑定防护** 与 **Bearer 令牌受众绑定**。

📖 [[计算机工具类/MCP/TS的SDK/00-导航目录|返回导航目录]] ｜ 🏠 第一篇 ｜ 下一篇 [[02-三原语注册API|02 三原语注册 API]] ➡️

---

## 🧠 本篇知识树

```mermaid
mindmap
  root((Server 概览))
    McpServer
      注册 tools/resources/prompts
      connect transport
    传输
      Streamable HTTP 远程推荐
      stdio 本地进程
      HTTP+SSE 已废弃
    运行与安全
      DNS rebinding 防护
      Host 头校验
      Bearer 认证
      expectedResource
```

## 1.1 最小骨架

```typescript
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';

const server = new McpServer({ name: 'my-server', version: '1.0.0' });
// ... 注册 tools、resources、prompts ...

const transport = new StdioServerTransport();
await server.connect(transport);
```

## 1.2 传输选型

| 传输 | 适用 | 备注 |
| :--- | :--- | :--- |
| **Streamable HTTP** | 远程服务端推荐 | v1.x 含会话/可恢复语义，与 `2026-07-28` 有代际差 |
| **stdio** | 本地进程 | 跨版本最稳定，`stdout` 只写合法 MCP 消息 |
| HTTP + SSE | 仅向后兼容 | **已废弃** |

## 1.3 DNS 重绑定防护

```typescript
import { createMcpExpressApp } from '@modelcontextprotocol/sdk/server/express.js';

const app = createMcpExpressApp();                       // 默认 127.0.0.1，自动开启防护
const appLocal = createMcpExpressApp({ host: 'localhost' }); // 自动开启防护
const appAll = createMcpExpressApp({ host: '0.0.0.0' });    // 绑定所有接口时【不】自动开启
```

绑定 `0.0.0.0` 时必须自行校验 Host：

```typescript
import express from 'express';
import { hostHeaderValidation } from '@modelcontextprotocol/sdk/server/middleware/hostHeaderValidation.js';

const app = express();
app.use(express.json({ inflate: false }));
app.use(hostHeaderValidation(['localhost', '127.0.0.1', 'myhost.local']));
```

## 1.4 Bearer 令牌认证与受众绑定

```typescript
import { requireBearerAuth } from '@modelcontextprotocol/sdk/server/auth/middleware/bearerAuth.js';

const mcpServerUrl = new URL('https://api.example.com/mcp');

const auth = requireBearerAuth({
  verifier: {
    async verifyAccessToken(token) {
      const payload = await verifyJwt(token);
      // aud 可能是单值、列表或缺失；返回与本服务端源匹配的条目，交给 expectedResource 比较
      return { token, clientId: payload.client_id, scopes: payload.scp, resource: mcpServerUrl };
    }
  },
  requiredScopes: [],
  resourceMetadataUrl: '/.well-known/oauth-protected-resource'
});
```

> 关键：把令牌 `aud` 与本服务端 `expectedResource`（`AuthInfo.resource`）严格比对，防止令牌被挪用到其他服务（Confused Deputy）。

---

📖 [[计算机工具类/MCP/TS的SDK/00-导航目录|返回导航目录]] ｜ 🏠 第一篇 ｜ 下一篇 [[02-三原语注册API|02 三原语注册 API]] ➡️
