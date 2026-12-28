---
title: 32 Schema 类型定义：错误与内容类型
tags: [MCP, 官方文档, 规范翻译, Schema]
source: https://modelcontextprotocol.io/specification/2026-07-28/schema
spec_version: 2026-07-28
translated: 2026-12-28
---

# Schema 类型定义：错误与内容类型

> [!quote] 原文出处
> https://modelcontextprotocol.io/specification/2026-07-28/schema#errors

⬅️ [[31-Schema类型定义]] ｜ 🏠 [[00-导航与整体分析]] ｜ [[33-Schema-核心交互类型]] ➡️

---

本篇覆盖官方 Schema Reference 的 **Errors（12 个类型）**与 **Content（8 个类型）**，共 20 个类型。

## Errors（错误）

### `Error`

```typescript
interface Error {
  code: number;
  message: string;
  data?: unknown;
}
```

* `code`: 发生的错误类型
* `message`: 错误的简短描述。**应该（SHOULD）**限制为简洁的一句话
* `data?`: 关于错误的附加信息，其值由发送方定义（如详细错误信息、嵌套错误等）

### `HEADER_MISMATCH`

```typescript
type HEADER_MISMATCH = -32020;
```

当请求的 HTTP 标头与请求体中的对应值不匹配，或必需标头缺失/格式错误时返回的错误码。

### `HeaderMismatchError`

```typescript
interface HeaderMismatchError {
  jsonrpc: "2.0";
  id?: RequestId;
  error: Error & { code: -32020 };
}
```

当服务器因 HTTP 标头值与请求体对应值不匹配，或必需标头缺失/格式错误而拒绝请求时返回。对 HTTP，响应状态码**必须（MUST）**为 `400 Bad Request`。

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "error": {
    "code": -32020,
    "message": "Header mismatch: Mcp-Name header value 'foo' does not match body value 'bar'"
  }
}
```

* `jsonrpc` / `id`: 继承自 `JSONRPCErrorResponse`
* `error`: 错误对象，`code` 固定 `-32020`

### `InternalError`

```typescript
interface InternalError {
  message: string;
  data?: unknown;
  code: -32603;
}
```

表示接收方发生内部错误的 JSON-RPC 错误；当接收方遇到无法完成请求的意外状况时返回。参见 [JSON-RPC 2.0 Error Object](https://www.jsonrpc.org/specification#error_object)。

* `message`: 错误简述，继承自 `Error.message`
* `data?`: 附加信息，继承自 `Error.data`
* `code`: 固定 `-32603`，覆写 `Error.code`

```json
{ "code": -32603, "message": "Internal error" }
```

### `InvalidParamsError`

```typescript
interface InvalidParamsError {
  message: string;
  data?: unknown;
  code: -32602;
}
```

表示方法参数无效或格式错误的 JSON-RPC 错误。在 MCP 中，请求参数校验失败时会在多种上下文返回该错误：

* **Tools**：未知工具名，或不满足 `CallToolRequest` 模式的请求。无效的工具*参数值*则改为以工具执行错误报告，设 `isError: true`
* **Prompts**：未知提示词名或缺少必需参数
* **Pagination**：无效或过期的游标值
* **Logging**（已废弃）：无效日志级别
* **Sampling**（已废弃）：缺少工具结果，或工具结果与其他内容混用

* `message` / `data`: 继承自 `Error`
* `code`: 固定 `-32602`

示例（未知工具、畸形调用、未知提示词、无效游标）：

```json
{ "code": -32602, "message": "Unknown tool: invalid_tool_name" }
{ "code": -32602, "message": "Invalid params for tools/call: 'arguments' must be an object" }
{ "code": -32602, "message": "Unknown prompt: invalid_prompt_name" }
{ "code": -32602, "message": "Invalid cursor" }
```

### `InvalidRequestError`

```typescript
interface InvalidRequestError {
  message: string;
  data?: unknown;
  code: -32600;
}
```

表示请求不是有效请求对象的 JSON-RPC 错误。当消息结构不符合 JSON-RPC 2.0 对请求的要求时返回（如缺少 `jsonrpc` 或 `method` 等必需字段，或字段类型无效）。`code` 固定 `-32600`。

### `MethodNotFoundError`

```typescript
interface MethodNotFoundError {
  message: string;
  data?: unknown;
  code: -32601;
}
```

表示所请求的方法不存在或不可用。在 MCP 中，客户端调用了服务器未实现的方法时返回——可能是真正未知的方法，也可能是被服务器未通告的能力所门控的方法（例如未通告 `prompts` 能力却调用 `prompts/list`）。

> [!NOTE]
> 若请求需要某客户端能力而客户端未声明，则改用 `MissingRequiredClientCapabilityError`（`-32021`）指示。

* `code`: 固定 `-32601`

```json
{
  "code": -32601,
  "message": "Prompts not supported",
  "data": { "reason": "Server does not support the prompts capability" }
}
```

### `MISSING_REQUIRED_CLIENT_CAPABILITY`

```typescript
type MISSING_REQUIRED_CLIENT_CAPABILITY = -32021;
```

当服务器需要某客户端能力，而该能力未在请求的 `clientCapabilities` 中声明时返回的错误码。

### `MissingRequiredClientCapabilityError`

```typescript
interface MissingRequiredClientCapabilityError {
  jsonrpc: "2.0";
  id?: RequestId;
  error: Error & {
    code: -32021;
    data: { requiredCapabilities: ClientCapabilities };
  };
}
```

当处理请求需要客户端未在 `clientCapabilities` 中声明的能力时返回。对 HTTP，响应状态码**必须（MUST）**为 `400 Bad Request`。

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "error": {
    "code": -32021,
    "message": "Server requires the elicitation capability for this request",
    "data": { "requiredCapabilities": { "elicitation": {} } }
  }
}
```

### `ParseError`

```typescript
interface ParseError {
  message: string;
  data?: unknown;
  code: -32700;
}
```

表示服务器收到无效 JSON 的 JSON-RPC 错误；当服务器无法解析消息的 JSON 文本时返回。`code` 固定 `-32700`。

```json
{ "code": -32700, "message": "Parse error: Invalid JSON" }
```

### `UNSUPPORTED_PROTOCOL_VERSION`

```typescript
type UNSUPPORTED_PROTOCOL_VERSION = -32022;
```

当服务器不支持请求所使用的协议版本时返回的错误码。

### `UnsupportedProtocolVersionError`

```typescript
interface UnsupportedProtocolVersionError {
  jsonrpc: "2.0";
  id?: RequestId;
  error: Error & {
    code: -32022;
    data: { supported: string[]; requested: string };
  };
}
```

当请求的协议版本为服务器所不知或不支持时返回（例如已知的实验性或草案版本、服务器选择不实现的版本）。对 HTTP，响应状态码**必须（MUST）**为 `400 Bad Request`。

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "error": {
    "code": -32022,
    "message": "Unsupported protocol version",
    "data": {
      "supported": ["2026-07-28", "2025-11-25"],
      "requested": "1900-01-01"
    }
  }
}
```

## Content（内容）

### `AudioContent`

```typescript
interface AudioContent {
  type: "audio";
  data: string;
  mimeType: string;
  annotations?: Annotations;
  _meta?: MetaObject;
}
```

提供给 LLM 或由 LLM 返回的音频。

* `type`: 固定 `"audio"`
* `data`: base64 编码的音频数据
* `mimeType`: 音频 MIME 类型；不同提供者可能支持不同音频类型
* `annotations?`: 供客户端使用的可选注解
* `_meta?`: 元数据

```json
{
  "type": "audio",
  "data": "UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=",
  "mimeType": "audio/wav"
}
```

### `BlobResourceContents`

```typescript
interface BlobResourceContents {
  uri: string;
  mimeType?: string;
  _meta?: MetaObject;
  blob: string;
}
```

* `uri`: 资源 URI（继承自 `ResourceContents.uri`）
* `mimeType?`: 资源 MIME 类型（若已知）
* `_meta?`: 元数据
* `blob`: 表示条目二进制数据的 base64 编码字符串

```json
{
  "uri": "file:///example.png",
  "mimeType": "image/png",
  "blob": "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="
}
```

### `ContentBlock`

```typescript
type ContentBlock =
  | TextContent
  | ImageContent
  | AudioContent
  | ResourceLink
  | EmbeddedResource;
```

内容块的联合类型。

### `EmbeddedResource`

```typescript
interface EmbeddedResource {
  type: "resource";
  resource: TextResourceContents | BlobResourceContents;
  annotations?: Annotations;
  _meta?: MetaObject;
}
```

嵌入到提示词或工具调用结果中的资源内容。如何为 LLM 和/或用户渲染嵌入资源由客户端决定。

* `type`: 固定 `"resource"`
* `resource`: 文本内容或二进制内容
* `annotations?`: 可选注解
* `_meta?`: 元数据

```json
{
  "type": "resource",
  "resource": {
    "uri": "file:///project/src/main.rs",
    "mimeType": "text/x-rust",
    "text": "fn main() {\n println!(\"Hello world!\");\n}"
  },
  "annotations": {
    "audience": ["user", "assistant"],
    "priority": 0.7,
    "lastModified": "2025-05-03T14:30:00Z"
  }
}
```

### `ImageContent`

```typescript
interface ImageContent {
  type: "image";
  data: string;
  mimeType: string;
  annotations?: Annotations;
  _meta?: MetaObject;
}
```

提供给 LLM 或由 LLM 返回的图像。

* `type`: 固定 `"image"`
* `data`: base64 编码的图像数据
* `mimeType`: 图像 MIME 类型；不同提供者可能支持不同图像类型
* `annotations?`: 可选注解
* `_meta?`: 元数据

```json
{
  "type": "image",
  "data": "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
  "mimeType": "image/png",
  "annotations": { "audience": ["user"], "priority": 0.9 }
}
```

### `ResourceLink`

```typescript
interface ResourceLink {
  icons?: Icon[];
  name: string;
  title?: string;
  uri: string;
  description?: string;
  mimeType?: string;
  annotations?: Annotations;
  size?: number;
  _meta?: MetaObject;
  type: "resource_link";
}
```

服务器能够读取的资源，被包含在提示词或工具调用结果中。注意：工具返回的资源链接**不保证**出现在 `resources/list` 请求的结果中。

* `icons?`: 可选图标集。支持渲染图标的客户端**必须（MUST）**至少支持 `image/png`、`image/jpeg`（及 `image/jpg`）；**应该（SHOULD）**另支持 `image/svg+xml`（需安全预防）与 `image/webp`
* `name`: 供程序化或逻辑使用；在旧规范或无 `title` 时亦作展示名
* `title?`: 面向 UI 与终端用户的可读名称；未 provided 时应以 `name` 展示（但 `Tool` 例外，`annotations.title` 优先）
* `uri`: 资源 URI
* `description?`: 资源所代表内容的描述，可视作给模型的「提示」
* `mimeType?`: 资源 MIME 类型（若已知）
* `annotations?`: 可选注解
* `size?`: 原始资源内容大小（字节，即 base64 编码或任何分词之前），若已知；宿主可用它显示文件大小与估算上下文窗口占用
* `_meta?`: 元数据
* `type`: 固定 `"resource_link"`

```json
{
  "type": "resource_link",
  "uri": "file:///project/src/main.rs",
  "name": "main.rs",
  "description": "Primary application entry point",
  "mimeType": "text/x-rust"
}
```

### `TextContent`

```typescript
interface TextContent {
  type: "text";
  text: string;
  annotations?: Annotations;
  _meta?: MetaObject;
}
```

提供给 LLM 或由 LLM 返回的文本。

* `type`: 固定 `"text"`
* `text`: 消息的文本内容
* `annotations?`: 可选注解
* `_meta?`: 元数据

```json
{ "type": "text", "text": "Tool result text" }
```

### `TextResourceContents`

```typescript
interface TextResourceContents {
  uri: string;
  mimeType?: string;
  _meta?: MetaObject;
  text: string;
}
```

* `uri`: 资源 URI（继承自 `ResourceContents`）
* `mimeType?`: 资源 MIME 类型（若已知）
* `_meta?`: 元数据
* `text`: 条目的文本。仅当条目确实可表示为文本（而非二进制数据）时才应设置

```json
{
  "uri": "file:///example.txt",
  "mimeType": "text/plain",
  "text": "Resource content"
}
```

---

> [!info]- 📌 本篇要点分析
> 错误码体系是本版规范最清晰的新增之一，可分两组理解：**标准 JSON-RPC 码**（`-32700` 解析错误、`-32600` 无效请求、`-32601` 方法不存在、`-32602` 参数无效、`-32603` 内部错误）与 **MCP 专有码**（`-32020` 标头不匹配、`-32021` 缺少客户端能力、`-32022` 不支持协议版本）。专有码均附带结构化 `data` 字段（如 `requiredCapabilities`、`supported`/`requested`），且 HTTP 状态码**必须为 `400 Bad Request`**。特别注意 `-32601` 与 `-32021` 的方向区分：服务器缺能力报 `-32601`，客户端缺能力报 `-32021`。内容类型共五种，`ContentBlock` 是它们的联合，全部支持 `annotations` 与 `_meta`。
