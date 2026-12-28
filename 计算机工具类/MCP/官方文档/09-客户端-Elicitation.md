---
title: 09 客户端：Elicitation
tags: [MCP, 官方文档, 完整翻译, 核心]
source: https://modelcontextprotocol.io/specification/2026-07-28
spec_version: 2026-07-28
translated: 2026-12-28
---

# 09 客户端：Elicitation

> [!quote] 一句话核心
> Elicitation 是 `2026-07-28` **唯一活跃**的客户端特性并完全走 MRTR；表单模式仅限非敏感扁平数据，URL 模式用于带外敏感交互，且必须核实「打开 URL 的人 = 发起请求的人」。

📖 [[00-导航目录|返回导航目录]] ｜ ⬅️ 上一篇 [[08-授权-概述]] ｜ ｜ 下一篇 [[10-服务端-Discover]] ➡️

---

## 🧠 本篇知识树

```mermaid
mindmap
  root((Elicitation))
    MRTR 承载
      elicitation/create
      三动作 accept decline cancel
    表单模式
      扁平基本类型 多选枚举
      禁嵌套与任意数组
      严禁索要凭据
    URL 模式
      带外敏感交互
      不得预取 展示完整 URL
      核实打开者身份
    安全
      防钓鱼
      防账户接管
      第三方 OAuth
```

---

## 📄 官方原文完整翻译

> [!quote] 原文出处
> https://modelcontextprotocol.io/specification/2026-07-28/client/elicitation

---

模型上下文协议（MCP）提供标准化方式，让服务器在交互期间通过客户端向用户请求额外信息。该流程让客户端保持对用户交互与数据共享的控制，同时使服务器能够动态收集必要信息。

Elicitation 支持两种模式：

* **表单模式（Form mode）**：服务器可用 JSON Schema 请求结构化数据并校验响应
* **URL 模式（URL mode）**：服务器可将用户引导至外部 URL，完成*不得*经过 MCP 客户端的敏感交互

## 用户交互模型（User Interaction Model）

MCP 中的 Elicitation 允许服务器通过让用户请求*嵌套*在其他 MCP 服务器特性内部，实现交互式工作流。

实现可自由通过适合自身需求的任何界面模式暴露 elicitation——协议本身不强制任何特定用户交互模型。

> [!WARNING]
>
> 出于信任、安全与防护考虑：
>
> * 服务器**禁止（MUST NOT）**使用表单模式 elicitation 请求密码、API 密钥、访问令牌或支付凭据等敏感信息
> * 涉及此类敏感信息的交互，服务器**必须（MUST）**使用 [URL 模式](#url-模式-elicitation-请求url-mode-elicitation-requests)
>
> 此处的「敏感信息」指授予访问权限或授权交易的秘密与凭据。一般联系或个人资料信息（如姓名、电子邮箱或用户名）并非绝对禁止；是否通过表单模式请求此类数据由服务器自行决定，但须以用户能够审查并拒绝为前提。
>
> MCP 客户端**必须（MUST）**：
>
> * 提供清晰表明是哪个服务器在请求信息的界面
> * 尊重用户隐私，提供明确的拒绝与取消选项
> * 对表单模式，允许用户在发送前审查与修改响应
> * 对 URL 模式，在跳转到目标 URL 前清晰展示目标域名/主机并征得用户同意

## 能力（Capabilities）

支持 elicitation 的客户端**必须（MUST）**在每条请求的 `_meta.io.modelcontextprotocol/clientCapabilities` 中声明 `elicitation` 能力：

```json
{
  "_meta": {
    "io.modelcontextprotocol/clientCapabilities": {
      "elicitation": {
        "form": {},
        "url": {}
      }
    }
  }
}
```

为向后兼容，空能力对象等价于仅声明支持 `form` 模式：

```jsonc
{
  "_meta": {
    "io.modelcontextprotocol/clientCapabilities": {
      "elicitation": {}, // Equivalent to { "form": {} }
    },
  },
}
```

声明 `elicitation` 能力的客户端**必须（MUST）**至少支持一种模式（`form` 或 `url`）。

服务器**禁止（MUST NOT）**发送客户端不支持模式的 elicitation 请求。

## 协议消息（Protocol Messages）

### Elicitation 请求（Elicitation Requests）

服务器**可以（MAY）**在处理客户端请求期间，通过发送包含 `elicitation/create` 请求的 [`InputRequiredResult`](https://modelcontextprotocol.io/specification/2026-07-28/basic/patterns/mrtr#inputrequiredresult) 向用户请求信息。

除表单模式请求**可以（MAY）**省略 `mode` 外，所有 elicitation 请求**必须（MUST）**包含以下参数：

| 名称 | 类型 | 选项 | 描述 |
| :--- | :--- | :--- | :--- |
| `mode` | string | `form`、`url` | 引出模式。表单模式下可选（省略时默认为 `"form"`）。 |
| `message` | string | | 解释为何需要该交互的人类可读消息。 |

`mode` 参数指定引出类型：

* `"form"`：带可选 schema 校验的带内（in-band）结构化数据收集。数据对客户端可见。
* `"url"`：通过 URL 跳转进行的带外（out-of-band）交互。除 URL 本身外的数据**不**对客户端暴露。

为向后兼容，服务器在表单模式 elicitation 请求中**可以（MAY）**省略 `mode` 字段。客户端**必须（MUST）**将不含 `mode` 字段的请求视为表单模式。

### 表单模式 Elicitation 请求（Form Mode Elicitation Requests）

表单模式允许服务器直接通过 MCP 客户端收集结构化数据。

表单模式请求**必须（MUST）**指定 `mode: "form"` 或省略 `mode` 字段，并包含以下附加参数：

| 名称 | 类型 | 描述 |
| :--- | :--- | :--- |
| `requestedSchema` | object | 定义预期响应结构的 JSON Schema。 |

#### 请求的 Schema（Requested Schema）

`requestedSchema` 参数允许服务器使用 JSON Schema 的受限子集定义预期响应结构。

为简化客户端用户体验，表单模式 elicitation 的 schema 限定为扁平对象，其属性为字符串、数字、布尔值或枚举。唯一允许的数组属性是多选枚举。

Schema 限于以下类型：

1. **字符串 Schema**

   ```json
   {
     "type": "string",
     "title": "Display Name",
     "description": "Description text",
     "minLength": 3,
     "maxLength": 50,
     "format": "email",
     "default": "user@example.com"
   }
   ```

   支持的 format：`email`、`uri`、`date`、`date-time`

2. **数字 Schema**

   ```json
   {
     "type": "number", // or "integer"
     "title": "Display Name",
     "description": "Description text",
     "minimum": 0,
     "maximum": 100,
     "default": 50
   }
   ```

3. **布尔 Schema**

   ```json
   {
     "type": "boolean",
     "title": "Display Name",
     "description": "Description text",
     "default": false
   }
   ```

4. **枚举 Schema**

   单选枚举（无标题）：

   ```json
   {
     "type": "string",
     "title": "Color Selection",
     "description": "Choose your favorite color",
     "enum": ["Red", "Green", "Blue"],
     "default": "Red"
   }
   ```

   单选枚举（带标题）：

   ```json
   {
     "type": "string",
     "title": "Color Selection",
     "description": "Choose your favorite color",
     "oneOf": [
       { "const": "#FF0000", "title": "Red" },
       { "const": "#00FF00", "title": "Green" },
       { "const": "#0000FF", "title": "Blue" }
     ],
     "default": "#FF0000"
   }
   ```

   多选枚举（无标题）：

   ```json
   {
     "type": "array",
     "title": "Color Selection",
     "description": "Choose your favorite colors",
     "minItems": 1,
     "maxItems": 2,
     "items": {
       "type": "string",
       "enum": ["Red", "Green", "Blue"]
     },
     "default": ["Red", "Green"]
   }
   ```

   多选枚举（带标题）：

   ```json
   {
     "type": "array",
     "title": "Color Selection",
     "description": "Choose your favorite colors",
     "minItems": 1,
     "maxItems": 2,
     "items": {
       "anyOf": [
         { "const": "#FF0000", "title": "Red" },
         { "const": "#00FF00", "title": "Green" },
         { "const": "#0000FF", "title": "Blue" }
       ]
     },
     "default": ["#FF0000", "#00FF00"]
   }
   ```

客户端可使用此 schema 来：

1. 生成恰当的输入表单
2. 发送前校验用户输入
3. 为用户提供更好的指引

以上所有类型均支持可选默认值以提供合理的初始输入。支持默认值的客户端**应该（SHOULD）**用这些值预填表单字段。

注意，复杂嵌套结构、多选枚举以外的数组以及其他高级 JSON Schema 特性被有意排除，以简化客户端用户体验。

若只需请求批准，使用 `"properties": {}`；接受的响应则为 `"content": {}`。

#### 示例：简单文本请求

**输入请求（在 [`InputRequiredResult.inputRequests`](https://modelcontextprotocol.io/specification/2026-07-28/basic/patterns/mrtr#inputrequests) 内传递）：**

```json
{
  "method": "elicitation/create",
  "params": {
    "mode": "form",
    "message": "Please provide your GitHub username",
    "requestedSchema": {
      "type": "object",
      "properties": {
        "name": {
          "type": "string"
        }
      },
      "required": ["name"]
    }
  }
}
```

**客户端结果（在重试请求的 `inputResponses` 内返回）：**

```json
{
  "action": "accept",
  "content": {
    "name": "octocat"
  }
}
```

#### 示例：结构化数据请求

**输入请求（在 `InputRequiredResult.inputRequests` 内传递）：**

```json
{
  "method": "elicitation/create",
  "params": {
    "mode": "form",
    "message": "Please provide your contact information",
    "requestedSchema": {
      "type": "object",
      "properties": {
        "name": {
          "type": "string",
          "description": "Your full name"
        },
        "email": {
          "type": "string",
          "format": "email",
          "description": "Your email address"
        },
        "age": {
          "type": "number",
          "minimum": 18,
          "description": "Your age"
        }
      },
      "required": ["name", "email"]
    }
  }
}
```

**客户端结果（在重试请求的 `inputResponses` 内返回）：**

```json
{
  "action": "accept",
  "content": {
    "name": "Monalisa Octocat",
    "email": "octocat@github.com",
    "age": 30
  }
}
```

### URL 模式 Elicitation 请求（URL Mode Elicitation Requests）

> [!NOTE]
>
> URL 模式 elicitation 在 MCP 规范 `2025-11-25` 版本中引入。其设计与实现可能在未来协议修订版中变更。

URL 模式使服务器能将用户引导至外部 URL，完成**不得**经过 MCP 客户端的带外交互。这对认证流程、支付处理及其他敏感或安全操作至关重要。

URL 模式请求**必须（MUST）**指定 `mode: "url"`、`message`，并包含以下附加参数：

| 名称 | 类型 | 描述 |
| :--- | :--- | :--- |
| `url` | string | 用户应跳转到的 URL。 |

`url` 参数**必须（MUST）**包含合法 URL。

> [!NOTE]
>
> **重要**：URL 模式 elicitation **不是**用于授权 MCP 客户端访问 MCP 服务器（那由 [MCP 授权](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization)处理）。它用于 MCP 服务器需要代表用户获取敏感信息或第三方授权的场景。MCP 客户端的 bearer token 保持不变。客户端唯一的职责是向用户提供关于服务器希望其打开的 elicitation URL 的上下文。

#### 示例：请求敏感数据

本示例展示 URL 模式如何引导用户前往安全 URL 提供敏感信息（例如 API 密钥）。同一请求也可引导用户进入 OAuth 授权流程或支付流程，区别仅在于 URL 与 message。

**输入请求（在 `InputRequiredResult.inputRequests` 内传递）：**

```json
{
  "method": "elicitation/create",
  "params": {
    "mode": "url",
    "url": "https://mcp.example.com/ui/set_api_key",
    "message": "Please provide your API key to continue."
  }
}
```

**客户端结果（在重试请求的 `inputResponses` 内返回）：**

```json
{
  "action": "accept"
}
```

返回 `action: "accept"` 表示用户已同意该交互，**不**代表交互已完成。交互在带外发生，客户端不会直接获知结果。当客户端重试原始请求时，服务器根据回显的 `requestState`（或其自身存储的状态）判定带外交互是否完成，并返回最终结果或再次响应一个 `InputRequiredResult`。客户端**应该（SHOULD）**提供手动控制，让用户重试或取消原始请求（或以其他方式恢复与客户端的交互）。

## 消息流（Message Flow）

### 表单模式流程（Form Mode Flow）

```mermaid
sequenceDiagram
    participant User
    participant Client
    participant Server

    Client->>Server: tools/call(id: 1)
    note over Server: Server needs more info
    Server-->>Client: InputRequiredResult(elicitation/create (mode: form))

    Note over User,Client: Present elicitation UI
    User-->>Client: Provide requested information

    Note over Server,Client: Retry request with new information
    Client->>Server: tools/call(id: 2, user response)
    Server-->>Client: Result(id: 2, result)
```

### URL 模式流程（URL Mode Flow）

```mermaid
sequenceDiagram
    participant UserAgent as User Agent (Browser)
    participant User
    participant Client
    participant Server

    Client->>Server: tools/call(id: 1)
    Note over Server: Server needs more info <br/> Server creates requestState encoding url info.
    Server-->>Client: InputRequiredResult(elicitation/create (mode: url), requestState)

    Client->>User: Present consent to open URL
    User-->>Client: Provide consent

    Client->>UserAgent: Open URL
    Client->>Server: tools/call(id: 2, Accept Response, requestState)
    Note over Server: Server uses requestState to discover url info. <br/> It may block until the request is fulfilled<br/>or respond with another InputRequiredResult.

    Note over User,UserAgent: User interaction
    UserAgent-->>Server: Interaction complete

    Note over Server: Continue processing with new information
    Server-->Client: Result(id: 2, result)
```

## 响应动作（Response Actions）

Elicitation 响应采用三动作模型，以清晰区分不同用户操作。这些动作同时适用于表单模式与 URL 模式。

```json
{
  "action": "accept", // or "decline" or "cancel"
  "content": {
    "propertyName": "value",
    "anotherProperty": 42
  }
}
```

三种响应动作：

1. **接受（Accept，`action: "accept"`）**：用户明确批准并提交数据
   * 表单模式：`content` 字段包含符合请求 schema 的提交数据
   * URL 模式：省略 `content` 字段
   * 示例：用户点击「提交」「确定」「确认」等
2. **拒绝（Decline，`action: "decline"`）**：用户明确拒绝请求
   * 通常省略 `content` 字段
   * 示例：用户点击「拒绝」「不接受」「否」等
3. **取消（Cancel，`action: "cancel"`）**：用户未作明确选择而关闭
   * 通常省略 `content` 字段
   * 示例：用户关闭对话框、点击外部、按 Escape、浏览器加载失败等

服务器应恰当处理每种状态：

* **Accept**：处理提交的数据
* **Decline**：处理明确拒绝（例如提供替代方案）
* **Cancel**：处理关闭（例如稍后再次提示）

## 实现考量（Implementation Considerations）

### 有状态性（Statefulness）

借助[多轮往返请求](https://modelcontextprotocol.io/specification/2026-07-28/basic/patterns/mrtr#multi-round-trip-requests)机制，Elicitation 不要求服务器维护关于用户的状态。

不过，若确实存储状态，实现 elicitation 的服务器**必须（MUST）**按[安全最佳实践](https://modelcontextprotocol.io/docs/2026-07-28/tutorials/security/security_best_practices)文档中的指引，将该状态安全地关联到具体用户。具体而言：

* 状态存储**必须（MUST）**防止未授权访问
* 对远程 MCP 服务器，用户标识**必须（MUST）**在可能时从通过 [MCP 授权](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization)获取的凭据派生（例如 `sub` 声明）

> [!NOTE]
>
> 本节示例为非规范性示例，仅用于说明 elicitation 的可能用法。实现者应结合自身特定要求调整这些模式，同时保持安全最佳实践。

### 用于敏感数据的 URL 模式

对于需要与要求敏感信息（凭据、支付信息）的外部 API 交互的服务器，URL 模式提供了一种安全机制，让用户无需向 MCP 客户端暴露即可提供这些信息。

该模式下：

1. 服务器将用户引导至安全网页（通过 HTTPS 提供）
2. 该页面在用户信任的域名上呈现带品牌的表单 UI
3. 用户直接在安全表单中输入敏感凭据
4. 服务器安全存储凭据，并绑定到用户身份
5. 后续 MCP 请求使用这些已存凭据访问 API

该方式确保敏感凭据绝不进入 LLM 上下文、MCP 客户端或任何中间 MCP 服务器，降低通过客户端日志等途径暴露的风险。

### 用于 OAuth 流程的 URL 模式

URL 模式使 MCP 服务器能够充当第三方资源服务器的 OAuth 客户端。由 URL 模式实现的外部 API 授权与 [MCP 授权](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization)相互独立。MCP 服务器**禁止（MUST NOT）**依赖 URL 模式为自己授权用户。

#### 理解两者的区别

* **MCP 授权**：MCP 客户端与 MCP 服务器之间必需的 OAuth 流程（见[授权规范](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization)）
* **外部（第三方）授权**：MCP 服务器与第三方资源服务器之间的可选授权，通过 URL 模式发起

在外部授权中，服务器同时充当：

* 对 MCP 客户端而言的 OAuth 资源服务器
* 对第三方资源服务器而言的 OAuth 客户端

示例场景：

* MCP 客户端连接到 MCP 服务器
* MCP 服务器集成了多种不同的第三方服务
* 当 MCP 客户端调用需要访问第三方服务的工具时，MCP 服务器需要该服务的凭据

关键安全要求：

1. **第三方凭据禁止经过 MCP 客户端**：客户端绝不能看到第三方凭据，以保护安全边界
2. **MCP 服务器禁止把客户端凭据用于第三方服务**：那属于[令牌透传](https://modelcontextprotocol.io/docs/2026-07-28/tutorials/security/security_best_practices#token-passthrough)，是被禁止的
3. **用户必须直接授权 MCP 服务器**：交互发生在 MCP 协议之外，不涉及 MCP 客户端
4. **MCP 服务器负责令牌**：MCP 服务器负责存储与管理通过 URL 模式获取的第三方令牌（换言之，MCP 服务器必须是有状态的）

通过 URL 模式取得的凭据，与 MCP 客户端用来访问 MCP 服务器的凭据是两回事。MCP 服务器**禁止（MUST NOT）**将通过 URL 模式获取的凭据发送给 MCP 客户端。

> [!NOTE]
>
> 更多背景参见安全最佳实践文档的[令牌透传一节](https://modelcontextprotocol.io/docs/2026-07-28/tutorials/security/security_best_practices#token-passthrough)，以理解 MCP 服务器为何不能充当透传代理。

#### 实现模式

通过 URL 模式实现外部授权时：

1. MCP 服务器作为第三方服务的 OAuth 客户端，生成授权 URL
2. MCP 服务器存储内部状态，将 elicitation 请求与用户身份关联（绑定）
3. MCP 服务器向客户端发送 URL 模式 elicitation 请求，附带可启动授权流程的 URL，以及（如需要）编码了 elicitation 请求与用户信息的 `requestState`
4. 用户直接与第三方授权服务器完成 OAuth 流程
5. 第三方授权服务器重定向回 MCP 服务器
6. MCP 服务器安全存储第三方令牌并绑定到用户身份
7. 后续 MCP 请求可利用这些已存令牌访问第三方资源服务器

以下是该模式实现方式的非规范性示例：

```mermaid
sequenceDiagram
    participant User
    participant UserAgent as User Agent (Browser)
    participant 3AS as 3rd Party AS
    participant 3RS as 3rd Party RS
    participant Client as MCP Client
    participant Server as MCP Server

    Client->>Server: tools/call
    Note over Server: Needs 3rd-party authorization for user
    Note over Server: Store state (bind the elicitation request to the user)
    Note over Server: generate requestState that encodes information about the original request and user.
    Server->>Client: InputRequiredResult<br/>(elicitation/create (mode: "url", url: "https://mcp.example.com/connect?..."), requestState)

    Client->>User: Present consent to open URL
    User->>Client: Provide consent
    Client->>UserAgent: Open URL
    UserAgent->>Server: Load connect route

    Note over Server: Confirm: user is logged into MCP Server or MCP AS<br>Confirm: elicitation user matches session user
    Server->>UserAgent: Redirect to third-party authorization endpoint
    UserAgent->>3AS: Load authorize route
    Note over 3AS,User: User interaction (OAuth flow):<br>User consents to scoped MCP Server access
    3AS->>UserAgent: redirect to MCP Server's redirect_uri
    UserAgent->>Server: load redirect_uri page
    Note over Server: Confirm: redirect_uri belongs to MCP Server
    Server->>3AS: Exchange authorization code for  OAuth tokens
    3AS->>Server: Grants tokens
    Note over Server: Bind tokens to MCP user identity
    User->>Client: Retry the original request
    Client->>Server: tools/call (ElicitResults, requestState)
    Note over Server: Retrieve token bound to user identity
    Server->>3RS: Call 3rd-party API
```

该模式在维持清晰安全边界的同时，支持与需要用户授权的第三方服务进行丰富集成。

## 错误处理（Error Handling）

服务器**不应该（SHOULD NOT）**假定 elicitation 请求总会成功，且**必须（MUST）**处理用户拒绝、取消 elicitation 或客户端处理失败的情形。

## 安全考量（Security Considerations）

1. 服务器**必须（MUST）**将 elicitation 请求绑定到客户端与用户身份
2. 客户端**必须（MUST）**清晰指明是哪个服务器在请求信息
3. 客户端**应该（SHOULD）**实现用户审批控制
4. 客户端**应该（SHOULD）**允许用户随时拒绝 elicitation 请求
5. 客户端**应该（SHOULD）**以清楚说明请求什么信息及其原因的方式呈现 elicitation 请求

### 安全 URL 处理（Safe URL Handling）

发起 elicitation 的 MCP 服务器：

1. **禁止（MUST NOT）**在 URL 模式请求发往客户端的 URL 中包含有关最终用户的敏感信息，包括凭据、个人身份信息等。
2. **禁止（MUST NOT）**提供已预认证即可访问受保护资源的 URL，因为恶意客户端可用该 URL 冒充用户。
3. **不应该（SHOULD NOT）**在表单模式 elicitation 请求的任何字段中包含意图可点击的 URL。
4. 非开发环境**应该（SHOULD）**使用 HTTPS URL。

这些服务器要求确保客户端实现对于何时向用户展示 URL 有明确规则，从而可一致地应用下述客户端规则。

实现 URL 模式的 MCP 客户端**必须（MUST）**谨慎处理 URL，防止用户在不知情下点击恶意链接。

处理 URL 模式 elicitation 请求时，MCP 客户端：

1. **禁止（MUST NOT）**自动预取该 URL 或其任何元数据。
2. **禁止（MUST NOT）**未经用户明确同意即打开该 URL。
3. **必须（MUST）**在取得同意前向用户展示完整 URL 以供检查。
4. **必须（MUST）**以安全方式打开服务器提供的 URL，使客户端或 LLM 无法检查其内容或用户输入。例如在 iOS 上，[SFSafariViewController](https://developer.apple.com/documentation/safariservices/sfsafariviewcontroller) 合适，而 [WkWebView](https://developer.apple.com/documentation/webkit/wkwebview) 不合适。
5. **应该（SHOULD）**突出显示 URL 的域名，以缓解子域名欺骗。
6. **应该（SHOULD）**对含糊/可疑 URI（即包含 Punycode 的 URI）给出警告。
7. **不应该（SHOULD NOT）**在 elicitation 请求的任何字段中将 URL 渲染为可点击，URL 模式 elicitation 请求中的 `url` 字段除外（须遵守上述限制）。

### 识别用户（Identifying the User）

服务器**禁止（MUST NOT）**依赖客户端提供的用户标识而不加服务器校验，因为它可以伪造。

相反，服务器**应该（SHOULD）**遵循[安全最佳实践](https://modelcontextprotocol.io/docs/2026-07-28/tutorials/security/security_best_practices.md)。

非规范性示例：

* 错误：把用户输入如 "I am joe@example.com" 当作权威身份
* 正确：依赖[授权](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization)来识别用户

### 表单模式安全（Form Mode Security）

1. 服务器**禁止（MUST NOT）**通过表单模式请求敏感信息（密码、API 密钥等）
2. 客户端**应该（SHOULD）**对照提供的 schema 校验所有响应
3. 服务器**应该（SHOULD）**校验收到的数据与请求的 schema 相符

#### 钓鱼（Phishing）

URL 模式 elicitation 返回一个 URL，攻击者可利用它发送给受害者。MCP 服务器**必须（MUST）**在接受信息前验证打开该 URL 的用户身份。

通常通过利用 [MCP 授权服务器](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization)在浏览器中借助会话 cookie 或等价机制识别用户来完成。

例如，URL 模式 elicitation 可用于执行服务器充当另一资源服务器 OAuth 客户端的流程。若无适当缓解，可能发生如下钓鱼攻击：

1. 恶意用户（Alice）连接到一台良性服务器并触发 elicitation 请求
2. 良性服务器以第三方授权服务器 OAuth 客户端身份生成授权 URL
3. Alice 的客户端显示该 URL 并请求同意
4. Alice 不点击链接，而是诱骗同一良性服务器的受害用户（Bob）点击它
5. Bob 打开链接并完成授权，以为自己是在授权自己与良性服务器的连接
6. 良性服务器收到第三方授权服务器的回调/重定向，误以为是 Alice 的请求
7. 第三方服务器的令牌被绑定到 Alice 的会话与身份，而非 Bob 的，导致账户接管

为阻止该攻击，服务器**必须（MUST）**确保发起 elicitation 请求的用户（通过 MCP 客户端访问服务器的最终用户）与完成授权流程的是同一用户。

有多种方式可实现，最佳方式取决于具体实现。

作为常见的非规范性示例，考虑 MCP 服务器可通过 Web 访问并希望执行第三方授权码流程的情形。为防止钓鱼攻击，服务器会创建一个指向 `https://mcp.example.com/connect?...` 的 URL 模式 elicitation，而非直接指向第三方授权端点。
这个「连接 URL」必须确保打开页面的人与 elicitation 所针对的是同一用户。例如，它会检查用户是否持有有效会话 cookie，且该会话 cookie 属于使用 MCP 客户端生成该 URL 模式 elicitation 的同一用户。可以通过比较 MCP 服务器授权服务器给出的权威主体（`sub` 声明）与会话 cookie 中的主体来实现。
一旦该页面确认是同一用户，即可将用户送往第三方授权服务器 `https://example.com/authorize?...` 完成常规 OAuth 流程。

在其他情形下，服务器可能无法通过 Web 访问，也可能无法使用会话 cookie 识别用户。此时服务器必须使用其他机制来确认打开 elicitation URL 的用户与生成该 elicitation 的用户是同一人。

在所有实现中，服务器**必须（MUST）**确保判定用户身份的机制能够抵御攻击者篡改 elicitation URL 的攻击。

---

## 🤖 AI 总结

**一句话结论**：Elicitation 把「服务器向用户要信息」安全地纳入无状态 MRTR 框架，两种模式的信任边界完全不同，混淆使用会直接引入钓鱼或凭据泄露风险。

1. **协议承载**：通过 `InputRequiredResult.inputRequests` 中的 `elicitation/create` 发起，客户端重试时在 `inputResponses` 回传；`accept` / `decline` / `cancel` 三动作明确区分显式拒绝与直接关闭。
2. **表单模式**：`requestedSchema` 只允许顶层基本类型与单/多选枚举，禁止嵌套对象与任意数组；严禁用于索要密码、令牌等凭据。
3. **URL 模式**：客户端不得预取 URL，须展示完整 URL 并以安全浏览器打开；服务器必须核实打开 URL 的人就是发起请求的同一人，以防钓鱼与账户接管。
4. **第三方 OAuth 实现**：URL 模式可承载带外授权流程，但仍需结合受众绑定与 `iss` 校验，避免把授权码导向攻击者。

---

📖 [[00-导航目录|返回导航目录]] ｜ ⬅️ 上一篇 [[08-授权-概述]] ｜ ｜ 下一篇 [[10-服务端-Discover]] ➡️
