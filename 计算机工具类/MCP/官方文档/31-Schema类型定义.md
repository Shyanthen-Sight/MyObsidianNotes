---
title: 31 Schema 类型定义：JSON-RPC 与通用类型
tags: [MCP, 官方文档, 规范翻译, Schema]
source: https://modelcontextprotocol.io/specification/2026-07-28/schema
spec_version: 2026-07-28
translated: 2026-12-28
---

# Schema 类型定义：JSON-RPC 与通用类型

> [!quote] 原文出处
> https://modelcontextprotocol.io/specification/2026-07-28/schema

⬅️ [[30-服务端工具-分页]] ｜ 🏠 [[00-导航与整体分析]] ｜ [[32-Schema-错误与内容类型]] ➡️

---

本篇是官方 [Schema Reference](https://modelcontextprotocol.io/specification/2026-07-28/schema) 的第 1 部分，覆盖 **JSON-RPC（6 个类型）**与 **Common Types（21 个类型）**，共 27 个类型。签名按官方 TypeScript 定义清洗呈现，说明逐条译为中文。其余类型见：

* [[32-Schema-错误与内容类型]] — Errors、Content
* [[33-Schema-核心交互类型]] — 通知、MRTR、补全
* [[34-Schema-提示词与资源类型]] — prompts / resources
* [[35-Schema-能力发现与订阅类型]] — server/discover、subscriptions/listen、tools
* [[36-Schema-客户端与废弃类型]] — elicitation、roots、sampling

## JSON-RPC

### `JSONRPCErrorResponse`

```typescript
interface JSONRPCErrorResponse {
  jsonrpc: "2.0";
  id?: RequestId;
  error: Error;
}
```

对请求的响应，表明发生了错误。

* `jsonrpc`: 固定 `"2.0"`
* `id?`: 请求 ID
* `error`: 错误对象

### `JSONRPCMessage`

```typescript
type JSONRPCMessage = JSONRPCRequest | JSONRPCNotification | JSONRPCResponse;
```

指任何可从线路上解码或编码发送的有效 JSON-RPC 对象。

### `JSONRPCNotification`

```typescript
interface JSONRPCNotification {
  method: string;
  params?: { [key: string]: any };
  jsonrpc: "2.0";
}
```

不期待响应的通知。

* `method`: 方法名（继承自 `Notification.method`）
* `params?`: 参数对象（继承自 `Notification.params`）
* `jsonrpc`: 固定 `"2.0"`

### `JSONRPCRequest`

```typescript
interface JSONRPCRequest {
  method: string;
  params?: { [key: string]: any };
  jsonrpc: "2.0";
  id: RequestId;
}
```

期待响应的请求。

* `method`: 方法名
* `params?`: 参数对象
* `jsonrpc`: 固定 `"2.0"`
* `id`: 请求唯一标识符

### `JSONRPCResponse`

```typescript
type JSONRPCResponse = JSONRPCResultResponse | JSONRPCErrorResponse;
```

对请求的响应，包含结果或错误之一。

### `JSONRPCResultResponse`

```typescript
interface JSONRPCResultResponse {
  jsonrpc: "2.0";
  id: RequestId;
  result: Result;
}
```

对请求的成功（非错误）响应。

* `jsonrpc`: 固定 `"2.0"`
* `id`: 请求 ID
* `result`: 成功结果对象

## Common Types（通用类型）

### `Annotations`

```typescript
interface Annotations {
  audience?: Role[];
  priority?: number;
  lastModified?: string;
}
```

供客户端使用的可选注解，客户端可据此决定对象的用途或展示方式。

* `audience?`: 目标受众，可含多项以表示对多个受众有用，例如 `["user", "assistant"]`
* `priority?`: 对操作服务器的重要程度。1 表示「最重要」（实际上为必需），0 表示「最不重要」（完全可选）
* `lastModified?`: 资源最后修改时刻，ISO 8601 格式字符串（如 `"2025-01-12T15:00:58Z"`）；例如打开文件的最后活动时间、资源附加时间戳等

### `Cursor`

```typescript
type Cursor = string;
```

表示分页游标位置的不透明令牌。

### `EmptyResult`

```typescript
type EmptyResult = Result;
```

表示成功但不携带数据的结果。

### `Icon`

```typescript
interface Icon {
  src: string;
  mimeType?: string;
  sizes?: string[];
  theme?: "light" | "dark";
}
```

可在用户界面展示的图标，尺寸可选。

* `src`: 指向图标资源的标准 URI，可为 HTTP/HTTPS URL 或带 Base64 图像数据的 `data:` URI。消费者**应该（SHOULD）**确保提供图标的 URL 与客户端/服务器同域或来自可信域；消费 SVG 时**应该**采取适当安全预防措施，因为 SVG 可包含可执行 JavaScript
* `mimeType?`: 当源的 MIME 类型缺失或过于泛化时的可选覆盖，例如 `"image/png"`、`"image/jpeg"`、`"image/svg+xml"`
* `sizes?`: 可使用尺寸的字符串数组，每项为 `WxH` 格式（如 `"48x48"`、`"96x96"`）或 `"any"`（用于 SVG 等可缩放格式）。未提供时客户端应假定可用于任意尺寸
* `theme?`: 图标所设计的主题。`"light"` 表示用于浅色背景，`"dark"` 表示用于深色背景。未提供时客户端应假定可用于任意主题

### `InputResponseRequestParams`

```typescript
interface InputResponseRequestParams {
  _meta: RequestMetaObject;
  inputResponses?: InputResponses;
  requestState?: string;
}
```

任意请求的通用参数（供 MRTR 重试使用）。

* `_meta`: 继承自 `RequestParams._meta`
* `inputResponses?`: 输入响应集合，见 [[33-Schema-核心交互类型]]
* `requestState?`: 服务器提供的请求状态

### `JSONArray`

```typescript
type JSONArray = JSONValue[];
```

### `JSONObject`

```typescript
type JSONObject = { [key: string]: JSONValue };
```

### `JSONValue`

```typescript
type JSONValue = string | number | boolean | null | JSONObject | JSONArray;
```

### `LoggingLevel`

```typescript
type LoggingLevel =
  | "debug"
  | "info"
  | "notice"
  | "warning"
  | "error"
  | "critical"
  | "alert"
  | "emergency";
```

日志消息的严重级别，对应 RFC 5424 第 6.2.1 节的 syslog 严重级别。

> [!warning] 已废弃
> 自协议版本 `2026-07-28` 起废弃（SEP-2577），在规范中至少保留十二个月；见 [[29-服务端工具-日志]] 与 [[03-废弃特性]]。

### `MetaObject`

```typescript
type MetaObject = Record<string, unknown>;
```

表示 `_meta` 字段的内容，客户端与服务器用它为交互附加额外元数据。部分键名由 MCP 保留用于协议级元数据；实现**禁止（MUST NOT）**对这些键上的值作假设。特定 schema 定义也可能保留专用名称，见各定义声明。

合法键由两段构成：

**前缀（Prefix）**：

* 可选；若指定，**必须（MUST）**是一系列以点号（`.`）分隔的*标签*，后跟斜杠（`/`）
* 标签**必须（MUST）**以字母开头、以字母或数字结尾；内部可为字母、数字或连字符（`-`）
* 实现**应该（SHOULD）**使用反向 DNS 记法（如 `com.example/` 而非 `example.com/`）
* 第二段标签为 `modelcontextprotocol` 或 `mcp` 的任意前缀**保留给 MCP 使用**。例如 `io.modelcontextprotocol/`、`dev.mcp/`、`org.modelcontextprotocol.api/`、`com.mcp.tools/` 均被保留；而 `com.example.mcp/` 未被保留，因其第二段标签为 `example`

**名称（Name）**：

* 除非为空，**必须（MUST）**以字母数字字符（`[a-z0-9A-Z]`）开头与结尾
* 内部可为字母数字、连字符（`-`）、下划线（`_`）或点号（`.`）

详见 [[05-基础协议]] 的 `_meta` 一节。

### `NotificationMetaObject`

```typescript
interface NotificationMetaObject {
  "io.modelcontextprotocol/subscriptionId"?: RequestId;
  [key: string]: unknown;
}
```

在 `MetaObject` 基础上扩展通知专用字段；`MetaObject` 的全部键命名规则均适用。

* `"io.modelcontextprotocol/subscriptionId"?: RequestId`：标识通知所投递的订阅流。服务器**必须（MUST）**在通过 `subscriptions/listen` 流投递的每条通知上包含该键，以便客户端将通知与 originating 订阅关联。非订阅流通知（如进行中请求的进度通知）不含此键，故此处为可选。其值为打开该流的 `subscriptions/listen` 请求的 JSON-RPC ID

### `NotificationParams`

```typescript
interface NotificationParams {
  _meta?: NotificationMetaObject;
}
```

任意通知的通用参数。

### `PaginatedRequestParams`

```typescript
interface PaginatedRequestParams {
  _meta: RequestMetaObject;
  cursor?: string;
}
```

分页请求的通用参数。

* `_meta`: 继承自 `RequestParams._meta`
* `cursor?`: 表示当前分页位置的不透明令牌。若提供，服务器应返回该游标之后的结果

### `ProgressToken`

```typescript
type ProgressToken = string | number;
```

进度令牌，用于将进度通知与原始请求关联，见 [[11-交互模式-进度]]。

### `RequestId`

```typescript
type RequestId = string | number;
```

JSON-RPC 中请求的唯一标识 ID。

### `RequestMetaObject`

```typescript
interface RequestMetaObject {
  progressToken?: ProgressToken;
  "io.modelcontextprotocol/protocolVersion": string;
  "io.modelcontextprotocol/clientInfo"?: Implementation;
  "io.modelcontextprotocol/clientCapabilities": ClientCapabilities;
  "io.modelcontextprotocol/logLevel"?: LoggingLevel;
  [key: string]: unknown;
}
```

在 `MetaObject` 基础上扩展请求专用字段；`MetaObject` 的全部键命名规则均适用。

* `progressToken?`: 若指定，调用方请求为该请求提供带外进度通知（`notifications/progress`）。值是不透明令牌，将附于后续所有通知上。接收方并无义务提供这些通知
* `"io.modelcontextprotocol/protocolVersion"`: **必需**。本请求使用的 MCP 协议版本。对 HTTP 传输，该值**必须（MUST）**与 `MCP-Protocol-Version` 标头一致，否则服务器**必须**返回 `400 Bad Request`。若服务器不支持所请求版本，**必须**返回 `UnsupportedProtocolVersionError`
* `"io.modelcontextprotocol/clientInfo"?`: 标识发起请求的客户端软件。客户端**应该（SHOULD）**在每个请求中包含此字段，除非专门配置为不包含。`Implementation` 模式要求 `name` 与 `version`，其余字段可选。该值由客户端自报、协议不验证，仅用于展示、日志与调试；服务器**不应该（SHOULD NOT）**据此改变行为或作安全决策
* `"io.modelcontextprotocol/clientCapabilities"`: **必需**。该特定请求下客户端的能力。能力按逐请求声明，而非初始化时声明一次；空对象表示客户端不支持任何可选能力。服务器**禁止（MUST NOT）**从先前请求推断能力
* `"io.modelcontextprotocol/logLevel"?`: 该请求期望的日志级别，可选。若缺失，服务器**禁止（MUST NOT）**为该请求发送任何 `notifications/message` 通知。客户端通过显式设置级别来选择接收日志。取代此前的 `logging/setLevel` RPC。**自 `2026-07-28` 起废弃（SEP-2577）**

### `RequestParams`

```typescript
interface RequestParams {
  _meta: RequestMetaObject;
}
```

任意请求的通用参数。

### `Result`

```typescript
interface Result {
  _meta?: ResultMetaObject;
  resultType: string;
  [key: string]: unknown;
}
```

通用结果字段。

* `_meta?`: 结果元数据对象
* `resultType`: 表明结果类型，使客户端能判断如何解析结果对象。实现本版本的服务器**必须（MUST）**包含该字段。为向后兼容，客户端从实现较早版本的服务器收到不含 `resultType` 的结果时，**必须（MUST）**将缺失字段视为 `"complete"`

### `ResultMetaObject`

```typescript
interface ResultMetaObject {
  "io.modelcontextprotocol/serverInfo"?: Implementation;
  [key: string]: unknown;
}
```

在 `MetaObject` 基础上扩展结果专用字段；`MetaObject` 的全部键命名规则均适用。

* `"io.modelcontextprotocol/serverInfo"?: Implementation`: 标识产生响应的服务器软件。服务器**应该（SHOULD）**在每个响应中包含此字段，除非专门配置为不包含。`Implementation` 要求 `name` 与 `version`。该值由服务器自报、协议不验证，仅用于展示、日志与调试；客户端**不应该（SHOULD NOT）**据此改变行为或作安全决策

### `ResultType`

```typescript
type ResultType = "complete" | "input_required" | string;
```

表明 `Result` 对象的类型，使客户端能判断如何解析响应：

* `complete` — 请求已成功完成，结果包含最终内容
* `input_required` — 请求需要额外输入，结果包含 [`InputRequiredResult`](https://modelcontextprotocol.io/specification/2026-07-28/schema#inputrequiredresult) 对象，指示客户端在重试原请求前提供额外输入

### `Role`

```typescript
type Role = "user" | "assistant";
```

对话中消息与数据的发送者或接收者。

---

> [!info]- 📌 本篇要点分析
> 官方 Schema 是 2026-07-28 无状态逐请求模型的精确类型化表达。三个最关键的约束集中在 `RequestMetaObject`：**`protocolVersion` 与 `clientCapabilities` 均为必填**；服务器**禁止**从先前请求推断能力；`clientInfo` / `serverInfo` 均为自报信息，禁止用于安全决策。`MetaObject` 的键命名规则把第二段标签为 `mcp` 或 `modelcontextprotocol` 的前缀全部保留，避免扩展 collide；`resultType` 缺省时客户端必须按 `"complete"` 处理，这是新旧时代兼容的关键一行。
