---
title: 33 Schema 类型定义：通知、MRTR 与补全
tags: [MCP, 官方文档, 规范翻译, Schema]
source: https://modelcontextprotocol.io/specification/2026-07-28/schema
spec_version: 2026-07-28
translated: 2026-12-28
---

# Schema 类型定义：通知、MRTR 与补全

> [!quote] 原文出处
> https://modelcontextprotocol.io/specification/2026-07-28/schema

⬅️ [[32-Schema-错误与内容类型]] ｜ 🏠 [[00-导航与整体分析]] ｜ [[34-Schema-提示词与资源类型]] ➡️

---

本篇覆盖 `completion/complete`（6 个）、各类 `notifications/*`（13 个）与 Multi Round-Trip（3 个），共 22 个类型。

## `completion/complete`

### `CompleteRequest`

```typescript
interface CompleteRequest {
  jsonrpc: "2.0";
  id: RequestId;
  method: "completion/complete";
  params: CompleteRequestParams;
}
```

客户端向服务器请求补全选项。`jsonrpc`/`id` 继承自 `JSONRPCRequest`；`method` 与 `params` 覆写之。

### `CompleteRequestParams`

```typescript
interface CompleteRequestParams {
  _meta: RequestMetaObject;
  ref: PromptReference | ResourceTemplateReference;
  argument: { name: string; value: string };
  context?: { arguments?: { [key: string]: string } };
}
```

* `_meta`: 继承自 `RequestParams._meta`
* `ref`: 提示词引用或资源模板引用
* `argument`: 参数信息 — `name` 为参数名，`value` 为用于补全匹配的参数当前值
* `context?`: 补全的附加可选上下文 — `arguments?` 为 URI 模板或提示词中已解析的变量

```json
{
  "_meta": {
    "io.modelcontextprotocol/protocolVersion": "2026-07-28",
    "io.modelcontextprotocol/clientInfo": { "name": "ExampleClient", "version": "1.0.0" },
    "io.modelcontextprotocol/clientCapabilities": {}
  },
  "ref": { "type": "ref/prompt", "name": "code_review" },
  "argument": { "name": "framework", "value": "fla" },
  "context": { "arguments": { "language": "python" } }
}
```

### `CompleteResultResponse`

```typescript
interface CompleteResultResponse {
  jsonrpc: "2.0";
  id: RequestId;
  result: CompleteResult;
}
```

对 `completion/complete` 请求的成功响应；`jsonrpc`/`id` 继承自 `JSONRPCResultResponse`，`result` 覆写之。

```json
{
  "jsonrpc": "2.0",
  "id": "completion-example",
  "result": { "resultType": "complete", "completion": { "values": ["flask"], "total": 1, "hasMore": false } }
}
```

### `CompleteResult`

```typescript
interface CompleteResult {
  _meta?: ResultMetaObject;
  resultType: string;
  completion: {
    values: string[];
    total?: number;
    hasMore?: boolean;
  };
  [key: string]: unknown;
}
```

* `_meta?` / `resultType`: 继承自 `Result`（`resultType` 对本版服务器必需，旧版缺失时客户端须按 `"complete"` 处理）
* `completion`:
  * `values`: 补全值数组，**不得超过 100 项**
  * `total?`: 可用补全选项总数，可大于本次实际发送数量
  * `hasMore?`: 是否存在当前响应之外的更多补全选项（即使确切总数未知）

### `PromptReference`

```typescript
interface PromptReference {
  name: string;
  title?: string;
  type: "ref/prompt";
}
```

标识一个提示词。`name` 供程序化/逻辑使用（无 `title` 时作展示名）；`title` 面向 UI 与终端用户；`type` 固定 `"ref/prompt"`。

### `ResourceTemplateReference`

```typescript
interface ResourceTemplateReference {
  type: "ref/resource";
  uri: string;
}
```

对资源或资源模板定义的引用。`uri` 为资源的 URI 或 URI 模板。

## 通知类型（Notifications）

### `CancelledNotification`

```typescript
interface CancelledNotification {
  jsonrpc: "2.0";
  method: "notifications/cancelled";
  params: CancelledNotificationParams;
}
```

由客户端发送，表示取消此前发出的请求。在 stdio 上，服务器**也**发送该通知，但**仅用于终止 `subscriptions/listen` 流**：它引用打开该流的 `subscriptions/listen` 请求 ID。服务器**禁止（MUST NOT）**用此通知取消任何其他请求。

该请求**应该（SHOULD）**仍在进行中，但受通信延迟影响，通知**可能（MAY）**在请求完成后才到达。此通知表示结果将不被使用，因此相关处理**应该（SHOULD）**停止。

```json
{
  "jsonrpc": "2.0",
  "method": "notifications/cancelled",
  "params": { "requestId": "123", "reason": "User requested cancellation" }
}
```

### `CancelledNotificationParams`

```typescript
interface CancelledNotificationParams {
  _meta?: NotificationMetaObject;
  requestId: RequestId;
  reason?: string;
}
```

* `_meta?`: 继承自 `NotificationParams._meta`
* `requestId`: 要取消的请求 ID，**必须（MUST）**对应客户端此前发出的请求
* `reason?`: 描述取消原因的可选字符串，可被记录或展示给用户

### `LoggingMessageNotification`

```typescript
interface LoggingMessageNotification {
  jsonrpc: "2.0";
  method: "notifications/message";
  params: LoggingMessageNotificationParams;
}
```

从服务器传向客户端的日志消息通知。客户端通过在请求的 `_meta` 中设置 `"io.modelcontextprotocol/logLevel"` 来选择接收。

> [!warning] 已废弃
> 自 `2026-07-28` 起废弃（SEP-2577），至少保留十二个月；见 [[29-服务端工具-日志]]。

### `LoggingMessageNotificationParams`

```typescript
interface LoggingMessageNotificationParams {
  _meta?: NotificationMetaObject;
  level: LoggingLevel;
  logger?: string;
  data: unknown;
}
```

* `level`: 日志严重级别
* `logger?`: 发出此消息的记录器名称
* `data`: 要记录的数据，可为字符串消息或对象，允许任意可 JSON 序列化类型

> [!warning] 已废弃
> 自 `2026-07-28` 起废弃（SEP-2577）。

```json
{
  "level": "error",
  "logger": "database",
  "data": { "error": "Connection failed", "details": { "host": "localhost", "port": 5432 } }
}
```

### `ProgressNotification`

```typescript
interface ProgressNotification {
  jsonrpc: "2.0";
  method: "notifications/progress";
  params: ProgressNotificationParams;
}
```

带外通知，用于告知接收方长耗时请求的进度更新，见 [[11-交互模式-进度]]。

```json
{
  "jsonrpc": "2.0",
  "method": "notifications/progress",
  "params": { "progressToken": "oivaizmir", "progress": 50, "total": 100, "message": "Reticulating splines..." }
}
```

### `ProgressNotificationParams`

```typescript
interface ProgressNotificationParams {
  _meta?: NotificationMetaObject;
  progressToken: ProgressToken;
  progress: number;
  total?: number;
  message?: string;
}
```

* `progressToken`: 初始请求中给出的进度令牌，用于关联通知与正在进行的请求
* `progress`: 迄今进度；即使总数未知，每次取得进展时**应该**递增
* `total?`: 待处理项目总数（或所需总进度），若已知
* `message?`: 描述当前进度的可选消息

### `PromptListChangedNotification`

```typescript
interface PromptListChangedNotification {
  jsonrpc: "2.0";
  method: "notifications/prompts/list_changed";
  params?: NotificationParams;
}
```

服务器发给客户端的可选通知，告知其提供的提示词列表已变化。**仅**在客户端通过 `promptsListChanged` 过滤器请求的 `subscriptions/listen` 流上投递。

```json
{
  "jsonrpc": "2.0",
  "method": "notifications/prompts/list_changed",
  "params": { "_meta": { "io.modelcontextprotocol/subscriptionId": "listen-1" } }
}
```

### `ResourceListChangedNotification`

```typescript
interface ResourceListChangedNotification {
  jsonrpc: "2.0";
  method: "notifications/resources/list_changed";
  params?: NotificationParams;
}
```

服务器发给客户端的可选通知，告知其可读取的资源列表已变化。**仅**在客户端通过 `resourcesListChanged` 过滤器请求的 `subscriptions/listen` 流上投递。

### `ResourceUpdatedNotification`

```typescript
interface ResourceUpdatedNotification {
  jsonrpc: "2.0";
  method: "notifications/resources/updated";
  params: ResourceUpdatedNotificationParams;
}
```

服务器发给客户端的通知，告知某资源已变化、可能需要重新读取。**仅**对客户端通过 `subscriptions/listen` 请求的 `resourceSubscriptions` 字段订阅的资源发送。

### `ResourceUpdatedNotificationParams`

```typescript
interface ResourceUpdatedNotificationParams {
  _meta?: NotificationMetaObject;
  uri: string;
}
```

* `uri`: 已更新资源的 URI；它可能是客户端实际订阅资源的子资源

### `SubscriptionsAcknowledgedNotification`

```typescript
interface SubscriptionsAcknowledgedNotification {
  jsonrpc: "2.0";
  method: "notifications/subscriptions/acknowledged";
  params: SubscriptionsAcknowledgedNotificationParams;
}
```

服务器发送，用于确认 `subscriptions/listen` 订阅已建立，并报告其同意遵循的通知类型。

* 该通知**必须（MUST）**是服务器发送的第一条携带该订阅 ID（位于 `io.modelcontextprotocol/subscriptionId`）的消息
* 在确认之前，服务器**禁止（MUST NOT）**在该订阅上发送任何通知
* 在 stdio 上（所有订阅共享一个通道），该顺序按订阅 ID 定义而非按通道定义：属于其他订阅的消息**可以（MAY）**在此之前交错出现

```json
{
  "jsonrpc": "2.0",
  "method": "notifications/subscriptions/acknowledged",
  "params": {
    "_meta": { "io.modelcontextprotocol/subscriptionId": "listen-1" },
    "notifications": {
      "toolsListChanged": true,
      "resourceSubscriptions": ["file:///project/config.json"]
    }
  }
}
```

### `SubscriptionsAcknowledgedNotificationParams`

```typescript
interface SubscriptionsAcknowledgedNotificationParams {
  _meta?: NotificationMetaObject;
  notifications: SubscriptionFilter;
}
```

* `notifications`: 服务器同意遵循的请求通知类型子集。只包含服务器实际支持的类型；若客户端请求了不支持的类型（如服务器无 prompts 时请求 `promptsListChanged`），则从该集合中省略

### `ToolListChangedNotification`

```typescript
interface ToolListChangedNotification {
  jsonrpc: "2.0";
  method: "notifications/tools/list_changed";
  params?: NotificationParams;
}
```

服务器发给客户端的可选通知，告知其提供的工具列表已变化。**仅**在客户端通过 `toolsListChanged` 过滤器请求的 `subscriptions/listen` 流上投递。

## Multi Round-Trip（多轮往返）

### `InputRequests`

```typescript
type InputRequests = any;
```

服务器发起、客户端必须满足的请求映射。键为服务器分配的标识符，值为请求对象。

### `InputRequiredResult`

```typescript
interface InputRequiredResult {
  _meta?: ResultMetaObject;
  resultType: string;
  inputRequests?: InputRequests;
  requestState?: string;
  [key: string]: unknown;
}
```

服务器发送，表明在完成请求前还需要额外输入。`inputRequests` 或 `requestState` **至少（MUST）**出现其一。`_meta` 与 `resultType` 继承自 `Result`。

两种典型用法：

```json
{
  "resultType": "input_required",
  "inputRequests": {
    "github_login": {
      "method": "elicitation/create",
      "params": {
        "message": "Please provide your GitHub username",
        "requestedSchema": { "type": "object", "properties": { "name": { "type": "string" } }, "required": ["name"] }
      }
    }
  },
  "requestState": "eyJwcm9ncmVzcyI6IjUwJSIsInN0YXRlIjoicHJvY2Vzc2luZyJ9"
}
```

仅带 `requestState` 的「负载卸载（load shedding）」形式：

```json
{
  "resultType": "input_required",
  "requestState": "eyJwcm9ncmVzcyI6IjUwJSIsInN0YXRlIjoicHJvY2Vzc2luZyJ9"
}
```

### `InputResponses`

```typescript
type InputResponses = any;
```

客户端对服务器发起请求的响应映射。键与 `InputRequests` 中的键对应，值为客户端对每个请求的结果。

```json
{
  "github_login": { "action": "accept", "content": { "name": "octocat" } },
  "capital_of_france": {
    "role": "assistant",
    "content": { "type": "text", "text": "The capital of France is Paris." },
    "model": "claude-3-sonnet-20240307",
    "stopReason": "endTurn"
  }
}
```

---

> [!info]- 📌 本篇要点分析
> 通知类型整体体现了 2026-07-28 的「统一订阅流」改造：三种 `list_changed` 与 `resources/updated` 均只在带对应过滤器的 `subscriptions/listen` 流上投递，并通过 `_meta["io.modelcontextprotocol/subscriptionId"]` 关联；`SubscriptionsAcknowledgedNotification` 必须是同订阅 ID 的首条消息，且仅回传服务器实际支持的过滤器子集。取消通知存在方向不对称：客户端可用于取消任意请求，服务器在 stdio 上**仅**可用它终止 `subscriptions/listen` 流。MRTR 的 `InputRequiredResult` 要求 `inputRequests` 与 `requestState` 至少有一个，后者也可单独用于负载卸载（见 [[08-交互模式-MRTR]]）。
