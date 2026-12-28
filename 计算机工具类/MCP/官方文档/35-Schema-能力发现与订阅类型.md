---
title: 35 Schema 类型定义：能力发现、订阅与工具
tags: [MCP, 官方文档, 规范翻译, Schema]
source: https://modelcontextprotocol.io/specification/2026-07-28/schema
spec_version: 2026-07-28
translated: 2026-12-28
---

# Schema 类型定义：能力发现、订阅与工具

> [!quote] 原文出处
> https://modelcontextprotocol.io/specification/2026-07-28/schema

⬅️ [[34-Schema-提示词与资源类型]] ｜ 🏠 [[00-导航与整体分析]] ｜ [[36-Schema-客户端与废弃类型]] ➡️

---

本篇覆盖 `server/discover`（6 个）、`subscriptions/listen`（6 个）、`tools/call`（4 个）、`tools/list`（5 个），共 21 个类型。

## `server/discover`

### `DiscoverRequest`

```typescript
interface DiscoverRequest {
  jsonrpc: "2.0";
  id: RequestId;
  method: "server/discover";
  params: RequestParams;
}
```

客户端向服务器请求通告其支持的协议版本、能力与其他元数据的请求。服务器**必须（MUST）**实现 `server/discover`；客户端**可以（MAY）**调用但非必需——版本协商也可通过逐请求 `_meta` 内联完成。

### `DiscoverResultResponse`

```typescript
interface DiscoverResultResponse {
  jsonrpc: "2.0";
  id: RequestId;
  result: DiscoverResult;
}
```

对 `server/discover` 请求的成功响应。

### `DiscoverResult`

```typescript
interface DiscoverResult {
  _meta?: ResultMetaObject;
  resultType: string;
  supportedVersions: string[];
  capabilities: ServerCapabilities;
  instructions?: string;
  ttlMs: number;
  cacheScope: "public" | "private";
  [key: string]: unknown;
}
```

* `_meta?` / `resultType` / `ttlMs` / `cacheScope`: 继承自 `CacheableResult`
* `supportedVersions`: 该服务器支持的 MCP 协议版本。客户端**应该**从中选择一个用于后续请求
* `capabilities`: 服务器能力
* `instructions?: string`: 描述服务器及其特性的自然语言指引。客户端可将其纳入系统提示以改善 LLM 对可用工具的理解。应聚焦于帮助模型有效使用服务器的信息，且不应重复工具描述中已有的内容

### `ClientCapabilities`

```typescript
interface ClientCapabilities {
  experimental?: { [key: string]: JSONObject };
  roots?: {};
  sampling?: { context?: JSONObject; tools?: JSONObject };
  elicitation?: { form?: JSONObject; url?: JSONObject };
  extensions?: { [key: string]: JSONObject };
}
```

客户端可能支持的能力。此处定义了已知能力，但并非封闭集合：任何客户端都可以定义自己的附加能力。

* `experimental?`: 客户端支持的实验性、非标准能力
* `roots?`: 若客户端支持列出 roots 则出现。**自 `2026-07-28` 起废弃（SEP-2577）**，至少保留十二个月；见 [[19-客户端-Roots]]
* `sampling?`: 若客户端支持从 LLM 采样则出现。
  * `context?`: 是否支持通过 `includeContext` 参数包含上下文。未声明时服务器**应该**仅使用 `includeContext: "none"`（或省略）
  * `tools?`: 是否支持通过 `tools` 与 `toolChoice` 参数使用工具
  * **自 `2026-07-28` 起废弃（SEP-2577）**，至少保留十二个月；见 [[20-客户端-Sampling]]
* `elicitation?`: 若客户端支持服务器发起的引出则出现。`form?` / `url?` 分别表示表单模式与 URL 模式；`{}` 隐含仅支持表单模式
* `extensions?`: 可选 MCP 扩展。键为扩展标识符（如 `"io.modelcontextprotocol/oauth-client-credentials"`），值为各扩展的设置对象；空对象表示无设置即支持。**键必须（MUST）遵循 `_meta` 的键命名规则，且强制要求前缀**

```json
{
  "elicitation": { "form": {}, "url": {} },
  "extensions": {
    "io.modelcontextprotocol/ui": { "mimeTypes": ["text/html;profile=mcp-app"] }
  }
}
```

### `Implementation`

```typescript
interface Implementation {
  icons?: Icon[];
  name: string;
  title?: string;
  version: string;
  description?: string;
  websiteUrl?: string;
}
```

描述 MCP 实现。

* `icons?`: 可选图标集（`image/png`、`image/jpeg` 为必需支持；`image/svg+xml`、`image/webp` 为推荐支持）
* `name`: 供程序化/逻辑使用；旧规范或无 `title` 时作展示名
* `title?`: 面向 UI 与终端用户的可读名称
* `version`: 实现版本
* `description?`: 该实现功能的可读描述，供客户端或服务器说明其用途与能力（如服务器描述所提供资源/工具类型，客户端描述预期用例）
* `websiteUrl?`: 实现网站的可选 URL

### `ServerCapabilities`

```typescript
interface ServerCapabilities {
  experimental?: { [key: string]: JSONObject };
  logging?: JSONObject;
  completions?: JSONObject;
  prompts?: { listChanged?: boolean };
  resources?: { subscribe?: boolean; listChanged?: boolean };
  tools?: { listChanged?: boolean };
  extensions?: { [key: string]: JSONObject };
}
```

服务器可能支持的能力。已知能力在此定义，但并非封闭集合。

* `experimental?`: 实验性、非标准能力
* `logging?`: 若服务器支持向客户端发送日志消息则出现。**自 `2026-07-28` 起废弃（SEP-2577）**
* `completions?`: 若服务器支持参数自动补全建议则出现
* `prompts?`: 若服务器提供任何提示词模板则出现；`listChanged?` 表示是否支持提示词列表变更通知
* `resources?`: 若服务器提供任何可读资源则出现；`subscribe?` 表示是否支持订阅资源更新，`listChanged?` 表示是否支持资源列表变更通知
* `tools?`: 若服务器提供任何可调用工具则出现；`listChanged?` 表示是否支持工具列表变更通知
* `extensions?`: 可选 MCP 扩展，键为扩展标识符（如 `"io.modelcontextprotocol/tasks"`），值为设置对象，键必须遵循 `_meta` 键命名规则并带强制前缀

## `subscriptions/listen`

### `SubscriptionsListenRequest`

```typescript
interface SubscriptionsListenRequest {
  jsonrpc: "2.0";
  id: RequestId;
  method: "subscriptions/listen";
  params: SubscriptionsListenRequestParams;
}
```

客户端发送，用于打开一个长生命周期通道，以在特定请求上下文之外接收通知。**取代此前的 HTTP GET 端点，并确保 HTTP 与 STDIO 行为一致。**

```json
{
  "jsonrpc": "2.0",
  "id": "listen-1",
  "method": "subscriptions/listen",
  "params": {
    "_meta": {
      "io.modelcontextprotocol/protocolVersion": "2026-07-28",
      "io.modelcontextprotocol/clientInfo": { "name": "ExampleClient", "version": "1.0.0" },
      "io.modelcontextprotocol/clientCapabilities": {}
    },
    "notifications": {
      "toolsListChanged": true,
      "resourceSubscriptions": ["file:///project/config.json"]
    }
  }
}
```

### `SubscriptionsListenRequestParams`

```typescript
interface SubscriptionsListenRequestParams {
  _meta: RequestMetaObject;
  notifications: SubscriptionFilter;
}
```

* `_meta`: 继承自 `RequestParams._meta`
* `notifications`: 客户端在该流上选择接收的通知。服务器**禁止（MUST NOT）**发送客户端未显式请求的通知类型

### `SubscriptionsListenResultResponse`

```typescript
interface SubscriptionsListenResultResponse {
  jsonrpc: "2.0";
  id: RequestId;
  result: SubscriptionsListenResult;
}
```

服务器优雅拆除订阅时发送的 `subscriptions/listen` 成功响应。

```json
{
  "jsonrpc": "2.0",
  "id": "listen-1",
  "result": { "resultType": "complete", "_meta": { "io.modelcontextprotocol/subscriptionId": "listen-1" } }
}
```

### `SubscriptionsListenResult`

```typescript
interface SubscriptionsListenResult {
  resultType: string;
  _meta: SubscriptionsListenResultMetaObject;
  [key: string]: unknown;
}
```

对 `subscriptions/listen` 请求的响应，表明订阅已优雅结束（例如服务器关闭期间）。由于 listen 流是长生命周期的，该结果**仅在服务器拆除订阅时发送**；传输突然关闭不携带响应。结果体其余部分为空。

* `resultType`: 继承自 `Result.resultType`
* `_meta`: 覆写 `Result._meta`，见 `SubscriptionsListenResultMetaObject`

### `SubscriptionFilter`

```typescript
interface SubscriptionFilter {
  toolsListChanged?: boolean;
  promptsListChanged?: boolean;
  resourcesListChanged?: boolean;
  resourceSubscriptions?: string[];
}
```

客户端可在 `subscriptions/listen` 请求中选择加入的通知类型集合。每种通知类型均为**显式选择加入（opt-in）**；服务器**禁止（MUST NOT）**发送客户端未在此显式请求的类型。

* `toolsListChanged?`: 为 `true` 时接收 `notifications/tools/list_changed`
* `promptsListChanged?`: 为 `true` 时接收 `notifications/prompts/list_changed`
* `resourcesListChanged?`: 为 `true` 时接收 `notifications/resources/list_changed`
* `resourceSubscriptions?`: 针对这些资源 URI 订阅 `notifications/resources/updated`。**取代此前的 `resources/subscribe` RPC**

### `SubscriptionsListenResultMetaObject`

```typescript
interface SubscriptionsListenResultMetaObject {
  "io.modelcontextprotocol/serverInfo"?: Implementation;
  "io.modelcontextprotocol/subscriptionId": RequestId;
  [key: string]: unknown;
}
```

在 `ResultMetaObject` 基础上扩展 `SubscriptionsListenResult` 所携带的订阅流标识符；`MetaObject` 的全部键命名规则适用。

* `"io.modelcontextprotocol/serverInfo"?: Implementation`: 继承自 `ResultMetaObject`，自报、不可用于安全决策
* `"io.modelcontextprotocol/subscriptionId"`: 标识本响应所关闭的订阅流，使客户端能与发起的订阅关联——与流上通知中的同名键相呼应。其值为打开该流的 `subscriptions/listen` 请求的 JSON-RPC ID（亦等于本响应的 `id`）

## `tools/call`

### `CallToolRequest`

```typescript
interface CallToolRequest {
  jsonrpc: "2.0";
  id: RequestId;
  method: "tools/call";
  params: CallToolRequestParams;
}
```

客户端用于调用服务器提供的工具。

### `CallToolRequestParams`

```typescript
interface CallToolRequestParams {
  _meta: RequestMetaObject;
  inputResponses?: InputResponses;
  requestState?: string;
  name: string;
  arguments?: { [key: string]: unknown };
}
```

* `_meta` / `inputResponses?` / `requestState?`: 继承自 `InputResponseRequestParams`
* `name`: 工具名称
* `arguments?`: 工具调用参数

### `CallToolResultResponse`

```typescript
interface CallToolResultResponse {
  jsonrpc: "2.0";
  id: RequestId;
  result: InputRequiredResult | CallToolResult;
}
```

成功响应，`result` 可为 `InputRequiredResult` 或 `CallToolResult`。

### `CallToolResult`

```typescript
interface CallToolResult {
  _meta?: ResultMetaObject;
  resultType: string;
  content: ContentBlock[];
  structuredContent?: unknown;
  isError?: boolean;
  [key: string]: unknown;
}
```

* `_meta?` / `resultType`: 继承自 `Result`
* `content`: 表示工具调用非结构化结果的内容对象数组
* `structuredContent?`: 表示工具调用结构化结果的可选 JSON 值。可为任意 JSON 值（对象、数组、字符串、数字、布尔值或 null），若定义了 `outputSchema` 则须符合之
* `isError?`: 工具调用是否以错误结束。未设置时默认为 `false`（调用成功）。**源自工具本身的任何错误应该在结果对象内以 `isError: true` 报告，而非作为 MCP 协议级错误响应**——否则 LLM 看不到错误、无法自我纠正。但*查找*工具时的错误、服务器不支持工具调用的错误以及其他异常条件，应以 MCP 错误响应报告

## `tools/list`

### `ListToolsRequest`

```typescript
interface ListToolsRequest {
  jsonrpc: "2.0";
  id: RequestId;
  params: PaginatedRequestParams;
  method: "tools/list";
}
```

客户端请求服务器拥有的工具列表。

### `ListToolsResultResponse`

```typescript
interface ListToolsResultResponse {
  jsonrpc: "2.0";
  id: RequestId;
  result: ListToolsResult;
}
```

### `ListToolsResult`

```typescript
interface ListToolsResult {
  _meta?: ResultMetaObject;
  resultType: string;
  nextCursor?: string;
  ttlMs: number;
  cacheScope: "public" | "private";
  tools: Tool[];
  [key: string]: unknown;
}
```

字段语义同其他可缓存分页列表结果，`tools` 为 `Tool` 数组。

### `Tool`

```typescript
interface Tool {
  icons?: Icon[];
  name: string;
  title?: string;
  description?: string;
  inputSchema: { $schema?: string; type: "object"; [key: string]: unknown };
  outputSchema?: { $schema?: string; [key: string]: unknown };
  annotations?: ToolAnnotations;
  _meta?: MetaObject;
}
```

客户端可调用的工具定义。

* `icons?`: 可选图标集（`image/png`、`image/jpeg` 必需；`image/svg+xml`、`image/webp` 推荐）
* `name`: 供程序化/逻辑使用；旧规范或无 `title` 时作展示名
* `title?`: 面向 UI 与终端用户的可读名称；未给出时用 `name` 展示（`Tool` 例外：`annotations.title` 优先于 `name`）
* `description?`: 工具的人类可读描述，可视作给模型的「提示」，帮助 LLM 理解可用工具
* `inputSchema`: 定义工具预期参数的 JSON Schema 对象。工具参数始终是 JSON 对象，故根部**必须** `type: "object"`。除此之外可出现任意 JSON Schema 2020-12 关键字——组合关键字（`oneOf`、`anyOf`、`allOf`、`not`）、条件关键字（`if`/`then`/`else`）、引用关键字（`$ref`、`$defs`、`$anchor`）及任何其他标准校验或注解关键字。使用组合关键字时，应在根声明 `properties`，分支保持为诸如 `required` 的存在性断言；因类型错误的子模式与「不适用」不可区分，放在 `oneOf` 分支中的类型约束对不匹配的分支不生效。属性模式可携带 `x-mcp-header` 注解，在 Streamable HTTP 传输时将参数值镜像为 HTTP 标头。未提供显式 `$schema` 时默认为 JSON Schema 2020-12
* `outputSchema?`: 可选 JSON Schema 对象，定义 `CallToolResult.structuredContent` 中返回的工具输出结构。可为任意合法 JSON Schema 2020-12；未指定 `$schema` 时默认为 2020-12
* `annotations?`: 可选额外工具信息，见 `ToolAnnotations`
* `_meta?`: 元数据

### `ToolAnnotations`

```typescript
interface ToolAnnotations {
  title?: string;
  readOnlyHint?: boolean;
  destructiveHint?: boolean;
  idempotentHint?: boolean;
  openWorldHint?: boolean;
}
```

向客户端描述 `Tool` 的附加属性。注意：`ToolAnnotations` 中的所有属性均为**提示（hints）**，不保证忠实描述工具行为（包括 `title` 等描述性属性）。客户端绝不应基于来自不可信服务器的 `ToolAnnotations` 做出工具使用决策。

* `title?`: 工具的人类可读标题
* `readOnlyHint?`: 为 `true` 时工具不修改其环境。默认 `false`
* `destructiveHint?`: 为 `true` 时工具可能执行破坏性更新；为 `false` 时仅执行增量更新。（仅当 `readOnlyHint == false` 时有意义）默认 `true`
* `idempotentHint?`: 为 `true` 时以相同参数重复调用工具不会对环境产生额外影响。（仅当 `readOnlyHint == false` 时有意义）默认 `false`
* `openWorldHint?`: 为 `true` 时工具可能与外部实体的「开放世界」交互；为 `false` 时交互域封闭。例如 Web 搜索工具的世界是开放的，记忆工具则不是。默认 `true`

---

> [!info]- 📌 本篇要点分析
> `ClientCapabilities` 与 `ServerCapabilities` 是逐请求能力协商的类型基础：前者只有 `elicitation` 与 `extensions` 是 2026-07-28 仍活跃的核心能力（`roots`、`sampling`、`logging` 均已废弃），后者则包含 `tools`/`resources`/`prompts`/`completions`/`extensions`。`SubscriptionFilter` 把过去分散的订阅 RPC 合并为四个 opt-in 字段，且服务器**禁止**推送未请求的类型。`ToolAnnotations` 明确标注为不可信 hints，展示名优先级为 `title > annotations.title > name`；`CallToolResult.isError` 是工具自纠链路的关键——工具内错误必须走结果体，查找工具等协议错误才走 JSON-RPC 错误响应。
