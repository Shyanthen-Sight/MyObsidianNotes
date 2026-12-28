---
title: 20 客户端特性：Sampling（已废弃）
tags: [MCP, 官方文档, 规范翻译]
source: https://modelcontextprotocol.io/specification/2026-07-28/client/sampling
spec_version: 2026-07-28
translated: 2026-12-28
---

# Sampling

> [!quote] 原文出处
> https://modelcontextprotocol.io/specification/2026-07-28/client/sampling

⬅️ [[19-客户端-Roots]] ｜ 🏠 [[00-导航与整体分析]] ｜ [[21-客户端-Elicitation]] ➡️

---

> [!WARNING]
>
> **已废弃**：Sampling 特性自协议版本 `2026-07-28` 起已废弃（[SEP-2577](https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2577)）。依据[特性生命周期策略](https://modelcontextprotocol.io/community/feature-lifecycle.md)，它在该修订版发布后至少保留十二个月后才具备移除资格。新实现**不应该（SHOULD NOT）**采用它；现有实现**应该（SHOULD）**迁移为直接与 LLM 提供商 API 集成。参见[[03-废弃特性]]。

模型上下文协议（MCP）提供标准化方式，让服务器通过客户端向语言模型请求 LLM 采样（「补全」或「生成」）。该流程让客户端保持对模型访问、选择与权限的控制，同时使服务器能够利用 AI 能力——服务器无需 API 密钥。服务器可请求文本、音频或图像交互，并可选择在提示中包含来自 MCP 服务器的上下文。

## 用户交互模型（User Interaction Model）

MCP 中的 Sampling 允许服务器实现智能体行为，使 LLM 调用能够*嵌套*在其他 MCP 服务器特性内部。

实现可自由通过适合自身需求的任何界面模式暴露 sampling——协议本身不强制任何特定用户交互模型。

> [!WARNING]
>
> 出于信任、安全与防护考虑，始终**应该（SHOULD）**有人类在环（human in the loop），且有权拒绝采样请求。
>
> 应用**应该（SHOULD）**：
>
> * 提供直观易用的界面以便审查采样请求
> * 允许用户发送前查看与编辑提示
> * 在交付前展示生成的回复以供审查

## Sampling 中的工具（Tools in Sampling）

服务器可通过在采样请求中提供 `tools` 数组与可选的 `toolChoice` 配置，请求客户端的 LLM 在采样期间使用工具。`tools` 数组中的工具定义作用域仅限该采样请求——无需与已注册工具对应。这使服务器能够实现智能体行为：LLM 可调用专门指定的工具、接收结果并继续对话——全部在单次采样请求流程内完成。

客户端**必须（MUST）**通过 `sampling.tools` 能力声明支持工具使用，才能接收带工具的采样请求。服务器**禁止（MUST NOT）**向未通过 `sampling.tools` 声明支持工具使用的客户端发送带工具的采样请求。

## 能力（Capabilities）

支持 sampling 的客户端**必须（MUST）**在每条请求的 `_meta.io.modelcontextprotocol/clientCapabilities` 中声明 `sampling` 能力：

**基础采样：**

```json
{
  "_meta": {
    "io.modelcontextprotocol/clientCapabilities": {
      "sampling": {}
    }
  }
}
```

**支持工具使用：**

```json
{
  "_meta": {
    "io.modelcontextprotocol/clientCapabilities": {
      "sampling": {
        "tools": {}
      }
    }
  }
}
```

**支持上下文包含（已废弃）：**

```json
{
  "_meta": {
    "io.modelcontextprotocol/clientCapabilities": {
      "sampling": {
        "context": {}
      }
    }
  }
}
```

> [!NOTE]
>
> `includeContext` 参数值 `"thisServer"` 与 `"allServers"` 依据[特性生命周期策略](https://modelcontextprotocol.io/community/feature-lifecycle.md#deprecating-a-feature)已废弃（[SEP-2596](https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2596)）；它们最迟将随 Sampling 特性一同移除。服务器**应该（SHOULD）**避免使用这些值（例如直接省略 `includeContext`，其默认值为 `"none"`），且除非客户端声明 `sampling.context` 能力，否则**不应该（SHOULD NOT）**使用。参见[[03-废弃特性]]。

## 协议消息（Protocol Messages）

### 创建消息（Creating Messages）

为了在处理客户端请求期间请求语言模型生成，服务器发送包含 `sampling/createMessage` 请求的 `InputRequiredResult`：

**输入请求（在 [`InputRequiredResult.inputRequests`](https://modelcontextprotocol.io/specification/2026-07-28/basic/patterns/mrtr#inputrequests) 内传递）：**

```json
{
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
      "hints": [
        {
          "name": "claude-3-sonnet"
        }
      ],
      "costPriority": 0.3,
      "intelligencePriority": 0.8,
      "speedPriority": 0.5
    },
    "temperature": 0.1,
    "systemPrompt": "You are a helpful assistant.",
    "maxTokens": 100
  }
}
```

**客户端结果（在重试请求的 `inputResponses` 内返回）：**

```json
{
  "role": "assistant",
  "content": {
    "type": "text",
    "text": "The capital of France is Paris."
  },
  "model": "claude-3-sonnet-20240307",
  "stopReason": "endTurn"
}
```

### 带工具的采样（Sampling with Tools）

下图展示带工具采样的完整流程，包括多轮工具循环：

```mermaid
sequenceDiagram
    participant Server
    participant Client
    participant User
    participant LLM

    Client->>Server: tools/call(id:1)
    note right of Server: Server needs more info
    Server->>Client: InputRequiredResult(<br/>sampling/createMessage<br/>(messages + tools))

    Note over Client,User: Human-in-the-loop review
    Client->>User: Present request for approval
    User-->>Client: Approve/modify

    Client->>LLM: Forward request with tools
    LLM-->>Client: Response with tool_use<br/>(stopReason: "toolUse")

    Client->>User: Present tool calls for review
    User-->>Client: Approve tool calls
    Client-->>Server: tools/call(id:2, Return tool_use response)

    Note over Server: Execute tool(s)
    Server->>Server: Run get_weather("Paris")<br/>Run get_weather("London")

    Note over Server,Client: Continue with tool results
    Server->>Client: InputRequiredResult(<br/>sampling/createMessage<br/>(history + tool_results + tools))

    Client->>User: Present continuation
    User-->>Client: Approve

    Client->>LLM: Forward with tool results
    LLM-->>Client: Final text response<br/>(stopReason: "endTurn")

    Client->>User: Present response
    User-->>Client: Approve
    Client-->>Server: tools/call(id:3, Return final response)

    Note over Server: Server processes result<br/>(may continue conversation...)
```

如需请求带工具使用能力的 LLM 生成，服务器在请求中包含 `tools` 与可选 `toolChoice`：

**输入请求（服务器 → 客户端，在 `InputRequiredResult.inputRequests` 内传递）：**

```json
{
  "method": "sampling/createMessage",
  "params": {
    "messages": [
      {
        "role": "user",
        "content": {
          "type": "text",
          "text": "What's the weather like in Paris and London?"
        }
      }
    ],
    "tools": [
      {
        "name": "get_weather",
        "description": "Get current weather for a city",
        "inputSchema": {
          "type": "object",
          "properties": {
            "city": {
              "type": "string",
              "description": "City name"
            }
          },
          "required": ["city"]
        }
      }
    ],
    "toolChoice": {
      "mode": "auto"
    },
    "maxTokens": 1000
  }
}
```

**客户端结果（客户端 → 服务器，在重试请求的 `inputResponses` 内返回）：**

```json
{
  "role": "assistant",
  "content": [
    {
      "type": "tool_use",
      "id": "call_abc123",
      "name": "get_weather",
      "input": {
        "city": "Paris"
      }
    },
    {
      "type": "tool_use",
      "id": "call_def456",
      "name": "get_weather",
      "input": {
        "city": "London"
      }
    }
  ],
  "model": "claude-3-sonnet-20240307",
  "stopReason": "toolUse"
}
```

### 多轮工具循环（Multi-turn Tool Loop）

收到来自 LLM 的工具使用请求后，服务器通常：

1. 执行所请求的工具调用。
2. 发送附带工具结果的新采样请求
3. 接收 LLM 的响应（可能包含新的工具调用）
4. 按需重复（服务器可设置最大迭代次数上限，例如在最后一轮传 `toolChoice: {mode: "none"}` 以强制产生最终结果）

**附带工具结果的后续输入请求（服务器 → 客户端，在 `InputRequiredResult.inputRequests` 内传递）：**

```json
{
  "method": "sampling/createMessage",
  "params": {
    "messages": [
      {
        "role": "user",
        "content": {
          "type": "text",
          "text": "What's the weather like in Paris and London?"
        }
      },
      {
        "role": "assistant",
        "content": [
          {
            "type": "tool_use",
            "id": "call_abc123",
            "name": "get_weather",
            "input": { "city": "Paris" }
          },
          {
            "type": "tool_use",
            "id": "call_def456",
            "name": "get_weather",
            "input": { "city": "London" }
          }
        ]
      },
      {
        "role": "user",
        "content": [
          {
            "type": "tool_result",
            "toolUseId": "call_abc123",
            "content": [
              {
                "type": "text",
                "text": "Weather in Paris: 18°C, partly cloudy"
              }
            ]
          },
          {
            "type": "tool_result",
            "toolUseId": "call_def456",
            "content": [
              {
                "type": "text",
                "text": "Weather in London: 15°C, rainy"
              }
            ]
          }
        ]
      }
    ],
    "tools": [
      {
        "name": "get_weather",
        "description": "Get current weather for a city",
        "inputSchema": {
          "type": "object",
          "properties": {
            "city": { "type": "string" }
          },
          "required": ["city"]
        }
      }
    ],
    "maxTokens": 1000
  }
}
```

**最终客户端结果（客户端 → 服务器，在重试请求的 `inputResponses` 内返回）：**

```json
{
  "role": "assistant",
  "content": {
    "type": "text",
    "text": "Based on the current weather data:\n\n- **Paris**: 18°C and partly cloudy - quite pleasant!\n- **London**: 15°C and rainy - you'll want an umbrella.\n\nParis has slightly warmer and drier conditions today."
  },
  "model": "claude-3-sonnet-20240307",
  "stopReason": "endTurn"
}
```

## 消息内容约束（Message Content Constraints）

### 工具结果消息（Tool Result Messages）

当用户消息包含工具结果（`type: "tool_result"`）时，它**必须（MUST）**只包含工具结果。不允许在同一条消息中把工具结果与其他内容类型（text、image、audio）混用。

该约束确保与为工具结果使用专用角色的提供商 API 兼容（例如 OpenAI 的 `"tool"` 角色、Gemini 的 `"function"` 角色）。

**合法——单个工具结果：**

```json
{
  "role": "user",
  "content": {
    "type": "tool_result",
    "toolUseId": "call_123",
    "content": [{ "type": "text", "text": "Result data" }]
  }
}
```

**合法——多个工具结果：**

```json
{
  "role": "user",
  "content": [
    {
      "type": "tool_result",
      "toolUseId": "call_123",
      "content": [{ "type": "text", "text": "Result 1" }]
    },
    {
      "type": "tool_result",
      "toolUseId": "call_456",
      "content": [{ "type": "text", "text": "Result 2" }]
    }
  ]
}
```

**非法——混合内容：**

```json
{
  "role": "user",
  "content": [
    {
      "type": "text",
      "text": "Here are the results:"
    },
    {
      "type": "tool_result",
      "toolUseId": "call_123",
      "content": [{ "type": "text", "text": "Result data" }]
    }
  ]
}
```

### 工具使用与结果的配对平衡（Tool Use and Result Balance）

在采样中使用工具时，每条包含 `ToolUseContent` 块的助手消息**必须（MUST）**紧随一条完全由 `ToolResultContent` 块组成的用户消息，且在出现任何其他消息之前，每个工具使用（例如 `id: $id`）都要有对应的工具结果（`toolUseId: $id`）相匹配。

该要求确保：

* 工具调用在对话继续前总是已解决
* 提供商 API 可并发处理多个工具调用并并行获取结果
* 对话保持一致的请求—响应模式

**合法序列示例：**

1. 用户消息："What's the weather like in Paris and London?"
2. 助手消息：`ToolUseContent`（`id: "call_abc123", name: "get_weather", input: {city: "Paris"}`）+ `ToolUseContent`（`id: "call_def456", name: "get_weather", input: {city: "London"}`）
3. 用户消息：`ToolResultContent`（`toolUseId: "call_abc123", content: "18°C, partly cloudy"`）+ `ToolResultContent`（`toolUseId: "call_def456", content: "15°C, rainy"`）
4. 助手消息：比较两城天气的文本回复

**非法序列——缺失工具结果：**

1. 用户消息："What's the weather like in Paris and London?"
2. 助手消息：`ToolUseContent`（`id: "call_abc123"`）+ `ToolUseContent`（`id: "call_def456"`）
3. 用户消息：`ToolResultContent`（`toolUseId: "call_abc123"`，← 缺少 `call_def456` 的结果）
4. 助手消息：文本回复（非法——并非所有工具调用都已解决）

## 跨 API 兼容性（Cross-API Compatibility）

采样规范设计为可跨多个 LLM 提供商 API（Claude、OpenAI、Gemini 等）工作。兼容性的关键设计决策：

### 消息角色（Message Roles）

MCP 使用两个角色："user" 与 "assistant"。

工具使用请求在 `CreateMessageResult` 中以 "assistant" 角色发送。
工具结果以 "user" 角色在消息中发回。
含工具结果的消息不得包含其他类型内容。

### Tool Choice 模式（Tool Choice Modes）

`CreateMessageRequest.params.toolChoice` 控制模型使用工具的能力：

* `{mode: "auto"}`：模型自行决定是否使用工具（默认）
* `{mode: "required"}`：模型**必须（MUST）**在完成前至少使用一个工具
* `{mode: "none"}`：模型**禁止（MUST NOT）**使用任何工具

### 并行工具使用（Parallel Tool Use）

MCP 允许模型并行发出多个工具使用请求（返回 `ToolUseContent` 数组）。所有主流提供商 API 均支持：

* **Claude**：原生支持并行工具使用
* **OpenAI**：支持并行工具调用（可用 `parallel_tool_calls: false` 禁用）
* **Gemini**：原生支持并行函数调用

封装支持禁用并行工具使用的提供商的实现，可以将此作为扩展暴露，但它不属于核心 MCP 规范。

## 消息流（Message Flow）

```mermaid
sequenceDiagram
    participant Server
    participant Client
    participant User
    participant LLM

    Client->>Server: tools/call(id:1)
    note right of Server: Server needs more info
    Server->>Client: InputRequiredResult(<br/>sampling/createMessage<br/>(messages + tools))

    Note over Client,User: Human-in-the-loop review
    Client->>User: Present request for approval
    User-->>Client: Review and approve/modify

    Note over Client,LLM: Model interaction
    Client->>LLM: Forward approved request
    LLM-->>Client: Return generation

    Note over Client,User: Response review
    Client->>User: Present response for approval
    User-->>Client: Review and approve/modify

    Note over Server,Client: Replay Request with approved response
    Client-->>Server: tools/call(id:2, Return approved response)
```

## 数据类型（Data Types）

### 消息（Messages）

采样消息**必须（MUST）**包含取值为 `"user"` 或 `"assistant"` 的 `role` 字段，以及表示消息数据的 `content` 字段。

采样请求中的消息列表**不应该（SHOULD NOT）**在彼此独立的请求之间保留。

`content` 字段包含单个内容块或内容块数组，每个块为以下类型之一，并受[消息内容约束](#消息内容约束message-content-constraints)限制：

#### 文本内容（Text Content）

```json
{
  "type": "text",
  "text": "The message content"
}
```

#### 图像内容（Image Content）

```json
{
  "type": "image",
  "data": "base64-encoded-image-data",
  "mimeType": "image/jpeg"
}
```

#### 音频内容（Audio Content）

```json
{
  "type": "audio",
  "data": "base64-encoded-audio-data",
  "mimeType": "audio/wav"
}
```

#### 工具使用内容（Tool Use Content）

```json
{
  "type": "tool_use",
  "id": "call_abc123",
  "name": "get_weather",
  "input": { "city": "Paris" }
}
```

#### 工具结果内容（Tool Result Content）

```json
{
  "type": "tool_result",
  "toolUseId": "call_abc123",
  "content": [
    {
      "type": "text",
      "text": "Weather in Paris: 18°C, partly cloudy"
    }
  ]
}
```

### 模型偏好（Model Preferences）

MCP 中的模型选择需要谨慎抽象，因为服务器与客户端可能使用不同 AI 提供商、拥有不同模型产品。服务器不能简单地按名称请求某个具体模型，因为客户端可能无法访问该确切模型，或可能更愿意使用另一提供商的等价模型。

为此，MCP 实现了一套结合抽象能力优先级与可选模型提示的偏好系统：

#### 能力优先级（Capability Priorities）

服务器通过三个归一化优先级值（0–1）表达需求：

* `costPriority`：降低成本有多重要？值越高越偏好便宜模型。
* `speedPriority`：低延迟有多重要？值越高越偏好快速模型。
* `intelligencePriority`：高级能力有多重要？值越高越偏好更强模型。

#### 模型提示（Model Hints）

优先级用于按特征选模型，而 `hints` 允许服务器建议具体模型或模型家族：

* 提示被视为可灵活匹配模型名的子串
* 多个提示按偏好顺序评估
* 客户端**可以（MAY）**将提示映射到不同提供商的等价模型
* 提示仅为建议——最终模型选择由客户端决定

例如：

```json
{
  "hints": [
    { "name": "claude-3-sonnet" }, // Prefer Sonnet-class models
    { "name": "claude" } // Fall back to any Claude model
  ],
  "costPriority": 0.3, // Cost is less important
  "speedPriority": 0.8, // Speed is very important
  "intelligencePriority": 0.5 // Moderate capability needs
}
```

客户端处理这些偏好，从可用选项中选择合适的模型。例如，若客户端无法访问 Claude 模型但有 Gemini，可能会基于相似能力将 sonnet 提示映射到 `gemini-1.5-pro`。

### 系统提示（System Prompt）

可选的 `systemPrompt` 字段允许服务器请求特定系统提示。客户端**可以（MAY）**修改或忽略该字段，而无需通知服务器。

### 上下文包含（Context Inclusion）

`includeContext` 参数请求客户端在提示中附加上下文信息：

* `"none"`：无附加上下文。
* `"thisServer"`：包含来自发起请求的服务器的上下文。
* `"allServers"`：包含来自所有已连接 MCP 服务器的上下文。

`"thisServer"` 与 `"allServers"` 值已废弃；见[能力](#能力capabilities)。

客户端**可以（MAY）**修改或忽略该字段而无需通知服务器。例如，客户端可能判定在特定请求中遵循该字段将需要与服务器共享敏感信息，从而相应限制其响应。

### 采样参数（Sampling Parameters）

LLM 采样可通过以下参数微调：

* `temperature`：控制模型响应的随机性。值越高随机性越高，越低输出越稳定。有效范围取决于模型提供商。
* `maxTokens`：生成的最大 token 数；必填。
* `stopSequences`：停止生成的序列数组。
* `metadata`：额外的提供商专属参数。

客户端**必须（MUST）**遵守 `maxTokens` 参数。

客户端**可以（MAY）**修改或忽略 `temperature`、`stopSequences` 与 `metadata`。例如客户端所用的模型可能不支持其中一项或多项参数，从而无法利用它们。

### 结果字段（Result Fields）

采样结果包含以下字段：

* `role`：消息角色；见[消息](#消息messages)。

* `content`：消息内容，可以是：

  * 当响应只含一个内容块（如单个文本响应）时为单个内容块。
  * 当响应含一个或多个内容块（如多个工具使用或混合内容）时为内容块数组。

  内容块类型见[消息](#消息messages)。

* `model`：生成该消息的模型名称。

* `stopReason`：采样停止的原因（若已知）。规范定义以下（非穷尽）停止原因，但实现**可以（MAY）**提供自己的任意值：
  * `"endTurn"`：该参与方将对话交还另一方。
  * `"stopSequence"`：消息生成遇到所请求的某个 `stopSequences`。
  * `"maxTokens"`：达到 token 上限。
  * `"toolUse"`：模型希望使用一个或多个工具。

## 错误处理（Error Handling）

若发生错误或用户拒绝采样请求，客户端无需携带错误消息重放初始调用，因为在 `InputRequiredResult` 模式下服务器并不等待响应。

## 安全考量（Security Considerations）

1. 客户端**应该（SHOULD）**实现用户审批控制
2. 双方**应该（SHOULD）**校验消息内容
3. 客户端**应该（SHOULD）**尊重模型偏好提示
4. 客户端**应该（SHOULD）**实施速率限制
5. 双方**必须（MUST）**妥善处理敏感数据

在采样中使用工具时，适用额外安全考量：

6. 服务器**必须（MUST）**确保回复 `stopReason: "toolUse"` 时，每个 `ToolUseContent` 项都有对应 `toolUseId` 的 `ToolResultContent` 项回应，且用户消息只包含工具结果（无其他内容类型）
7. 双方**应该（SHOULD）**为工具循环实施迭代次数限制

---

> [!info]- 📌 本篇要点分析
> Sampling 的设计精华是「服务器无需持有 LLM API Key，通过客户端代理调用」，并已适配 MRTR；工具循环还有严格的消息约束（工具结果消息只能含工具结果，`tool_use` 与 `tool_result` 必须一一配对）。但该特性在 `2026-07-28` 已废弃，新实现应直接集成 LLM 提供商 API；`includeContext` 的 `"thisServer"`/`"allServers"` 也同步废弃。
