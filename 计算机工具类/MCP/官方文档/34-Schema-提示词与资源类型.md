---
title: 34 Schema 类型定义：Prompts 与 Resources
tags: [MCP, 官方文档, 规范翻译, Schema]
source: https://modelcontextprotocol.io/specification/2026-07-28/schema
spec_version: 2026-07-28
translated: 2026-12-28
---

# Schema 类型定义：Prompts 与 Resources

> [!quote] 原文出处
> https://modelcontextprotocol.io/specification/2026-07-28/schema

⬅️ [[33-Schema-核心交互类型]] ｜ 🏠 [[00-导航与整体分析]] ｜ [[35-Schema-能力发现与订阅类型]] ➡️

---

本篇覆盖 `prompts/get`（5 个）、`prompts/list`（5 个）、`resources/list`（4 个）、`resources/read`（4 个）、`resources/templates/list`（4 个），共 22 个类型。

## `prompts/get`

### `GetPromptRequest`

```typescript
interface GetPromptRequest {
  jsonrpc: "2.0";
  id: RequestId;
  method: "prompts/get";
  params: GetPromptRequestParams;
}
```

客户端用于获取服务器提供的提示词。`jsonrpc`/`id` 继承自 `JSONRPCRequest`，`method`/`params` 覆写之。

### `GetPromptRequestParams`

```typescript
interface GetPromptRequestParams {
  _meta: RequestMetaObject;
  inputResponses?: InputResponses;
  requestState?: string;
  name: string;
  arguments?: { [key: string]: string };
}
```

* `_meta` / `inputResponses?` / `requestState?`: 继承自 `InputResponseRequestParams`（后两者供 MRTR 重试）
* `name`: 提示词或提示词模板的名称
* `arguments?`: 用于模板化的参数

### `GetPromptResultResponse`

```typescript
interface GetPromptResultResponse {
  jsonrpc: "2.0";
  id: RequestId;
  result: InputRequiredResult | GetPromptResult;
}
```

对 `prompts/get` 请求的成功响应。注意 `result` 可为 `InputRequiredResult`（需要额外输入）或 `GetPromptResult`。

### `GetPromptResult`

```typescript
interface GetPromptResult {
  _meta?: ResultMetaObject;
  resultType: string;
  description?: string;
  messages: PromptMessage[];
  [key: string]: unknown;
}
```

* `_meta?` / `resultType`: 继承自 `Result`；实现本版本的服务器**必须**包含 `resultType`，旧版缺失时客户端须按 `"complete"` 处理
* `description?`: 提示词的可选描述
* `messages`: 提示词消息数组

```json
{
  "resultType": "complete",
  "description": "Code review prompt",
  "messages": [
    {
      "role": "user",
      "content": { "type": "text", "text": "Please review this Python code:\ndef hello():\n print('world')" }
    }
  ]
}
```

### `PromptMessage`

```typescript
interface PromptMessage {
  role: Role;
  content: ContentBlock;
}
```

描述作为提示词一部分返回的消息。与 `SamplingMessage` 类似，但额外支持嵌入来自 MCP 服务器的资源。

* `role`: `"user"` 或 `"assistant"`
* `content`: 内容块，见 [[32-Schema-错误与内容类型]]

## `prompts/list`

### `ListPromptsRequest`

```typescript
interface ListPromptsRequest {
  jsonrpc: "2.0";
  id: RequestId;
  params: PaginatedRequestParams;
  method: "prompts/list";
}
```

客户端请求服务器拥有的提示词与提示词模板列表。`params` 继承自 `PaginatedRequest`。

### `ListPromptsResultResponse`

```typescript
interface ListPromptsResultResponse {
  jsonrpc: "2.0";
  id: RequestId;
  result: ListPromptsResult;
}
```

### `ListPromptsResult`

```typescript
interface ListPromptsResult {
  _meta?: ResultMetaObject;
  resultType: string;
  nextCursor?: string;
  ttlMs: number;
  cacheScope: "public" | "private";
  prompts: Prompt[];
  [key: string]: unknown;
}
```

* `_meta?` / `resultType`: 继承自 `PaginatedResult`
* `nextCursor?`: 表示最后返回结果之后分页位置的不透明令牌；若出现，可能还有更多结果
* `ttlMs`: 服务器提示客户端可缓存该响应的毫秒数，语义类比 HTTP `Cache-Control: max-age`。为 `0` 时**应该**视为立即过期，客户端**可以**在每次需要时重新获取；为正数时客户端**应该**在收到响应后该毫秒数内视为新鲜
* `cacheScope`: `"public"` 表示不含用户特定数据，任何客户端或中间设备（共享网关、缓存代理）**可以**缓存并跨授权上下文提供服务；`"private"` 表示仅可在同一授权上下文中缓存与复用，缓存**禁止（MUST NOT）**跨授权上下文共享
* `prompts`: 提示词数组

### `Prompt`

```typescript
interface Prompt {
  icons?: Icon[];
  name: string;
  title?: string;
  description?: string;
  arguments?: PromptArgument[];
  _meta?: MetaObject;
}
```

服务器提供的提示词或提示词模板。

* `icons?`: 可选图标集。支持渲染图标的客户端**必须（MUST）**至少支持 `image/png`、`image/jpeg`（及 `image/jpg`）；**应该（SHOULD）**另支持 `image/svg+xml`、`image/webp`
* `name`: 供程序化/逻辑使用，无 `title` 时作展示名
* `title?`: 面向 UI 与终端用户的可读名称；未给出时应以 `name` 展示（`Tool` 例外，`annotations.title` 优先）
* `description?`: 该提示词所提供的可选描述
* `arguments?`: 用于模板化的参数列表
* `_meta?`: 元数据

### `PromptArgument`

```typescript
interface PromptArgument {
  name: string;
  title?: string;
  description?: string;
  required?: boolean;
}
```

描述提示词可接受的参数。

* `name`: 参数名（程序化/逻辑用途）
* `title?`: 面向 UI 的可读名称
* `description?`: 参数的人类可读描述
* `required?`: 是否必须提供该参数

## `resources/list`

### `ListResourcesRequest`

```typescript
interface ListResourcesRequest {
  jsonrpc: "2.0";
  id: RequestId;
  params: PaginatedRequestParams;
  method: "resources/list";
}
```

客户端请求服务器拥有的资源列表。

### `ListResourcesResultResponse`

```typescript
interface ListResourcesResultResponse {
  jsonrpc: "2.0";
  id: RequestId;
  result: ListResourcesResult;
}
```

### `ListResourcesResult`

```typescript
interface ListResourcesResult {
  _meta?: ResultMetaObject;
  resultType: string;
  nextCursor?: string;
  ttlMs: number;
  cacheScope: "public" | "private";
  resources: Resource[];
  [key: string]: unknown;
}
```

字段语义与 `ListPromptsResult` 一致（`nextCursor`、`ttlMs`、`cacheScope` 均继承自 `PaginatedResult` / `CacheableResult`），`resources` 为 `Resource` 数组。

### `Resource`

```typescript
interface Resource {
  icons?: Icon[];
  name: string;
  title?: string;
  uri: string;
  description?: string;
  mimeType?: string;
  annotations?: Annotations;
  size?: number;
  _meta?: MetaObject;
}
```

服务器能够读取的已知资源。

* `icons?`: 可选图标集（MIME 要求同上）
* `name`: 供程序化/逻辑使用
* `title?`: 面向 UI 的可读名称
* `uri`: 资源 URI
* `description?`: 资源所代表内容的描述，可视作给模型的「提示」
* `mimeType?`: 资源 MIME 类型（若已知）
* `annotations?`: 可选注解
* `size?`: 原始资源内容大小（字节，即 base64 编码或任何分词之前），若已知。宿主可用它显示文件大小与估算上下文窗口占用
* `_meta?`: 元数据

## `resources/read`

### `ReadResourceRequest`

```typescript
interface ReadResourceRequest {
  jsonrpc: "2.0";
  id: RequestId;
  method: "resources/read";
  params: ReadResourceRequestParams;
}
```

客户端向服务器读取特定资源 URI。

### `ReadResourceRequestParams`

```typescript
interface ReadResourceRequestParams {
  _meta: RequestMetaObject;
  inputResponses?: InputResponses;
  requestState?: string;
  uri: string;
}
```

* `_meta` / `inputResponses?` / `requestState?`: 继承自 `InputResponseRequestParams`
* `uri`: 资源 URI，可使用任意协议；如何解释由服务器决定（继承自 `ResourceRequestParams.uri`）

### `ReadResourceResultResponse`

```typescript
interface ReadResourceResultResponse {
  jsonrpc: "2.0";
  id: RequestId;
  result: InputRequiredResult | ReadResourceResult;
}
```

成功响应，`result` 可为 `InputRequiredResult` 或 `ReadResourceResult`。

### `ReadResourceResult`

```typescript
interface ReadResourceResult {
  _meta?: ResultMetaObject;
  resultType: string;
  ttlMs: number;
  cacheScope: "public" | "private";
  contents: (TextResourceContents | BlobResourceContents)[];
  [key: string]: unknown;
}
```

* `_meta?` / `resultType` / `ttlMs` / `cacheScope`: 继承自 `CacheableResult`，语义同前
* `contents`: 内容数组，每项为文本资源内容或二进制资源内容

```json
{
  "resultType": "complete",
  "contents": [
    {
      "uri": "file:///project/src/main.rs",
      "mimeType": "text/x-rust",
      "text": "fn main() {\n println!(\"Hello world!\");\n}"
    }
  ],
  "ttlMs": 60000,
  "cacheScope": "private"
}
```

## `resources/templates/list`

### `ListResourceTemplatesRequest`

```typescript
interface ListResourceTemplatesRequest {
  jsonrpc: "2.0";
  id: RequestId;
  params: PaginatedRequestParams;
  method: "resources/templates/list";
}
```

客户端请求服务器拥有的资源模板列表。

### `ListResourceTemplatesResultResponse`

```typescript
interface ListResourceTemplatesResultResponse {
  jsonrpc: "2.0";
  id: RequestId;
  result: ListResourceTemplatesResult;
}
```

### `ListResourceTemplatesResult`

```typescript
interface ListResourceTemplatesResult {
  _meta?: ResultMetaObject;
  resultType: string;
  nextCursor?: string;
  ttlMs: number;
  cacheScope: "public" | "private";
  resourceTemplates: ResourceTemplate[];
  [key: string]: unknown;
}
```

字段语义与 `ListResourcesResult` 一致，`resourceTemplates` 为 `ResourceTemplate` 数组。

### `ResourceTemplate`

```typescript
interface ResourceTemplate {
  icons?: Icon[];
  name: string;
  title?: string;
  uriTemplate: string;
  description?: string;
  mimeType?: string;
  annotations?: Annotations;
  _meta?: MetaObject;
}
```

服务器上可用资源的模板描述。

* `icons?` / `name` / `title?` / `description?` / `annotations?` / `_meta?`: 与 `Resource` 一致
* `uriTemplate`: 依据 [RFC 6570](https://datatracker.ietf.org/doc/html/rfc6570) 的 URI 模板，用于构造资源 URI
* `mimeType?`: 匹配该模板的所有资源的 MIME 类型。**仅当**匹配该模板的所有资源类型相同时才应包含

---

> [!info]- 📌 本篇要点分析
> Prompts 与 Resources 的类型定义清楚展示了 2026-07-28 的两项统一化：其一，所有列表结果均继承 `PaginatedResult` + `CacheableResult`，因此 `resultType`、`nextCursor`、`ttlMs`、`cacheScope` 四字段成套出现；其二，`GetPromptRequestParams` 与 `ReadResourceRequestParams` 均继承 `InputResponseRequestParams`，使两者都能以 MRTR 返回 `InputRequiredResult` 并重试。另外，图标 MIME 要求被统一固化在 `Prompt`、`Resource`、`ResourceTemplate`、`ResourceLink`、`Tool` 等类型中：`image/png` 与 `image/jpeg` 为必需支持，SVG/WebP 为推荐支持。
