---
title: 08 Schema 核心速查
tags: [MCP, 官方文档, Schema, 类型速查]
source: https://modelcontextprotocol.io/specification/2026-07-28/specification/schema
spec_version: 2026-07-28
---

# 8️⃣ Schema 核心速查

> [!quote] 一句话核心
> 官方 Schema 共 142 个类型；日常实现只需背熟 **逐请求元数据、结果标记、输入补齐、订阅过滤、能力声明** 这五组核心签名。

📖 [[计算机工具类/MCP/官方文档/00-导航目录|返回导航目录]] ｜ ⬅️ 上一篇 [[07-服务端-三原语与工具页|07 服务端三原语]] ｜ 🏠 最后一篇

---

## 1. 逐请求元数据（`RequestMetaObject`）

```ts
interface RequestMetaObject extends MetaObject {
  "io.modelcontextprotocol/protocolVersion": string;      // 必需
  "io.modelcontextprotocol/clientCapabilities": ClientCapabilities; // 必需
  "io.modelcontextprotocol/clientInfo"?: Implementation;   // 自报，不可用于安全决策
  "io.modelcontextprotocol/progressToken"?: ProgressToken;
  "io.modelcontextprotocol/logLevel"?: LoggingLevel;       // 已废弃
}
```

> 服务器**禁止**从先前请求推断能力；`resultType` 缺省时客户端必须按 `"complete"` 处理，这是新旧兼容的关键一行。

## 2. 结果标记与分页缓存

```ts
interface Result {
  resultType?: "complete" | "input_required"; // 缺省按 complete
  _meta?: { [key: string]: unknown };
}
interface PaginatedResult extends Result { nextCursor?: Cursor; }
interface CacheableResult extends Result { ttlMs: number; cacheScope: "public" | "private"; }
```

## 3. MRTR 输入补齐

```ts
interface InputRequiredResult extends Result {
  resultType: "input_required";
  inputRequests: { [requestId: string]: InputRequest };
  requestState: string; // 不透明状态，服务端 AEAD/HMAC 保护
}
interface InputResponseRequestParams extends RequestParams {
  inputResponses?: { [requestId: string]: InputResponse };
  requestState?: string;
}
```

## 4. 订阅过滤与能力声明

```ts
interface SubscriptionFilter {
  toolsListChanged?: boolean;
  promptsListChanged?: boolean;
  resourcesListChanged?: boolean;
  resourceSubscriptions?: boolean;
}
interface ClientCapabilities {
  elicitation?: ElicitationCapability;
  extensions?: { [uri: string]: object };
  // roots / sampling / logging 均已废弃
}
interface ServerCapabilities {
  tools?: { listChanged?: boolean };
  resources?: { subscribe?: boolean; listChanged?: boolean };
  prompts?: { listChanged?: boolean };
  completions?: object;
  extensions?: { [uri: string]: object };
}
```

## 5. 客户端 Elicitation 与错误

```ts
interface ElicitRequestFormParams {
  mode?: "form";
  message: string;
  requestedSchema: { type: "object"; properties: { [k: string]: PrimitiveSchemaDefinition } };
}
interface ElicitRequestURLParams { mode: "url"; message: string; url: string; elicitationId: string; }
interface ElicitResult { action: "accept" | "decline" | "cancel"; content?: { [k: string]: unknown }; }
```

```ts
type MCPErrorCode = -32020 | -32021 | -32022; // HeaderMismatch | 缺能力 | 版本不支持
```

> `ToolAnnotations` 仅为不可信 hints；展示名优先级与图标 MIME 要求固化在 `Prompt` / `Resource` / `Tool` 定义中。完整 142 个类型以官方 schema 为准。

---

📖 [[计算机工具类/MCP/官方文档/00-导航目录|返回导航目录]] ｜ ⬅️ 上一篇 [[07-服务端-三原语与工具页|07 服务端三原语]] ｜ 🏠 最后一篇
