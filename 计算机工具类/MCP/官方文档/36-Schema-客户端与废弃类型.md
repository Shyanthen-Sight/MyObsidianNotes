---
title: 36 Schema 类型定义：Elicitation、Roots 与 Sampling
tags: [MCP, 官方文档, 规范翻译, Schema]
source: https://modelcontextprotocol.io/specification/2026-07-28/schema
spec_version: 2026-07-28
translated: 2026-12-28
---

# Schema 类型定义：Elicitation、Roots 与 Sampling

> [!quote] 原文出处
> https://modelcontextprotocol.io/specification/2026-07-28/schema

⬅️ [[35-Schema-能力发现与订阅类型]] ｜ 🏠 [[00-导航与整体分析]] ｜ [[00-导航与整体分析]] ➡️

---

本篇覆盖 `elicitation/create`（17 个）、`roots/list`（3 个）、`sampling/createMessage`（10 个），共 30 个类型。其中 Roots 与 Sampling 两组自 `2026-07-28` 起废弃（SEP-2577），但依特性生命周期政策仍保留在规范中至少十二个月。

## `elicitation/create`

### `ElicitRequest`

```typescript
interface ElicitRequest {
  method: "elicitation/create";
  params: ElicitRequestParams;
}
```

服务器通过客户端向用户引出额外信息的请求。详见 [[21-客户端-Elicitation]]。

### `ElicitRequestParams`

```typescript
type ElicitRequestParams = ElicitRequestFormParams | ElicitRequestURLParams;
```

通过客户端向用户引出额外信息的请求参数，为表单模式或 URL 模式之二。

### `ElicitResult`

```typescript
interface ElicitResult {
  action: "accept" | "decline" | "cancel";
  content?: { [key: string]: string | number | boolean | string[] };
}
```

客户端对 `elicitation/create` 请求返回的结果。

* `action`: 用户响应动作：
  * `"accept"` — 用户提交表单/确认操作
  * `"decline"` — 用户显式拒绝操作
  * `"cancel"` — 用户未作显式选择而关闭
* `content?`: 提交的表单数据，**仅当** `action` 为 `"accept"` 且模式为 `"form"` 时出现，包含与请求模式匹配的值。带外（URL）模式响应省略此字段

```json
{ "action": "accept", "content": { "name": "octocat" } }
{ "action": "accept" }
```

### `ElicitRequestFormParams`

```typescript
interface ElicitRequestFormParams {
  mode?: "form";
  message: string;
  requestedSchema: {
    $schema?: string;
    type: "object";
    properties: { [key: string]: PrimitiveSchemaDefinition };
    required?: string[];
  };
}
```

通过客户端中的表单向用户引出**非敏感信息**的请求参数。

* `mode?`: 引出模式，默认 `"form"`
* `message`: 向用户展示的消息，描述所请求的信息
* `requestedSchema`: JSON Schema 的受限子集。**只允许顶层属性，不允许嵌套**

### `ElicitRequestURLParams`

```typescript
interface ElicitRequestURLParams {
  mode: "url";
  message: string;
  url: string;
}
```

通过客户端中的 URL 向用户引出信息的请求参数（用于敏感交互）。

* `mode`: 固定 `"url"`
* `message`: 向用户展示的消息，解释为何需要该交互
* `url`: 用户应导航到的 URL

### `BooleanSchema`

```typescript
interface BooleanSchema {
  type: "boolean";
  title?: string;
  description?: string;
  default?: boolean;
}
```

### `NumberSchema`

```typescript
interface NumberSchema {
  type: "number" | "integer";
  title?: string;
  description?: string;
  minimum?: number;
  maximum?: number;
  default?: number;
}
```

### `StringSchema`

```typescript
interface StringSchema {
  type: "string";
  title?: string;
  description?: string;
  minLength?: number;
  maxLength?: number;
  format?: "uri" | "email" | "date" | "date-time";
  default?: string;
}
```

### `EnumSchema`

```typescript
type EnumSchema =
  | SingleSelectEnumSchema
  | MultiSelectEnumSchema
  | LegacyTitledEnumSchema;
```

### `SingleSelectEnumSchema`

```typescript
type SingleSelectEnumSchema =
  | UntitledSingleSelectEnumSchema
  | TitledSingleSelectEnumSchema;
```

### `MultiSelectEnumSchema`

```typescript
type MultiSelectEnumSchema =
  | UntitledMultiSelectEnumSchema
  | TitledMultiSelectEnumSchema;
```

### `UntitledSingleSelectEnumSchema`

```typescript
interface UntitledSingleSelectEnumSchema {
  type: "string";
  title?: string;
  description?: string;
  enum: string[];
  default?: string;
}
```

无显示标题的单选枚举模式。

* `title?` / `description?`: 枚举字段的可选标题与描述
* `enum`: 可供选择的枚举值数组
* `default?`: 可选默认值

### `TitledSingleSelectEnumSchema`

```typescript
interface TitledSingleSelectEnumSchema {
  type: "string";
  title?: string;
  description?: string;
  oneOf: { const: string; title: string }[];
  default?: string;
}
```

带显示标题的单选枚举模式。`oneOf` 为枚举选项数组，每项含 `const`（枚举值）与 `title`（显示标签）。

### `UntitledMultiSelectEnumSchema`

```typescript
interface UntitledMultiSelectEnumSchema {
  type: "array";
  title?: string;
  description?: string;
  minItems?: number;
  maxItems?: number;
  items: { type: "string"; enum: string[] };
  default?: string[];
}
```

无显示标题的多选枚举模式。`minItems`/`maxItems` 限定选择项数；`items.enum` 为候选值数组。

### `TitledMultiSelectEnumSchema`

```typescript
interface TitledMultiSelectEnumSchema {
  type: "array";
  title?: string;
  description?: string;
  minItems?: number;
  maxItems?: number;
  items: { anyOf: { const: string; title: string }[] };
  default?: string[];
}
```

带显示标题的多选枚举模式。`items.anyOf` 为含值与显示标签的选项数组。

### `LegacyTitledEnumSchema`

```typescript
interface LegacyTitledEnumSchema {
  type: "string";
  title?: string;
  description?: string;
  enum: string[];
  enumNames?: string[];
  default?: string;
}
```

请改用 `TitledSingleSelectEnumSchema`；该接口将在未来版本移除。`enumNames?` 为（旧式）枚举值显示名，按 JSON Schema 2020-12 属非标准。

### `PrimitiveSchemaDefinition`

```typescript
type PrimitiveSchemaDefinition =
  | StringSchema
  | NumberSchema
  | BooleanSchema
  | EnumSchema;
```

字符串、数字、布尔值与枚举的受限模式定义，不允许嵌套对象；唯一允许的数组是多选枚举。

## `roots/list`（已废弃）

> [!warning] 已废弃
> 本组三类型自 `2026-07-28` 起废弃（SEP-2577），至少保留十二个月；见 [[19-客户端-Roots]] 与 [[03-废弃特性]]。

### `ListRootsRequest`

```typescript
interface ListRootsRequest {
  method: "roots/list";
  params?: { _meta?: MetaObject };
}
```

服务器向客户端请求根 URI 列表。Roots 允许服务器请求特定目录或文件进行操作，典型用例是提供一组服务器应操作的仓库或目录；通常在服务器需要理解文件系统结构或访问客户端有权限读取的特定位置时发送。

### `ListRootsResult`

```typescript
interface ListRootsResult {
  roots: Root[];
}
```

客户端对 `roots/list` 请求的结果，包含 `Root` 对象数组，每个代表服务器可操作的根目录或文件。

### `Root`

```typescript
interface Root {
  uri: string;
  name?: string;
  _meta?: MetaObject;
}
```

* `uri`: 标识根的 URI。目前**必须**以 `file://` 开头；未来版本可能放宽以允许其他 URI 方案
* `name?`: 根的可选名称，便于展示或在应用其他部分引用

## `sampling/createMessage`（已废弃）

> [!warning] 已废弃
> 本组十类型自 `2026-07-28` 起废弃（SEP-2577），至少保留十二个月；见 [[20-客户端-Sampling]] 与 [[03-废弃特性]]。

### `CreateMessageRequest`

```typescript
interface CreateMessageRequest {
  method: "sampling/createMessage";
  params: CreateMessageRequestParams;
}
```

服务器通过客户端对 LLM 采样的请求。客户端对选择哪个模型拥有完全裁量权，并**应该**在开始采样前告知用户，使其能够检查请求（人在回路）并决定是否批准。

### `CreateMessageRequestParams`

```typescript
interface CreateMessageRequestParams {
  messages: SamplingMessage[];
  modelPreferences?: ModelPreferences;
  systemPrompt?: string;
  includeContext?: "none" | "thisServer" | "allServers";
  temperature?: number;
  maxTokens: number;
  stopSequences?: string[];
  metadata?: JSONObject;
  tools?: Tool[];
  toolChoice?: ToolChoice;
}
```

* `messages`: 采样消息数组
* `modelPreferences?`: 服务器对模型选择的偏好；客户端**可以（MAY）**忽略
* `systemPrompt?`: 服务器希望使用的可选系统提示；客户端**可以**修改或省略
* `includeContext?`: 请求包含来自一个或多个 MCP 服务器（含调用者）的上下文并附加到提示词。客户端**可以**忽略；默认 `"none"`。`"thisServer"` 与 `"allServers"` 自 `2025-11-25` 起废弃（SEP-2596）：服务器**应该**省略此字段或使用 `"none"`，且仅当客户端声明 `ClientCapabilities.sampling.context` 时才应使用这些废弃值
* `temperature?`: 采样温度
* `maxTokens`: 请求的采样最大 token 数（防失控生成）；客户端**可以**采样更少 token
* `stopSequences?`: 停止序列
* `metadata?`: 透传给 LLM 提供者的可选元数据，格式由提供者决定
* `tools?`: 生成期间模型可使用的工具。若提供此字段但客户端未声明 `ClientCapabilities.sampling.tools`，客户端**必须（MUST）**返回错误
* `toolChoice?`: 控制模型如何使用工具。若提供此字段但客户端未声明 `ClientCapabilities.sampling.tools`，客户端**必须**返回错误。默认 `{ mode: "auto" }`

### `CreateMessageResult`

```typescript
interface CreateMessageResult {
  model: string;
  stopReason?: string;
  role: Role;
  content: SamplingMessageContentBlock | SamplingMessageContentBlock[];
  _meta?: MetaObject;
}
```

客户端对 `sampling/createMessage` 请求的结果。客户端**应该**在返回采样消息前告知用户，使其能够检查响应（人在回路）并决定是否允许服务器看到它。

* `model`: 生成该消息的模型名称
* `stopReason?`: 采样停止原因（若已知）。标准值：`"endTurn"`（助手轮次自然结束）、`"stopSequence"`（遇到停止序列）、`"maxTokens"`（达到最大 token 限制）、`"toolUse"`（模型希望使用一个或多个工具）。该字段为开放字符串，允许提供者特定原因
* `role` / `content` / `_meta?`: 继承自 `SamplingMessage`

### `ModelHint`

```typescript
interface ModelHint {
  name?: string;
}
```

用于模型选择的提示。此处未声明的键目前由规范留白，交客户端解释。

* `name?`: 模型名称提示。客户端**应该（SHOULD）**将其视为模型名称的子串，例如：
  * `claude-3-5-sonnet` 应匹配 `claude-3-5-sonnet-20241022`
  * `sonnet` 应匹配 `claude-3-5-sonnet-20241022`、`claude-3-sonnet-20240229` 等
  * `claude` 应匹配任意 Claude 模型
  * 客户端**可以（MAY）**亦将该字符串映射到其他提供者的模型或模型族，只要填补类似定位（如 `gemini-1.5-flash` 可匹配 `claude-3-haiku-20240307`）

### `ModelPreferences`

```typescript
interface ModelPreferences {
  hints?: ModelHint[];
  costPriority?: number;
  speedPriority?: number;
  intelligencePriority?: number;
}
```

服务器在采样时向客户端表达的模型选择偏好。由于 LLM 在多个维度上有差异，「最佳」模型很少一目了然；该接口允许服务器跨多个维度表达优先级以帮助客户端选择适合用例的模型。这些偏好始终是**建议性**的，客户端**可以（MAY）**忽略，并自行决定如何解释与权衡。

* `hints?`: 模型选择提示。若指定多个提示，客户端**必须（MUST）**按顺序评估（取首个匹配）。客户端**应该**优先于数值优先级考虑这些提示，但**可以**仍用优先级从歧义匹配中挑选
* `costPriority?`: 成本优先级（0＝不重要，1＝最重要）
* `speedPriority?`: 采样速度/延迟优先级（0＝不重要，1＝最重要）
* `intelligencePriority?`: 智能与能力优先级（0＝不重要，1＝最重要）

### `SamplingMessage`

```typescript
interface SamplingMessage {
  role: Role;
  content: SamplingMessageContentBlock | SamplingMessageContentBlock[];
  _meta?: MetaObject;
}
```

描述发往 LLM API 或从 LLM API 收到的消息。

### `SamplingMessageContentBlock`

```typescript
type SamplingMessageContentBlock =
  | TextContent
  | ImageContent
  | AudioContent
  | ToolUseContent
  | ToolResultContent;
```

### `ToolChoice`

```typescript
interface ToolChoice {
  mode?: "none" | "required" | "auto";
}
```

控制采样请求的工具选择行为。

* `mode?`:
  * `"auto"` — 模型决定是否使用工具（默认）
  * `"required"` — 模型**必须（MUST）**在完成前至少使用一个工具
  * `"none"` — 模型**禁止（MUST NOT）**使用任何工具

### `ToolUseContent`

```typescript
interface ToolUseContent {
  type: "tool_use";
  id: string;
  name: string;
  input: { [key: string]: unknown };
  _meta?: MetaObject;
}
```

助手发出调用工具的请求。

* `id`: 该次工具使用的唯一标识符，用于将工具结果与对应调用匹配
* `name`: 要调用的工具名称
* `input`: 传给工具的参数，须符合工具的输入模式
* `_meta?`: 关于工具使用的可选元数据。客户端在后续采样请求中包含工具使用时**应该（SHOULD）**保留此字段以启用缓存优化

### `ToolResultContent`

```typescript
interface ToolResultContent {
  type: "tool_result";
  toolUseId: string;
  content: ContentBlock[];
  structuredContent?: unknown;
  isError?: boolean;
  _meta?: MetaObject;
}
```

由用户回传给助手的工具使用结果。

* `toolUseId`: 对应工具使用的 ID，**必须（MUST）**匹配先前 `ToolUseContent` 中的 ID
* `content`: 非结构化结果内容，格式与 `CallToolResult.content` 相同
* `structuredContent?`: 可选结构化结果值，任意 JSON 值；若工具定义了 `Tool.outputSchema`，**应该**符合之
* `isError?`: 工具使用是否导致错误；为 `true` 时 `content` 通常描述所发生的错误。默认 `false`
* `_meta?`: 关于工具结果的可选元数据。客户端在后续采样请求中包含工具结果时**应该（SHOULD）**保留此字段以启用缓存优化

---

> [!info]- 📌 本篇要点分析
> Elicitation 类型的核心是「受限表单模式」：`ElicitRequestFormParams.requestedSchema` 只允许顶层 `PrimitiveSchemaDefinition`（字符串/数字/布尔/单选与多选枚举），**禁止嵌套对象与任意数组**，唯一允许的数组是多选枚举；`ElicitResult` 的三动作 `accept`/`decline`/`cancel` 中，仅 `accept` + `form` 模式才带 `content`。URL 模式通过 `ElicitRequestURLParams` 承载敏感交互，不返回 `content`。Roots 与 Sampling 两组虽已废弃，但类型定义仍完整保留，且 `includeContext` 的 `"thisServer"`/`"allServers"` 更早在 `2025-11-25` 就已废弃（SEP-2596），迁移时需区分两批废弃时间线。
