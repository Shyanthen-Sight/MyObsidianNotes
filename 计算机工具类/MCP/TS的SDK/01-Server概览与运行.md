---
title: 01 Server 概览与传输（TS SDK v1.x）
tags: [MCP, TS SDK, 完整翻译, 核心]
source: https://ts.sdk.modelcontextprotocol.io/server.html
spec_version: 2026-07-28
translated: 2026-12-28
---

# 01 Server 概览与传输（TS SDK v1.x）

> [!quote] 一句话核心
> 用 `@modelcontextprotocol/sdk/server/mcp.js` 的 `McpServer` 注册三原语，再 `connect(transport)` 接入 stdio 或 HTTP；两条长期有效的工程底线是 **DNS 重绑定防护**与 **Bearer 令牌受众绑定**。

📖 [[00-导航目录|返回导航目录]] ｜ 🏠 第一篇 ｜ 下一篇 [[02-工具-Tools]] ➡️

---

## 🧠 本篇知识树

```mermaid
mindmap
  root((Server 概览))
    McpServer
      name version
      connect(transport)
    传输
      StdioServerTransport
      StreamableHTTPServerTransport
      HTTP+SSE 已废弃
    安全
      createMcpExpressApp
      hostHeaderValidation
      requireBearerAuth
      expectedResource
```

---

## 📄 官方原文完整翻译

> [!quote] 原文出处
> https://ts.sdk.modelcontextprotocol.io/server.html
> MCP TypeScript SDK (v1) 文档（页面顶部标注：这是 v1.x 文档；如需 v2 文档请另行查阅）

---

## Server overview（服务端概览）

该 SDK 让你用 TypeScript 构建 MCP 服务端，并连接到不同的传输层。对大多数用例，你会使用 `@modelcontextprotocol/sdk/server/mcp.js` 中的 `McpServer`，并从以下选择其一：

* **Streamable HTTP**（远程服务端推荐）
* **HTTP + SSE**（已废弃，仅用于向后兼容）
* **stdio**（本地、由进程派生的集成）

完整可运行示例服务端见：

* `simpleStreamableHttp.ts` — 特性丰富的 Streamable HTTP 服务端
* `jsonResponseStreamableHttp.ts` — 采用 JSON 响应模式的 Streamable HTTP
* `simpleStatelessStreamableHttp.ts` — 无状态 Streamable HTTP 服务端
* `simpleSseServer.ts` — 已废弃的 HTTP+SSE 传输
* `sseAndStreamableHttpCompatibleServer.ts` — 同时兼容新旧客户端的服务端

## Transports（传输层）

### Streamable HTTP

Streamable HTTP 是现代、功能完备的传输层，支持：

* 基于 HTTP POST 的请求/响应
* 通过 SSE 的服务器到客户端通知（启用时）
* 可选的纯 JSON 响应模式（不使用 SSE）
* 会话管理与可恢复性（resumability）

关键示例：

* `simpleStreamableHttp.ts` — 会话、日志、任务、elicitation、授权钩子
* `jsonResponseStreamableHttp.ts` — `enableJsonResponse: true`，无 SSE
* `standaloneSseWithGetStreamableHttp.ts` — 使用 Streamable HTTP GET + SSE 的通知

完整传输细节见 MCP 规范：<https://modelcontextprotocol.io/specification/2025-11-25/basic/transports>

> [!warning] 版本差异提示
> 此处 SDK 文档指向 `2025-11-25` 规范。而 [[计算机工具类/MCP/官方文档/07-传输层-StreamableHTTP|官方 07 Streamable HTTP]] 所对应的 `2026-07-28` 规范已移除 GET 流、会话与恢复；逐请求协商与统一 `subscriptions/listen` 取代了旧机制。代际差异见 [[00-导航目录]] 的版本代际提醒。

### Stateless vs stateful sessions（无状态与有状态会话）

Streamable HTTP 可以运行于：

* **无状态（Stateless）** — 不追踪会话，适合简单的 API 风格服务端。
* **有状态（Stateful）** — 会话带有 ID，可启用可恢复性与高级特性。

示例：

* 无状态 Streamable HTTP：`simpleStatelessStreamableHttp.ts`
* 有状态且可恢复：`simpleStreamableHttp.ts`

有状态服务端在内存中为每个会话保留一个传输实例，因此应关闭已空闲一段时间的会话，并限制同时开启的会话数量。`simpleStreamableHttp.ts` 同时展示了这两点；请选择一个适合内存容量上限的值。

### stdio

对于客户端将服务端作为子进程派生的本地集成，使用 `StdioServerTransport`。通信通过 stdin/stdout 以 JSON-RPC 进行：

```typescript
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';

const server = new McpServer({ name: 'my-server', version: '1.0.0' });
// ... 注册 tools、resources、prompts ...

const transport = new StdioServerTransport();
await server.connect(transport);
```

这是最简单的传输层——无需搭建 HTTP 服务端。客户端使用 `StdioClientTransport` 派生并与之通信（见 `docs/client.md`）。

### Deprecated HTTP + SSE（已废弃）

较旧的 HTTP+SSE 传输（协议版本 `2024-11-05`）仅为向后兼容而受支持。新实现应优先使用 Streamable HTTP。

示例：

* 遗留 SSE 服务端：`simpleSseServer.ts`
* 向后兼容服务端（Streamable HTTP + SSE）：`sseAndStreamableHttpCompatibleServer.ts`

## Running your server（运行服务端）

对于最小的「入门」体验：

* 从 `simpleStreamableHttp.ts` 开始。
* 移除不需要的特性（任务、高级日志、OAuth 等）。
* 注册你自己的 tools、resources 与 prompts。

更详细的模式（无状态 vs 有状态、JSON 响应模式、CORS、DNS 重绑定防护）见上述示例与 MCP 规范传输章节。

## DNS rebinding protection（DNS 重绑定防护）

运行在 localhost 上的 MCP 服务端易受 DNS 重绑定攻击。使用 `createMcpExpressApp()` 创建一个默认已开启 DNS 重绑定防护的 Express 应用：

```typescript
import { createMcpExpressApp } from '@modelcontextprotocol/sdk/server/express.js';

// 自动开启防护（默认主机为 127.0.0.1）
const app = createMcpExpressApp();

// 对 localhost 自动开启防护
const app = createMcpExpressApp({ host: 'localhost' });

// 绑定到所有接口时不自动开启防护
const app = createMcpExpressApp({ host: '0.0.0.0' });
```

如需自定义主机校验，可直接使用中间件：

```typescript
import express from 'express';
import { hostHeaderValidation } from '@modelcontextprotocol/sdk/server/middleware/hostHeaderValidation.js';

const app = express();
app.use(express.json({ inflate: false }));
app.use(hostHeaderValidation(['localhost', '127.0.0.1', 'myhost.local']));
```

## Bearer token authentication（Bearer 令牌认证）

`requireBearerAuth` 使用你提供的校验器验证请求的 `Authorization: Bearer` 令牌，并将得到的 `AuthInfo` 放到 `req.auth` 上。若只接受为本资源签发的令牌（即令牌的受众），可将 `expectedResource` 设为你的授权服务器放入「发往本服务端令牌」的值——通常是服务端 URL——并让校验器在 `AuthInfo.resource` 中报告该值：

```typescript
import { requireBearerAuth } from '@modelcontextprotocol/sdk/server/auth/middleware/bearerAuth.js';

const mcpServerUrl = new URL('https://api.example.com/mcp');

const auth = requireBearerAuth({
    verifier: {
        async verifyAccessToken(token) {
            const payload = await verifyJwt(token); // 你的 JWT 库或自省调用
            // `aud` 可能是单个值、列表或缺失：报告与本服务端源匹配的条目（若有），
            // 交给 `expectedResource` 去比较。
            const audience = [payload.aud ?? []].flat().find(aud => URL.canParse(aud) && new URL(aud).origin === mcpServerUrl.origin);
            const resource = audience ? new URL(audience) : undefined;
            return { token, clientId: payload.sub, scopes: payload.scopes, expiresAt: payload.exp, resource };
        }
    },
    expectedResource: mcpServerUrl
});

app.post('/mcp', auth, handleMcpRequest);
```

设置了 `expectedResource` 后，仅当 `AuthInfo.resource` 为该值（允许相差一个尾部斜杠）时才接受令牌；报告为其他值或未报告任何值的令牌将得到 `401 invalid_token`。未设置时，`AuthInfo.resource` 不与任何值比较。`simpleStreamableHttp.ts` 在以 `--oauth --oauth-strict` 启动时设置它。

---

## 🤖 AI 总结

**一句话结论**：`McpServer` 的初始化与传输接入方式跨版本稳定，可直接照用；但 v1.x 文档中的会话、可恢复性与旧 SSE 兼容属于旧规范语义。

1. **最小骨架**：`new McpServer({ name, version })` → 注册 tools/resources/prompts → `await server.connect(new StdioServerTransport())`。
2. **传输选型**：远程推荐 Streamable HTTP，本地使用 stdio；HTTP + SSE 已废弃，仅用于向后兼容旧客户端。
3. **DNS 重绑定**：`createMcpExpressApp()` 默认绑 `127.0.0.1` 并自动开启防护；绑定 `0.0.0.0` 时**不**自动开启，须显式挂 `hostHeaderValidation([...])`。
4. **Bearer 认证**：`requireBearerAuth` 搭配 `expectedResource`（`AuthInfo.resource`）严格比对令牌 `aud`，防止令牌被挪用到其他服务。

---

📖 [[00-导航目录|返回导航目录]] ｜ 🏠 第一篇 ｜ 下一篇 [[02-工具-Tools]] ➡️
