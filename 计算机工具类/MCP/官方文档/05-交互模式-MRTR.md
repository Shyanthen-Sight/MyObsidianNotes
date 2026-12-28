---
title: 05 交互模式：多轮往返请求（MRTR）
tags: [MCP, 官方文档, 完整翻译, 核心]
source: https://modelcontextprotocol.io/specification/2026-07-28
spec_version: 2026-07-28
translated: 2026-12-28
---

# 05 交互模式：多轮往返请求（MRTR）

> [!quote] 一句话核心
> MRTR 把「服务器反向发请求」改写为「服务器返回 `resultType: "input_required"` 中间结果 + 客户端用**新 JSON-RPC ID** 重试」，安全性全部落在不可信的 `requestState` 上。

📖 [[00-导航目录|返回导航目录]] ｜ ⬅️ 上一篇 [[04-版本控制]] ｜ ｜ 下一篇 [[06-交互模式-订阅]] ➡️

---

## 🧠 本篇知识树

```mermaid
mindmap
  root((MRTR))
    工作流
      InputRequiredResult
      inputRequests
      inputResponses
      新 JSON-RPC ID 重试
    适用方法
      prompts/get
      resources/read
      tools/call
    requestState 安全
      AEAD HMAC 完整性
      短 TTL 与主体绑定
      原始请求摘要防重放
      至多消费一次另行保证
    错误处理
      参数错误 vs 协议错误
```

---

## 📄 官方原文完整翻译

> [!quote] 原文出处
> https://modelcontextprotocol.io/specification/2026-07-28/basic/patterns/mrtr

---

> [!NOTE]
>
> 多轮往返请求（MRTR）是在本版 MCP 规范中引入的。它取代了此前发送服务器发起请求的做法。服务器**必须（MUST）**使用 MRTR 模式发送服务器到客户端的请求（如 `roots/list`、`sampling/createMessage` 或 `elicitation/create`）。此前服务器发起请求的模式不再受支持。这是一项破坏性变更（breaking change）。

> [!NOTE]
>
> 为简洁起见，本页的请求示例省略了 `_meta` 请求元数据（`io.modelcontextprotocol/protocolVersion`、`io.modelcontextprotocol/clientInfo` 与 `io.modelcontextprotocol/clientCapabilities`）。每条请求**必须（MUST）**包含必需的 `_meta` 字段；参见 [`_meta`](https://modelcontextprotocol.io/specification/2026-07-28/basic#_meta)（[[03-基础协议]]）。

## 多轮往返请求

模型上下文协议（MCP）定义了若干方式，让服务器在处理客户端请求期间向用户索取额外信息（如 `roots/list`、`sampling/createMessage` 或 `elicitation/create`）。**多轮往返请求**模式为处理这些「服务器侧需求」提供了标准化方式，无需在服务器实例之间共享存储层，也无需有状态负载均衡。

高层流程如下：

1. 客户端向服务器发送初始请求，附带执行操作所需的参数。
2. 服务器判定需要额外信息才能满足该请求，于是答复请求更多信息。
3. 客户端从用户或其他来源收集所请求的信息，然后携带所请求的附加信息重试原始请求。
4. 服务器判定已有足够信息完成操作，以最终结果答复。

```mermaid
sequenceDiagram
    participant C as Client
    participant S as Server
    C->>S: client request (id: 1, request params)
    note over S: Server needs more info <br/> to process request.
    S-->>C: Request for additional input.

    note over C: Client gathers input and <br/> retries initial request.
    C->>S: client request (id: 2, request params, requested input)
    note over S: Server has enough information <br/> to complete the request.
    S-->>C: Result (id: 2, result)
```

### 核心类型（Core Types）

该流程在 MCP 中使用以下类型实现。

#### InputRequests

[`InputRequests`](https://modelcontextprotocol.io/specification/2026-07-28/schema#inputrequests) 对象是服务器到客户端请求的映射。键为服务器分配的字符串标识符；值为请求对象（例如 [`ElicitRequest`](https://modelcontextprotocol.io/specification/2026-07-28/schema#elicitrequest)、[`CreateMessageRequest`](https://modelcontextprotocol.io/specification/2026-07-28/schema#createmessagerequest) 或 [`ListRootsRequest`](https://modelcontextprotocol.io/specification/2026-07-28/schema#listrootsrequest)）。

```json
{
  "github_login": {
    "method": "elicitation/create",
    "params": {
      "mode": "form",
      "message": "Please provide your GitHub username",
      "requestedSchema": {
        "type": "object",
        "properties": {
          "name": { "type": "string" }
        },
        "required": ["name"]
      }
    }
  },
  "capital_of_france": {
    "method": "sampling/createMessage",
    "params": {
      "messages": [
        {
          "role": "user",
          "content": {
            "type": "text",
            "text": "What is the capital of France?"
          }
        }
      ],
      "systemPrompt": "You are a helpful assistant.",
      "maxTokens": 100
    }
  }
}
```

#### InputResponses

[`InputResponses`](https://modelcontextprotocol.io/specification/2026-07-28/schema#inputresponses) 对象是客户端对服务器请求的响应映射。键与 `InputRequests` 映射中的键对应；值为客户端针对每条请求的结果（例如 [`ElicitResult`](https://modelcontextprotocol.io/specification/2026-07-28/schema#elicitresult)、[`CreateMessageResult`](https://modelcontextprotocol.io/specification/2026-07-28/schema#createmessageresult) 或 [`ListRootsResult`](https://modelcontextprotocol.io/specification/2026-07-28/schema#listrootsresult)）。

```json
{
  "github_login": {
    "action": "accept",
    "content": {
      "name": "octocat"
    }
  },
  "capital_of_france": {
    "role": "assistant",
    "content": {
      "type": "text",
      "text": "The capital of France is Paris."
    },
    "model": "claude-3-sonnet-20240307",
    "stopReason": "endTurn"
  }
}
```

#### InputRequiredResult

[`InputRequiredResult`](https://modelcontextprotocol.io/specification/2026-07-28/schema#inputrequiredresult) 是一种 [`Result`](https://modelcontextprotocol.io/specification/2026-07-28/basic#responses)，表明在完成请求之前需要额外输入。

* `inputRequests` *（可选）*：一个 [`InputRequests`](https://modelcontextprotocol.io/specification/2026-07-28/schema#inputrequests) 映射，包含客户端必须满足的服务器发起请求。
* `requestState` *（可选）*：仅对服务器有意义的不透明字符串。客户端**禁止（MUST NOT）**检查、解析、修改其内容，也**禁止（MUST NOT）**对其内容作任何假设。

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "result": {
    "resultType": "input_required",
    "inputRequests": {
      // Elicitation request.
      "github_login": {
        "method": "elicitation/create",
        "params": {
          "mode": "form",
          "message": "Please provide your GitHub username",
          "requestedSchema": {
            "type": "object",
            "properties": {
              "name": { "type": "string" }
            },
            "required": ["name"]
          }
        }
      },
      // Sampling request.
      "capital_of_france": {
        "method": "sampling/createMessage",
        "params": {
          "messages": [
            {
              "role": "user",
              "content": {
                "type": "text",
                "text": "What is the capital of France?"
              }
            }
          ],
          "modelPreferences": {
            "hints": [{ "name": "claude-3-sonnet" }],
            "intelligencePriority": 0.8,
            "speedPriority": 0.5
          },
          "systemPrompt": "You are a helpful assistant.",
          "maxTokens": 100
        }
      }
    },
    "requestState": "AEAD-protected blob"
  }
}
```

### 受支持的请求（Supported Requests）

服务器**可以（MAY）**在以下客户端请求上返回 `InputRequiredResult` 响应：

| 客户端请求 | 是否支持 InputRequiredResult |
| :--- | :--- |
| [`prompts/get`](https://modelcontextprotocol.io/specification/2026-07-28/server/prompts#getting-a-prompt)（[[11-服务端-Tools]]） | 是 |
| [`resources/read`](https://modelcontextprotocol.io/specification/2026-07-28/server/resources#reading-resources)（[[11-服务端-Tools]]） | 是 |
| [`tools/call`](https://modelcontextprotocol.io/specification/2026-07-28/server/tools#calling-tools)（[[11-服务端-Tools]]） | 是 |

服务器**禁止（MUST NOT）**在任何其他客户端请求上发送 `InputRequiredResult` 响应。

### 基本工作流（Basic Workflow）

基本工作流描述服务器如何作为客户端—服务器请求的一部分向客户端索取额外输入。此处以 `tools/call` 为例，但同样的模式适用于上表列出的任何受支持请求。

值得注意的是，它让服务器无需维护任何服务器端状态即可请求额外信息。服务器将任何所需上下文编码进 `requestState` 字段，客户端在重试时原样回传。

```mermaid
sequenceDiagram
    participant U as User
    participant C as Client
    participant S as Server
    C->>S: tools/call (id: 1)
    note over S: Server needs more info via Elicitation
    S-->>C: InputRequiredResult (id: 1, ElicitRequest, requestState)
    note over C,S: Initial Request Terminated

    C->>U: Prompts user for input
    U-->>C: Provides responses

    note over C: Client retries tool call <br/> with inputResponses and requestState
    C->>S: tools/call (id: 2, ElicitResult, requestState)
    note over S: Server reconstitutes state<br/>Completes execution
    S-->>C: Result (id: 2, CallToolResult)
```

注意每一步中的请求都是完全独立的：处理重试的服务器不需要重试请求中直接包含的信息之外的任何信息。

#### 服务器要求（基本工作流）

1. 服务器**可以（MAY）**对任何[受支持的客户端请求](#受支持的请求supported-requests)以 `InputRequiredResult` 作答。
2. `InputRequiredResult` **可以（MAY）**包含 `inputRequests` 字段。
   * `inputRequests` 的键为服务器分配的标识符，**必须（MUST）**在该请求的范围内唯一。
   * `inputRequests` 的值为请求对象，**必须（MUST）**为 [`ElicitRequest`](https://modelcontextprotocol.io/specification/2026-07-28/schema#elicitrequest)、[`CreateMessageRequest`](https://modelcontextprotocol.io/specification/2026-07-28/schema#createmessagerequest) 或 [`ListRootsRequest`](https://modelcontextprotocol.io/specification/2026-07-28/schema#listrootsrequest) 之一。
3. `InputRequiredResult` **可以（MAY）**包含 `requestState` 字段。若指定，该字段是仅对服务器有意义的不透明字符串。服务器可自由选择任意状态编码格式（例如 base64 编码的 JSON、加密 JWT、序列化二进制）。
4. 若客户端请求包含 `requestState` 字段，服务器**必须（MUST）**将 `requestState` 视为攻击者可控的输入。若 `requestState` 影响授权、资源访问或业务逻辑，服务器**必须（MUST）**保护其完整性（例如 HMAC 或 AEAD），且**必须（MUST）**拒绝校验失败的状态。仅当篡改最多只能导致请求失败、不会造成更坏后果时，才**可以（MAY）**省略完整性保护。
5. 为防止重放，服务器**应该（SHOULD）**在受完整性保护的 `requestState` 载荷内包含并在收到时逐项验证：
   * 已认证的主体，拒绝由不同主体提交的状态。
   * 较短的过期时间（TTL），拒绝过期后提交的状态；
   * 原始请求的标识符，例如方法名及其关键参数的摘要，拒绝在不匹配请求上提交的状态。
     > [!WARNING]
     >
     > 注意，这些措施限定了重放窗口并阻止跨用户与跨请求复用，但本身并不保证单次使用。对于给定 `requestState` 至多只能消费一次（例如一次性兑换）的服务器，**必须（MUST）**在服务器端强制执行该不变量。
6. 服务器**必须（MUST）**在每个 `InputRequiredResult` 响应中至少包含 `inputRequests` 或 `requestState` 之一。
7. 服务器**禁止（MUST NOT）**发送客户端未在其能力中声明支持的 `inputRequests`。例如，若客户端未声明支持 `elicitation`，服务器**禁止（MUST NOT）**在 `inputRequests` 字段中包含任何 `elicitation/create` 请求。
8. 服务器**禁止（MUST NOT）**假定客户端一定会满足 `inputRequests` 或重试原始请求。若希望反复提示用户直到获得完成请求所需的信息，服务器**可以（MAY）**在同一请求的多次尝试中均返回 `InputRequiredResult`。

#### 客户端要求（基本工作流）

1. 若客户端收到包含 `inputRequests` 字段的 `InputRequiredResult`，客户端**必须（MUST）**在重试原始请求前构造所请求的输入。若 `InputRequiredResult` *不*包含 `inputRequests` 字段，客户端**可以（MAY）**立即重试原始请求。
2. 若 `InputRequiredResult` 包含 `requestState` 字段，客户端在重试原始请求时**必须（MUST）**原样回传该字段的精确值。客户端**禁止（MUST NOT）**检查、解析、修改 `requestState` 的内容或对其作任何假设。若 `InputRequiredResult` 不含 `requestState` 字段，客户端在重试中**禁止（MUST NOT）**包含该字段。
3. 初始请求与重试之间的 JSON-RPC `id` **必须（MUST）**不同，因为它们是相互独立的请求。
4. `inputRequests` 与 `requestState` 字段只影响客户端对原始请求的重试。它们**禁止（MUST NOT）**用于客户端可能并行发送的任何其他请求。

### 错误处理（Error Handling）

服务器**应该（SHOULD）**校验客户端提供的数据是合法的 `InputResponses` 对象且其中信息可正确解析。协议错误（格式错误的 JSON、无效 schema、服务器内部错误）**应该（SHOULD）**返回带适当错误码与消息的 JSON-RPC 错误响应。

若 `InputResponses` 对象中提供了额外的、非预期参数，服务器**应该（SHOULD）**忽略任何它不认识或不需要的信息。

若客户端未能发送前一次 `InputRequests` 中要求的全部信息，且缺失信息是服务器处理请求所必需的，服务器**应该（SHOULD）**返回一个新的 `InputRequiredResult` 再次请求缺失信息，而不是返回错误。

### 安全考量（Security Considerations）

由于 `requestState` 需经过客户端传递，恶意或被攻陷的客户端可能尝试修改它以改变服务器行为、绕过授权检查或破坏服务器逻辑。服务器**必须（MUST）**按上文[服务器要求](#服务器要求基本工作流)所述校验请求状态。

---

## 🤖 AI 总结

**一句话结论**：MRTR 是 `2026-07-28` 替代服务器发起请求的核心机制，本质是一次「中间结果 + 新 ID 重试」，服务端无状态的前提是把状态安全地打包进 `requestState`。

1. **流程**：服务器在响应中返回 `resultType: "input_required"`、`inputRequests` 与 `requestState`；客户端收集输入后以**新的 JSON-RPC ID** 重发同一方法并附 `inputResponses` + `requestState`。
2. **适用范围**：仅 `prompts/get`、`resources/read`、`tools/call` 三个方法可使用；旧的服务器主动请求模式不再受支持，属破坏性变更。
3. **`requestState` 四原则**：视为不可信输入；用 AEAD/HMAC 保护完整性；内嵌主体、短 TTL 与原始请求摘要防重放；「至多消费一次」需服务端另行保证。
4. **错误处置**：缺失信息是处理所必需时应再次返回 `InputRequiredResult` 请求补齐，而非直接报错；格式错误等才返回 JSON-RPC 错误。

---

📖 [[00-导航目录|返回导航目录]] ｜ ⬅️ 上一篇 [[04-版本控制]] ｜ ｜ 下一篇 [[06-交互模式-订阅]] ➡️
