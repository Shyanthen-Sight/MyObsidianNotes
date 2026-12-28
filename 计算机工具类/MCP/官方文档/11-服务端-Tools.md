---
title: 11 服务端：Tools（工具）
tags: [MCP, 官方文档, 完整翻译, 核心]
source: https://modelcontextprotocol.io/specification/2026-07-28
spec_version: 2026-07-28
translated: 2026-12-28
---

# 11 服务端：Tools（工具）

> [!quote] 一句话核心
> Tools 是三原语中风险最高的一层：`tools/call` 支持 MRTR 补齐、`x-mcp-header` 供中间设备路由、确定性排序与缓存/分页优化提示词命中，跨调用状态必须由显式不透明句柄承载。

📖 [[00-导航目录|返回导航目录]] ｜ ⬅️ 上一篇 [[10-服务端-Discover]] ｜ ｜ 🏠 最后一篇

---

## 🧠 本篇知识树

```mermaid
mindmap
  root((Tools))
    协议
      tools/list
      tools/call
      inputSchema outputSchema
    MRTR 集成
      InputRequiredResult
      elicitation/create
    路由与安全
      x-mcp-header
      Mcp-Param-{name}
      违反则剔除工具
    性能
      确定性排序
      ttlMs cacheScope
      分页游标
    状态与错误
      不透明句柄
      isError vs JSON-RPC 错误
```

---

## 📄 官方原文完整翻译

> [!quote] 原文出处
> https://modelcontextprotocol.io/specification/2026-07-28/server/tools

---

模型上下文协议（MCP）允许服务器暴露可由语言模型调用的工具。工具使模型能够与外部系统交互，例如查询数据库、调用 API 或执行计算。每个工具由名称唯一标识，并包含描述其模式的元数据。

> [!NOTE]
>
> 为简洁起见，本页的请求示例省略了 `_meta` 请求元数据（`io.modelcontextprotocol/protocolVersion`、`io.modelcontextprotocol/clientInfo` 与 `io.modelcontextprotocol/clientCapabilities`）。每个请求**必须（MUST）**包含必需的 `_meta` 字段；见 [[03-基础协议]] 的 `_meta` 一节。

## 用户交互模型（User Interaction Model）

MCP 中的工具被设计为**模型控制（model-controlled）**，即语言模型可以基于其上下文理解与用户提示自动发现并调用工具。

不过，实现者可自由通过任何适合自身需求的界面模式暴露工具——协议本身不强制任何特定的用户交互模型。

> [!WARNING]
>
> 出于信任、安全与防护考虑，应始终保持**人在回路（human in the loop）**，且具备拒绝工具调用的能力。
>
> 应用**应该（SHOULD）**：
>
> * 提供清晰展示哪些工具正在暴露给 AI 模型的 UI
> * 在工具被调用时插入明确的视觉指示
> * 对操作向用户呈现确认提示，确保人在回路

## 能力（Capabilities）

支持工具的服务器**必须（MUST）**声明 `tools` 能力：

```json
{
  "capabilities": {
    "tools": {
      "listChanged": true
    }
  }
}
```

`listChanged` 表示当可用工具列表变化时，服务器是否会发出通知。

声明了 `tools` 能力的服务器**必须（MUST）**响应 `tools/list` 请求，返回当前对请求客户端可用的工具集合。该集合**可以（MAY）**为空，也**可以（MAY）**随时间变化（见「列表变更通知」），但**禁止（MUST NOT）**按连接不同而变化，也**禁止**作为该连接上其他请求的副作用而变化。该集合**可以（MAY）**随请求所携带的授权而变化——例如只返回调用者已授予的 scope 所允许的工具——因为凭据是逐请求输入，而非连接状态。

服务器**应该（SHOULD）**以确定性顺序返回工具（即，在底层工具集未改变时，跨请求保持相同排序）。确定性排序使客户端能够可靠缓存工具列表，并在工具被纳入模型上下文时提高 LLM 提示词缓存命中率。

## 协议消息（Protocol Messages）

### 列出工具（Listing Tools）

为发现可用工具，客户端发送 `tools/list` 请求。该操作支持[[11-服务端-Tools|分页]]与[[11-服务端-Tools|缓存]]。

**请求：**

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "tools/list",
  "params": {
    "cursor": "optional-cursor-value"
  }
}
```

**响应：**

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "result": {
    "resultType": "complete",
    "tools": [
      {
        "name": "get_weather",
        "title": "Weather Information Provider",
        "description": "Get current weather information for a location",
        "inputSchema": {
          "type": "object",
          "properties": {
            "location": {
              "type": "string",
              "description": "City name or zip code"
            }
          },
          "required": ["location"]
        },
        "icons": [
          {
            "src": "https://example.com/weather-icon.png",
            "mimeType": "image/png",
            "sizes": ["48x48"]
          }
        ]
      }
    ],
    "nextCursor": "next-page-cursor",
    "ttlMs": 300000,
    "cacheScope": "public"
  }
}
```

### 调用工具（Calling Tools）

为调用工具，客户端发送 `tools/call` 请求：

**请求：**

```json
{
  "jsonrpc": "2.0",
  "id": 2,
  "method": "tools/call",
  "params": {
    "name": "get_weather",
    "arguments": {
      "location": "New York"
    }
  }
}
```

**响应：**

```json
{
  "jsonrpc": "2.0",
  "id": 2,
  "result": {
    "resultType": "complete",
    "content": [
      {
        "type": "text",
        "text": "Current weather in New York:\nTemperature: 72°F\nConditions: Partly cloudy"
      }
    ],
    "isError": false
  }
}
```

若对 `tools/call` 请求的响应丢失，工具可能已经执行，再次调用会重复其效果。对于来自可信服务器的工具，`readOnlyHint` 与 `idempotentHint` [[03-基础协议]]可帮助客户端判断重试是否安全。

### 需要输入的工具结果（Input Required Tool Results）

服务器**可以（MAY）**以 [`InputRequiredResult`](https://modelcontextprotocol.io/specification/2026-07-28/basic/patterns/mrtr#inputrequiredresult) 响应 `tools/call`，表示在完成工具调用前还需要额外输入。这遵循[[05-交互模式-MRTR|多轮往返请求（MRTR）]]机制。

当携带输入响应重试请求时，客户端在请求参数中包含 `inputResponses`，以及服务器提供的 `requestState`：

**需要输入的响应：**

```json
{
  "jsonrpc": "2.0",
  "id": 2,
  "result": {
    "resultType": "input_required",
    "inputRequests": {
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
      }
    },
    "requestState": "eyJsb2NhdGlvbiI6Ik5ldyBZb3JrIn0..."
  }
}
```

**携带输入响应重试：**

```json
{
  "jsonrpc": "2.0",
  "id": 3,
  "method": "tools/call",
  "params": {
    "name": "get_weather",
    "arguments": {
      "location": "New York"
    },
    "inputResponses": {
      "github_login": {
        "action": "accept",
        "content": {
          "name": "octocat"
        }
      }
    },
    "requestState": "eyJsb2NhdGlvbiI6Ik5ldyBZb3JrIn0..."
  }
}
```

注意：初始请求与重试之间的 JSON-RPC `id` **必须（MUST）**不同。

### 列表变更通知（List Changed Notification）

当可用工具列表变化时，声明了 `listChanged` 能力的服务器**应该（SHOULD）**向已打开带 `toolsListChanged: true` 过滤器的 [`subscriptions/listen`](https://modelcontextprotocol.io/specification/2026-07-28/basic/patterns/subscriptions) 流的客户端发送通知：

```json
{
  "jsonrpc": "2.0",
  "method": "notifications/tools/list_changed",
  "params": {
    "_meta": {
      "io.modelcontextprotocol/subscriptionId": "listen-1"
    }
  }
}
```

## 消息流（Message Flow）

```mermaid
sequenceDiagram
    participant LLM
    participant Client
    participant Server

    Note over Client,Server: Discovery
    Client->>Server: tools/list
    Server-->>Client: List of tools

    Note over Client,LLM: Tool Selection
    LLM->>Client: Select tool to use

    Note over Client,Server: Invocation
    Client->>Server: tools/call
    Server-->>Client: Tool result
    Client->>LLM: Process result

    opt listChanged
      Client->>Server: subscriptions/listen (toolsListChanged: true)
      Server--)Client: notifications/subscriptions/acknowledged
      Note over Client,Server: Updates
      Server--)Client: notifications/tools/list_changed
      Client->>Server: tools/list
      Server-->>Client: Updated tools
    end
```

## 数据类型（Data Types）

### Tool

工具定义包含：

* `name`：工具的唯一标识符
* `title`：可选，供展示用的可读性名称
* `description`：可选，功能的可读性描述
* `icons`：可选，用于用户界面展示的图标数组
* `inputSchema`：定义预期参数的 JSON Schema
  * 遵循 [JSON Schema 使用指引](https://modelcontextprotocol.io/specification/2026-07-28/basic.md#json-schema-usage)
  * 若无 `$schema` 字段，默认为 2020-12
  * **必须（MUST）**是合法的 JSON Schema 对象（不得为 `null`）
  * 对于无参数的工具，可使用以下合法方式之一：
    * `{ "type": "object", "additionalProperties": false }` — **推荐**：显式只接受空对象
    * `{ "type": "object" }` — 接受任意对象（包括带属性的对象）
  * 属性**可以（MAY）**包含 [`x-mcp-header`](#x-mcp-header) 注解，将参数值暴露为 HTTP 标头
* `outputSchema`：可选，定义预期输出结构的 JSON Schema
  * 遵循 [JSON Schema 使用指引](https://modelcontextprotocol.io/specification/2026-07-28/basic.md#json-schema-usage)
  * 若无 `$schema` 字段，默认为 2020-12
* `annotations`：可选，描述工具行为的属性

> [!WARNING]
>
> 出于信任、安全与防护考虑，除非工具来自可信服务器，否则客户端**必须（MUST）**将工具注解视为不可信。

#### 工具名称（Tool Names）

* 工具名称长度**应该（SHOULD）**在 1 到 128 个字符之间（含边界）
* 工具名称**应该（SHOULD）**被视为区分大小写
* **应该（SHOULD）**只允许以下字符：大小写 ASCII 字母（A-Z、a-z）、数字（0-9）、下划线（`_`）、连字符（`-`）与点号（`.`）
* 工具名称**不应该（SHOULD NOT）**包含空格、逗号或其他特殊字符
* 工具名称在单个服务器内**应该（SHOULD）**唯一
* 合法工具名称示例：
  * `getUser`
  * `DATA_EXPORT_v2`
  * `admin.tools.list`

> [!NOTE]
>
> 工具名称唯一性的作用域是单个服务器。聚合多个服务器工具的客户端或代理**可能（MAY）**遇到命名冲突（例如两个服务器各自暴露 `search` 工具），**应该（SHOULD）**实现消歧策略，例如给工具名加上服务器标识符前缀。
>
> 服务器 `name`（来自 `serverInfo`）不保证跨服务器唯一，**不应该（SHOULD NOT）**依赖它做消歧。

#### `x-mcp-header`

`x-mcp-header` 扩展属性允许服务器指定特定工具参数，在使用[[07-传输层-StreamableHTTP]]时将其镜像到 HTTP 标头中。这使网络中间设备（负载均衡器、代理、WAF）无需解析请求体即可基于参数值路由与处理请求。

`x-mcp-header` 属性直接放在待镜像属性的 JSON Schema 内，其值指定最终 `Mcp-Param-{name}` HTTP 标头的名称部分。

**对 `x-mcp-header` 值的约束：**

* **禁止（MUST NOT）**为空
* **必须（MUST）**匹配 HTTP 字段名 token 语法（`1*tchar`，[RFC 9110 第 5.1 节](https://datatracker.ietf.org/doc/html/rfc9110#section-5.1)）
* **禁止（MUST NOT）**包含控制字符，包括回车（CR，`\r`）或换行（LF，`\n`）
* 在 `inputSchema` 中所有 `x-mcp-header` 值之间**必须（MUST）**大小写不敏感地唯一
* **必须（MUST）**仅应用于基本类型参数（integer、string、boolean）。不允许 `number` 类型参数。整数值**必须（MUST）**处于 IEEE754 双精度浮点数可安全表示整数的范围内（−2<sup>53</sup>+1 至 2<sup>53</sup>−1）
* **必须（MUST）**仅应用于从 schema 根节点*静态可达*的属性，其定义见 [[07-传输层-StreamableHTTP]] 的「来自工具参数的自定义标头」，该节同时定义如何从调用参数中提取标头值

使用 Streamable HTTP 传输的客户端**必须（MUST）**拒绝任何 `x-mcp-header` 值违反上述约束的工具定义。拒绝意味着客户端**必须（MUST）**将该无效工具从 `tools/list` 的结果中排除。客户端在拒绝工具定义时**应该（SHOULD）**记录警告，包含工具名称与拒绝原因。这确保单个畸形工具定义不会妨碍其他合法工具的使用。使用其他传输（如 stdio）的客户端**可以（MAY）**完全忽略 `x-mcp-header` 注解。

**带 `x-mcp-header` 的工具定义示例：**

```json
{
  "name": "execute_sql",
  "description": "Execute SQL on Google Cloud Spanner",
  "inputSchema": {
    "type": "object",
    "properties": {
      "region": {
        "type": "string",
        "description": "The region to execute the query in",
        "x-mcp-header": "Region"
      },
      "query": {
        "type": "string",
        "description": "The SQL query to execute"
      }
    },
    "required": ["region", "query"]
  }
}
```

在本例中，当以 `"region": "us-west1"` 调用该工具时，客户端会向 HTTP 请求添加标头 `Mcp-Param-Region: us-west1`。

> [!WARNING]
>
> 服务器开发者**不应该（SHOULD NOT）**用 `x-mcp-header` 标记敏感参数（密码、API 密钥、令牌、PII），因为标头值对网络中间设备可见。

### 工具结果（Tool Result）

工具结果可以包含[**结构化**](#structured-content)或**非结构化**内容。

**非结构化**内容在结果的 `content` 字段中返回，可包含多个不同类型的条目：

> [!NOTE]
>
> 所有内容类型（text、image、audio、resource links 与 embedded resources）均支持可选[[11-服务端-Tools]]，提供关于受众、优先级与修改时间的元数据。这与资源和提示词使用的注解格式相同。

#### 文本内容（Text Content）

```json
{
  "type": "text",
  "text": "Tool result text"
}
```

#### 图像内容（Image Content）

```json
{
  "type": "image",
  "data": "base64-encoded-data",
  "mimeType": "image/png",
  "annotations": {
    "audience": ["user"],
    "priority": 0.9
  }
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

#### 资源链接（Resource Links）

工具**可以（MAY）**返回指向[[11-服务端-Tools|资源]]的链接，以提供额外上下文或数据。此时工具返回一个可被客户端订阅或获取的 URI：

```json
{
  "type": "resource_link",
  "uri": "file:///project/src/main.rs",
  "name": "main.rs",
  "description": "Primary application entry point",
  "mimeType": "text/x-rust"
}
```

资源链接支持与常规资源相同的[[11-服务端-Tools]]，帮助客户端理解如何使用它们。

> [!NOTE]
>
> 工具返回的资源链接不保证出现在 `resources/list` 请求的结果中。

#### 嵌入资源（Embedded Resources）

**可以（MAY）**嵌入[[11-服务端-Tools|资源]]，使用合适的 [[11-服务端-Tools]]提供额外上下文或数据。使用嵌入资源的服务器**应该（SHOULD）**实现 `resources` 能力：

```json
{
  "type": "resource",
  "resource": {
    "uri": "file:///project/src/main.rs",
    "mimeType": "text/x-rust",
    "text": "fn main() {\n    println!(\"Hello world!\");\n}"
  },
  "annotations": {
    "audience": ["user", "assistant"],
    "priority": 0.7,
    "lastModified": "2025-05-03T14:30:00Z"
  }
}
```

嵌入资源支持与常规资源相同的[[11-服务端-Tools]]，帮助客户端理解如何使用它们。

#### 结构化内容（Structured Content）

**结构化**内容以 JSON 值形式在结果的 `structuredContent` 字段中返回。它可以是任意 JSON 值（对象、数组、字符串、数字、布尔值或 null），若定义了 `outputSchema`，则须符合该模式。

为向后兼容，返回结构化内容的工具**应该（SHOULD）**同时在 TextContent 块中返回序列化后的 JSON。

> [!NOTE]
>
> `structuredContent` 是服务器产生的结果数据，与 LLM 的「结构化输出」（受模式约束的模型生成）无关。

#### 输出模式（Output Schema）

工具还可以提供输出模式，用于校验结构化结果。若提供了输出模式：

* 服务器**必须（MUST）**提供符合该模式的结构化结果。
* 客户端**应该（SHOULD）**依据该模式校验结构化结果。

带输出模式的工具示例：

```json
{
  "name": "get_weather_data",
  "title": "Weather Data Retriever",
  "description": "Get current weather data for a location",
  "inputSchema": {
    "type": "object",
    "properties": {
      "location": {
        "type": "string",
        "description": "City name or zip code"
      }
    },
    "required": ["location"]
  },
  "outputSchema": {
    "type": "object",
    "properties": {
      "temperature": {
        "type": "number",
        "description": "Temperature in celsius"
      },
      "conditions": {
        "type": "string",
        "description": "Weather conditions description"
      },
      "humidity": {
        "type": "number",
        "description": "Humidity percentage"
      }
    },
    "required": ["temperature", "conditions", "humidity"]
  }
}
```

该工具的有效响应示例：

```json
{
  "jsonrpc": "2.0",
  "id": 5,
  "result": {
    "resultType": "complete",
    "content": [
      {
        "type": "text",
        "text": "{\"temperature\": 22.5, \"conditions\": \"Partly cloudy\", \"humidity\": 65}"
      }
    ],
    "structuredContent": {
      "temperature": 22.5,
      "conditions": "Partly cloudy",
      "humidity": 65
    }
  }
}
```

带数组输出模式的工具示例：

```json
{
  "name": "list_users",
  "title": "User List",
  "description": "Returns a list of all users",
  "inputSchema": {
    "type": "object",
    "properties": {}
  },
  "outputSchema": {
    "type": "array",
    "items": {
      "type": "object",
      "properties": {
        "id": { "type": "string" },
        "name": { "type": "string" },
        "email": { "type": "string" }
      },
      "required": ["id", "name", "email"]
    }
  }
}
```

数组输出工具的有效响应示例：

```json
{
  "jsonrpc": "2.0",
  "id": 6,
  "result": {
    "resultType": "complete",
    "content": [
      {
        "type": "text",
        "text": "Found 2 users: Alice (alice@example.com) and Bob (bob@example.com)."
      }
    ],
    "structuredContent": [
      { "id": "1", "name": "Alice", "email": "alice@example.com" },
      { "id": "2", "name": "Bob", "email": "bob@example.com" }
    ]
  }
}
```

提供输出模式可通过以下方式帮助客户端与 LLM 正确理解并处理结构化工具输出：

* 支持对响应进行严格的模式校验
* 提供类型信息，便于与编程语言集成
* 引导客户端与 LLM 正确解析与使用返回数据
* 支持更好的文档与开发者体验

### 模式示例（Schema Examples）

#### 使用默认 2020-12 模式的工具：

```json
{
  "name": "calculate_sum",
  "description": "Add two numbers",
  "inputSchema": {
    "type": "object",
    "properties": {
      "a": { "type": "number" },
      "b": { "type": "number" }
    },
    "required": ["a", "b"]
  }
}
```

#### 显式使用 draft-07 模式的工具：

```json
{
  "name": "calculate_sum",
  "description": "Add two numbers",
  "inputSchema": {
    "$schema": "http://json-schema.org/draft-07/schema#",
    "type": "object",
    "properties": {
      "a": { "type": "number" },
      "b": { "type": "number" }
    },
    "required": ["a", "b"]
  }
}
```

#### 无参数的工具：

```json
{
  "name": "get_current_time",
  "description": "Returns the current server time",
  "inputSchema": {
    "type": "object",
    "additionalProperties": false
  }
}
```

## 有状态工具（Stateful Tools）

> [!NOTE]
>
> 本节是关于工具设计的非规范性指引。协议没有「状态句柄」的概念；从线上格式来看，句柄只是工具结果中的普通字符串，以及后续工具调用中的普通参数。

MCP 没有协议级会话，因此服务器不能依赖隐式的按连接状态来关联前后两次工具调用。需要跨调用维护状态的服务器（购物车、打开的浏览器上下文、数据库事务）应通过「创建工具」返回显式句柄，并在后续调用中将该句柄作为参数传入。

例如，管理购物车的服务器可暴露：

```jsonc
// → tools/call
{ "name": "create_basket", "arguments": {} }

// ← result
{
  "content": [{ "type": "text", "text": "Created basket bsk_a1b2c3" }],
  "structuredContent": { "basket_id": "bsk_a1b2c3" }
}

// → tools/call
{
  "name": "add_item",
  "arguments": { "basket_id": "bsk_a1b2c3", "sku": "..." }
}
```

由模型负责把 `basket_id` 向前传递；服务器以该键存储购物车内容，并在每次调用时查找。

设计句柄时，服务器应考虑：

* **授权（Authorization）**：对已认证的服务器，句柄是名称，而非能力。服务器应在每次调用时针对该句柄校验调用者授权。对未认证的服务器，句柄必然是承载令牌（bearer token），应以足够熵生成（如 UUIDv4）并设定有限生命周期。
* **不透明性（Opacity）**：编码内部结构的句柄会诱使解析或猜测；不透明标识符则不会。
* **生命周期（Lifetime）**：由于句柄的存活期跨越单个连接，服务器的保留策略应在创建工具的描述中声明（例如「购物车在 24 小时不活动后过期」），以便模型在决定是否创建状态时可见。
* **过期错误（Expiry errors）**：针对已过期或未知句柄的调用应返回工具执行错误并明确说明，使模型能通过创建新句柄恢复。

## 错误处理（Error Handling）

工具使用两种错误报告机制：

1. **协议错误（Protocol Errors）** 表示请求结构本身的问题，模型较难以自行修复：

   * 未知工具
   * 格式错误的请求（不满足 [CallToolRequest 模式](https://modelcontextprotocol.io/specification/2026-07-28/schema.md#calltoolrequest)的请求）
   * 服务器错误

   它们以标准 JSON-RPC 错误返回：

   ```json
   {
     "jsonrpc": "2.0",
     "id": 3,
     "error": {
       "code": -32602,
       "message": "Unknown tool: invalid_tool_name"
     }
   }
   ```

2. **工具执行错误（Tool Execution Errors）** 包含可操作的反馈，语言模型可据此自我纠正并以调整后的参数重试：

   * API 失败
   * 输入校验错误（例如日期格式错误、值超出范围）
   * 业务逻辑错误

   它们在工具结果中以 `isError: true` 报告：

   ```json
   {
     "jsonrpc": "2.0",
     "id": 4,
     "result": {
       "resultType": "complete",
       "content": [
         {
           "type": "text",
           "text": "Invalid departure date: must be in the future. Current date is 08/08/2025."
         }
       ],
       "isError": true
     }
   }
   ```

客户端**可以（MAY）**将协议错误提供给语言模型，不过这些错误较少能带来成功恢复。客户端**应该（SHOULD）**将工具执行错误提供给语言模型，以支持自我纠正。

## 安全考量（Security Considerations）

1. 服务器**必须（MUST）**：
   * 校验所有工具输入
   * 实现恰当的访问控制
   * 对工具调用限流
   * 净化工具输出

2. 客户端**应该（SHOULD）**：
   * 对敏感操作提示用户确认
   * 在调用服务器前向用户展示工具输入，避免恶意或意外的数据外泄
   * 在传给 LLM 前校验工具结果
   * 依据 `inputSchema` 与 `outputSchema` 校验工具输入输出时，遵循 [`$ref` 解析要求](https://modelcontextprotocol.io/specification/2026-07-28/basic/index#\$ref-resolution)
   * 为工具调用实现超时
   * 记录工具使用日志以供审计

---

## 🤖 AI 总结

**一句话结论**：Tools 把模型直接接到外部动作，因此协议在「可控调用」与「可观测路由」上给出最严格的约束，且坚持无会话前提下的显式状态传递。

1. **MRTR 集成**：`tools/call` 可返回 `InputRequiredResult` 请求 `elicitation/create`；重试时 JSON-RPC `id` 必须变化，并携带 `inputResponses` 与 `requestState`。
2. **`x-mcp-header`**：把原始类型参数镜像为 `Mcp-Param-{name}` 标头供中间设备路由；禁止 number、禁止敏感参数、须静态可达且大小写不敏感唯一，违反时客户端必须把该工具从 `tools/list` 中剔除。
3. **提示词缓存优化**：确定性排序 + `ttlMs`/`cacheScope` + 不透明游标分页三者配合提升 LLM 提示词缓存命中率；工具列表可按逐请求授权过滤。
4. **错误二分法与状态**：协议错误（`-32602` 等）供调试，工具执行错误用 `isError: true` 交模型自纠；协议无会话，有状态工具必须通过显式不透明句柄传递状态并由服务器逐次鉴权。

---

📖 [[00-导航目录|返回导航目录]] ｜ ⬅️ 上一篇 [[10-服务端-Discover]] ｜ ｜ 🏠 最后一篇
