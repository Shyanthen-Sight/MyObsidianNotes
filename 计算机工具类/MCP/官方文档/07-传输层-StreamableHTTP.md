---
title: 07 传输层：Streamable HTTP
tags: [MCP, 官方文档, 完整翻译, 核心]
source: https://modelcontextprotocol.io/specification/2026-07-28
spec_version: 2026-07-28
translated: 2026-12-28
---

# 07 传输层：Streamable HTTP

> [!quote] 一句话核心
> 新版 Streamable HTTP 收敛为**单一 MCP 端点、每个请求独立 POST、无会话、无 GET SSE 流、无恢复**；HTTP 标头与请求体必须一致，否则返回 `-32020 HeaderMismatch`。

📖 [[00-导航目录|返回导航目录]] ｜ ⬅️ 上一篇 [[06-交互模式-订阅]] ｜ ｜ 下一篇 [[08-授权-概述]] ➡️

---

## 🧠 本篇知识树

```mermaid
mindmap
  root((Streamable HTTP))
    单端点 POST
      响应 JSON 或请求作用域 SSE
      无会话 ID
      无 GET 流
      无 Last-Event-ID 恢复
    必填标头
      MCP-Protocol-Version
      Mcp-Method
      Mcp-Name
      x-mcp-header 镜像
    HeaderMismatch -32020
      Base64 哨兵 =?base64?...?=
    安全
      Origin 校验
      127.0.0.1 绑定
      防 DNS 重绑定
    兼容
      旧 HTTP+SSE 探测
```

---

## 📄 官方原文完整翻译

> [!quote] 原文出处
> https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/streamable-http

---

> [!NOTE]
>
> Streamable HTTP 在协议版本 `2025-03-26` 中引入，用于取代协议版本 `2024-11-05` 的 \[HTTP+SSE 传输]\[http-sse]。

> [!NOTE]
>
> 修订版 `2026-07-28` 改变了 Streamable HTTP 的行为。客户端必须确保正确处理向后兼容性。变更包括：
>
> * 移除 GET 流端点。
> * 移除协议级会话。
>
> 参见02-变更日志与下文[向后兼容](#向后兼容backward-compatibility)。

在 **Streamable HTTP** 传输中，服务器作为独立进程运行，可处理多个客户端连接。概览：

* 服务器暴露一个接受 POST 的单一 HTTP 端点（**MCP 端点**）。
* 客户端将每条 JSON-RPC 请求或通知各自作为一次独立的 HTTP POST 发送。
* 服务器对每个请求以单个 JSON 对象，或一条作用域限于该请求的 [Server-Sent Events][sse]（SSE）流作答；流中先携带与请求相关的通知，最后是最终响应。
* 服务器到客户端的交互（采样、引出、roots）按[多轮往返请求（MRTR）][mrtr]（[SEP-2322][sep-2322]）以输入请求形式嵌入结果中。
* 长生命周期的变更通知（例如列表变更与资源更新）在 [`subscriptions/listen`][subscriptions-listen] 请求的响应流上投递。

这些交互的时序图见[消息流](#消息流message-flow)。

服务器**必须（MUST）**提供一个支持 POST 的单一 HTTP 端点路径（下称 **MCP 端点**）。例如形如 `https://example.com/mcp` 的 URL。

[http-sse]: https://modelcontextprotocol.io/specification/2024-11-05/basic/transports#http-with-sse

[sse]: https://en.wikipedia.org/wiki/Server-sent_events

## 安全与端点（Security & Endpoint）

实现 Streamable HTTP 传输时：

1. 服务器**必须（MUST）**对所有入站连接校验 `Origin` 标头，以防 DNS 重绑定攻击。
   * 若 `Origin` 标头存在且无效，服务器**必须（MUST）**以 HTTP 403 Forbidden 响应。HTTP 响应体**可以（MAY）**为一条没有 `id` 的 JSON-RPC *错误响应*。
2. 本地运行时，服务器**应该（SHOULD）**仅绑定到 localhost（127.0.0.1），而非所有网络接口（0.0.0.0）。
3. 服务器**应该（SHOULD）**对所有连接实施适当的认证。

缺少这些防护时，攻击者可利用 DNS 重绑定，从远程网站与本地 MCP 服务器交互。

## 发送消息（Sending Messages）

客户端发送的每条 JSON-RPC 消息**必须（MUST）**是发往 MCP 端点的一次全新 HTTP POST 请求。

1. 客户端**必须（MUST）**使用 HTTP POST 发送 JSON-RPC 消息。
2. 客户端**必须（MUST）**包含 `Accept` 标头，列出 `application/json` 与 `text/event-stream` 两种受支持内容类型。
3. 客户端**必须（MUST）**在每次 POST 请求中包含[请求元数据标头](#请求元数据request-metadata)。
4. HTTP POST 的正文**必须（MUST）**是单个 JSON-RPC *请求*或*通知*。客户端**禁止（MUST NOT）**发送 JSON-RPC *响应*。
5. 若正文是 JSON-RPC *通知*：
   * 若服务器接受它，**必须（MUST）**返回 HTTP 状态码 `202 Accepted` 且无响应体。
   * 若服务器无法接受它，**必须（MUST）**返回 HTTP 错误状态码（如 `400 Bad Request`）。HTTP 响应体**可以（MAY）**为一条没有 `id` 的 JSON-RPC *错误响应*。
6. 若正文是 JSON-RPC *请求*，服务器**必须（MUST）**返回 `Content-Type: application/json`（单个 JSON 对象）或 `Content-Type: text/event-stream`（SSE 响应流）。客户端**必须（MUST）**同时支持两者。

> [!NOTE]
>
> 本修订版的核心协议没有定义经由 Streamable HTTP 的客户端到服务器*通知*。核心协议中唯一由客户端发送的通知 `notifications/cancelled` 仅用于 [stdio](https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/stdio) 传输；在 Streamable HTTP 上，关闭 SSE 响应流本身就是取消信号，不期待 `notifications/cancelled` 消息（见\[Cancellation]\[cancellation]）。上述通知规则描述通知 POST 的传输机制；通知 POST 的标头要求未由本修订版定义。

## 接收消息（Receiving Messages）

当服务器返回 SSE 响应流（`Content-Type: text/event-stream`）时：

* 服务器**可以（MAY）**在最终响应之前发送 JSON-RPC *通知*——例如 [`notifications/progress`][notifications-progress] 或 [`notifications/message`][notifications-message]。这些通知**必须（MUST）**与发起该客户端请求相关。
* 服务器**禁止（MUST NOT）**在该流上发送独立的 JSON-RPC *请求*。服务器到客户端的交互（采样、引出、list-roots）按 [MRTR][mrtr]（[SEP-2322][sep-2322]）作为输入请求嵌入 [`InputRequiredResult`][input-required-result] 中，而非在此流或任何其他流上作为独立请求投递。这与协议版本 `2025-03-26` 至 `2025-11-25` 的 Streamable HTTP 不同，彼时服务器可在 SSE 流上发送此类请求。
* 最终 JSON-RPC *响应* **应该（SHOULD）**终止该流。

长生命周期通知流通过发送 [`subscriptions/listen`][subscriptions-listen] 请求获得。服务器的响应本身就是一条保持打开的 SSE 流，投递客户端选择加入的变更通知（如 `notifications/tools/list_changed` 或 `notifications/resources/updated`）。请求级通知如 `notifications/progress` 与 `notifications/message` **不**在 listen 流上投递——它们只在与其关联请求的响应流上流动。

启动 SSE 流时，服务器**应该（SHOULD）**在 HTTP 响应中包含 `X-Accel-Buffering: no` 标头。它指示反向代理（如 nginx）禁用响应缓冲，确保 SSE 事件立即送达客户端，而不被积压在缓冲区。缺少此标头时，代理可能先累积消息再发给客户端，引入不必要延迟并可能破坏 SSE 通信的实时性。

> [!NOTE]
>
> 对于长生命周期流——尤其是 \[`subscriptions/listen`]\[subscriptions-listen] 响应流——鼓励服务器周期性发出 SSE 注释行（以冒号开头的行，例如 `:\r\n`）作为保活。在无通知流动的静默期，这能防止连接被中间层或客户端的空闲超时关闭。依据 \[SSE 规范]\[sse]，任何以冒号开头的行都是不携带事件数据的注释；客户端必须忽略此类行，且不得将其视为格式错误的输入。

不支持通过 `Last-Event-ID` 恢复 SSE 流。

[notifications-progress]: https://modelcontextprotocol.io/specification/2026-07-28/basic/patterns/progress

[notifications-message]: https://modelcontextprotocol.io/specification/2026-07-28/server/utilities/logging

[input-required-result]: https://modelcontextprotocol.io/specification/2026-07-28/schema#inputrequiredresult

[mrtr]: https://modelcontextprotocol.io/specification/2026-07-28/basic/patterns/mrtr

[sep-2322]: https://modelcontextprotocol.io/seps/2322-MRTR

[subscriptions-listen]: https://modelcontextprotocol.io/specification/2026-07-28/basic/patterns/subscriptions

## 消息流（Message Flow）

下图展示单一 MCP 端点上的消息流。

**请求与响应。** 每个请求都是独立的 POST；服务器按请求选择以单个 JSON 对象或 SSE 流作答：

```mermaid
sequenceDiagram
    participant Client
    participant Server

    note over Client,Server: Simple response
    Client->>Server: POST tools/call (JSON-RPC request)
    Server-->>Client: 200 OK, application/json<br/>JSON-RPC response

    note over Client,Server: Streaming response
    Client->>Server: POST tools/call (JSON-RPC request)
    note over Server: Opens SSE stream<br/>scoped to this request
    Server-->>Client: SSE: notifications/progress
    Server-->>Client: SSE: notifications/progress
    Server-->>Client: SSE: JSON-RPC response
    note over Client,Server: Stream closes

    note over Client,Server: Notification
    Client->>Server: POST (JSON-RPC notification)
    Server-->>Client: 202 Accepted
```

**服务器到客户端的交互（MRTR）。** 当服务器需要客户端输入——采样、引出或 roots——时，它不发送自己的 JSON-RPC 请求，而是返回包含 `inputRequests` 的 [`InputRequiredResult`][input-required-result]，客户端携带匹配的 `inputResponses` 重试原始请求（见[[05-交互模式-MRTR]]）：

```mermaid
sequenceDiagram
    participant Client
    participant Server

    Client->>Server: POST tools/call (id: 1)
    note over Server: Needs user input or<br/>an LLM completion
    Server-->>Client: InputRequiredResult<br/>(inputRequests: elicitation/create)
    note over Client: Gathers the requested input
    Client->>Server: POST tools/call (id: 2)<br/>(original params + inputResponses)
    Server-->>Client: Final result
```

**变更通知。** 希望接收服务器发起的变更通知的客户端，用 [`subscriptions/listen`][subscriptions-listen] 打开一条长生命周期流；响应流保持打开，且只承载客户端选择加入的通知类型：

```mermaid
sequenceDiagram
    participant Client
    participant Server

    Client->>Server: POST subscriptions/listen<br/>(notification filter)
    Server-->>Client: SSE: notifications/subscriptions/acknowledged
    note over Client,Server: Stream stays open
    Server-->>Client: SSE: notifications/tools/list_changed
    Server-->>Client: SSE: notifications/resources/updated
    note over Client,Server: Until the client or server closes the stream
```

## 取消（Cancellation）

关闭 SSE 响应流**必须（MUST）**被服务器视为对该请求的取消。因为每个请求都有各自的响应流，传输层断开是明确无歧义的。服务器**应该（SHOULD）**在可行时尽快停止对被取消请求的工作，且**禁止（MUST NOT）**再为其发送任何消息。完整规则见[[07-传输层-StreamableHTTP]]。

[cancellation]: https://modelcontextprotocol.io/specification/2026-07-28/basic/patterns/cancellation

## 请求元数据（Request Metadata）

Streamable HTTP 传输将选定的 JSON-RPC 消息体字段镜像到 HTTP 标头，以便中间层（负载均衡器、网关、可观测性工具）无需解析消息体即可路由与检查请求。

### 协议版本标头（Protocol Version Header）

发往 MCP 端点的每个 POST 请求**必须（MUST）**包含 `MCP-Protocol-Version` 标头。

例如：`MCP-Protocol-Version: 2026-07-28`

标头值**必须（MUST）**与请求体 `_meta` 中的 `io.modelcontextprotocol/protocolVersion` 字段一致。若两者不匹配，服务器**必须（MUST）**以 `400 Bad Request` 和 `HeaderMismatch` JSON-RPC 错误拒绝该请求（见[服务器校验](#服务器校验server-validation)）。

若服务器未实现所请求的协议版本（无论是服务器不认识该版本，还是已知但选择不支持），它**必须（MUST）**以 `400 Bad Request` 和 [`UnsupportedProtocolVersionError`][unsupported-version] 响应，并列出其支持的版本。协商流程见[[04-版本控制]]的「协议版本协商」。

若服务器未实现所请求的 RPC 方法，它**必须（MUST）**以 `404 Not Found` 和错误码 `-32601`（`Method not found`）的 JSON-RPC 错误响应。该 JSON-RPC 错误体可将此情形与未托管现代 MCP 端点的遗留 [HTTP+SSE][http-sse] 服务器返回的 `404` 区分开（见[向后兼容](#向后兼容backward-compatibility)）。

支持早于 `2025-06-18`（未定义 `MCP-Protocol-Version` 标头）协议版本客户端的服务器，**可以（MAY）**将省略该标头的请求视为协议版本 `2025-03-26`。不支持此类客户端的服务器**必须（MUST）**按[服务器校验](#服务器校验server-validation)拒绝无标头请求。

[unsupported-version]: https://modelcontextprotocol.io/specification/2026-07-28/schema#unsupportedprotocolversionerror

[lifecycle-version]: https://modelcontextprotocol.io/specification/2026-07-28/basic/versioning#protocol-version-negotiation

### 标准请求标头（Standard Request Headers）

| 标头名 | 来源字段 | 必需于 |
| :--- | :--- | :--- |
| `Mcp-Method` | `method` | 所有请求 |
| `Mcp-Name` | `params.name` 或 `params.uri` | `tools/call`、`resources/read`、`prompts/get` 请求 |

这些标头是合规性**必需（REQUIRED）**的。

若 `Mcp-Name` 的来源值无法安全地表示为纯 ASCII 标头值，客户端**必须（MUST）**使用[值编码](#值编码value-encoding)中描述的 Base64 哨兵格式进行编码。

**`tools/call` 请求：**

```http
POST /mcp HTTP/1.1
Host: example.com
Content-Type: application/json
Accept: application/json, text/event-stream
MCP-Protocol-Version: 2026-07-28
Mcp-Method: tools/call
Mcp-Name: get_weather

{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "tools/call",
  "params": {
    "name": "get_weather",
    "arguments": {
      "location": "Seattle, WA"
    },
    "_meta": {
      "io.modelcontextprotocol/protocolVersion": "2026-07-28",
      "io.modelcontextprotocol/clientInfo": {
        "name": "ExampleClient",
        "version": "1.0.0"
      },
      "io.modelcontextprotocol/clientCapabilities": {}
    }
  }
}
```

**`resources/read` 请求：**

```http
POST /mcp HTTP/1.1
Host: example.com
Content-Type: application/json
Accept: application/json, text/event-stream
MCP-Protocol-Version: 2026-07-28
Mcp-Method: resources/read
Mcp-Name: file:///projects/myapp/config.json

{
  "jsonrpc": "2.0",
  "id": 2,
  "method": "resources/read",
  "params": {
    "uri": "file:///projects/myapp/config.json",
    "_meta": {
      "io.modelcontextprotocol/protocolVersion": "2026-07-28",
      "io.modelcontextprotocol/clientInfo": {
        "name": "ExampleClient",
        "version": "1.0.0"
      },
      "io.modelcontextprotocol/clientCapabilities": {}
    }
  }
}
```

### 来自工具参数的自定义标头（Custom Headers from Tool Parameters）

MCP 服务器**可以（MAY）**在工具 `inputSchema` 的参数 schema 中使用 `x-mcp-header` 扩展属性，指定某些工具参数被镜像为 HTTP 标头。如何标注工具参数详见[工具定义](https://modelcontextprotocol.io/specification/2026-07-28/server/tools#x-mcp-header)（[[11-服务端-Tools]]）。

虽然 `x-mcp-header` 对服务器是可选的，但客户端**必须（MUST）**支持此特性。当服务器的工具定义包含 `x-mcp-header` 标注时，合规客户端**必须（MUST）**将指定参数值镜像为 HTTP 标头。

[tool-definitions]: https://modelcontextprotocol.io/specification/2026-07-28/server/tools#x-mcp-header

#### Schema 扩展（Schema Extension）

`x-mcp-header` 属性指定用于构造标头名 `Mcp-Param-{name}` 的名称部分。

**对 `x-mcp-header` 值的约束：**

* **禁止（MUST NOT）**为空
* **必须（MUST）**匹配 HTTP 字段名 token 语法（`1*tchar`，[RFC 9110 第 5.1 节](https://datatracker.ietf.org/doc/html/rfc9110#section-5.1)）
* **禁止（MUST NOT）**包含控制字符，包括回车（CR，`\r`）或换行（LF，`\n`）
* 在 `inputSchema` 中所有 `x-mcp-header` 值之间**必须（MUST）**不区分大小写地唯一
* **必须（MUST）**只应用于基本类型参数（integer、string、boolean）。不允许 `number` 类型参数。整数值**必须（MUST）**处于 JavaScript 安全范围内（−2<sup>53</sup>+1 至 2<sup>53</sup>−1）
* **必须（MUST）**只应用于从 schema 根节点*静态可达*的属性：仅通过 `properties` 键链可达。该链**禁止（MUST NOT）**经过 `items`（或任何其他数组关键字）、组合关键字（`oneOf`、`anyOf`、`allOf`、`not`）、条件关键字（`if`/`then`/`else`）或 `$ref`。只要链上每一步都是 `properties` 键，就允许嵌套对象属性。在其他任何位置出现 `x-mcp-header` 标注，都会使该标注——进而使该工具定义——无效。

标头提取定义为读取标注属性所在精确属性路径（通向它的 `properties` 键链）上的实例值。若调用参数中该路径无值，则省略该标头。

使用 Streamable HTTP 传输的客户端**必须（MUST）**拒绝任何 `x-mcp-header` 值违反这些约束的工具定义。拒绝意味着客户端**必须（MUST）**从 `tools/list` 的结果中排除该无效工具。客户端在拒绝工具定义时**应该（SHOULD）**记录警告，包含工具名与拒绝原因。这确保单个格式错误的工具定义不妨碍其他有效工具的使用。使用其他传输（如 stdio）的客户端**可以（MAY）**完全忽略 `x-mcp-header` 标注。

**示例工具定义：**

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

**由此产生的 HTTP 请求：**

```http
POST /mcp HTTP/1.1
Host: example.com
Content-Type: application/json
Accept: application/json, text/event-stream
MCP-Protocol-Version: 2026-07-28
Mcp-Method: tools/call
Mcp-Name: execute_sql
Mcp-Param-Region: us-west1

{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "tools/call",
  "params": {
    "_meta": {
      "io.modelcontextprotocol/protocolVersion": "2026-07-28",
      "io.modelcontextprotocol/clientInfo": {
        "name": "ExampleClient",
        "version": "1.0.0"
      },
      "io.modelcontextprotocol/clientCapabilities": {}
    },
    "name": "execute_sql",
    "arguments": {
      "region": "us-west1",
      "query": "SELECT * FROM users"
    }
  }
}
```

#### 值编码（Value Encoding）

客户端**必须（MUST）**在将参数值放入 HTTP 标头前进行编码，以确保安全传输并防止注入攻击。

**类型转换**：将参数值转换为其字符串表示：

* `string`：原样使用
* `integer`：转换为十进制字符串表示（如 `42`、`-7`）
* `boolean`：转换为小写 `"true"` 或 `"false"`

依据 [RFC 9110][rfc9110-values]，HTTP 标头字段值必须由可见 ASCII 字符（0x21-0x7E）、空格（0x20）与水平制表符（0x09）组成。当某值无法安全表示为纯 ASCII 标头值（例如含非 ASCII 字符、控制字符，或首尾有空白）时，客户端**必须（MUST）**对其 UTF-8 表示进行 Base64 编码，并采用以下格式：

```text
Mcp-Param-{Name}: =?base64?{Base64EncodedValue}?=
```

同样的编码规则适用于 `Mcp-Name` 标头值。工具名与提示名仅**应该（SHOULD）**约束为标头安全字符，因此安全集合之外的名称（或资源 URI）按如下形式携带：

```text
Mcp-Name: =?base64?{Base64EncodedValue}?=
```

前缀 `=?base64?` 与后缀 `?=` 表示该值是 Base64 编码的。这些标记区分大小写，**必须（MUST）**完全按所示形式（小写）出现。需要检查这些值的服务器与中间层**必须（MUST）**相应解码。特别是，服务器在[服务器校验](#服务器校验server-validation)中将编码后的 `Mcp-Name` 或 `Mcp-Param-{Name}` 值与请求体中对应值比较前，**必须（MUST）**先解码。

为避免歧义，客户端**必须（MUST）**对任何匹配哨兵模式的纯 ASCII 值（即以 `=?base64?` 开头并以 `?=` 结尾）也进行 Base64 编码。

**编码示例：**

| 原始值 | 原因 | 编码后的标头值 |
| :--- | :--- | :--- |
| `"us-west1"` | 纯 ASCII | `Mcp-Param-Region: us-west1` |
| `"Hello, 世界"` | 含非 ASCII | `Mcp-Param-Greeting: =?base64?SGVsbG8sIOS4lueVjA==?=` |
| `" padded "` | 首尾空格 | `Mcp-Param-Text: =?base64?IHBhZGRlZCA=?=` |
| `"line1\nline2"` | 含换行 | `Mcp-Param-Text: =?base64?bGluZTEKbGluZTI=?=` |
| `"=?base64?literal?="` | 匹配哨兵模式 | `Mcp-Param-Val: =?base64?PT9iYXNlNjQ/bGl0ZXJhbD89?=` |

[rfc9110-values]: https://datatracker.ietf.org/doc/html/rfc9110#name-field-values

#### 客户端行为（Client Behavior）

通过 HTTP 传输构造 `tools/call` 请求时，客户端**必须（MUST）**：

1. 从请求体中提取所有标准标头的值（如 `method`、`params.name`、`params.uri`）。
2. 为请求附加 `Mcp-Method` 标头，以及（如适用）`Mcp-Name` 标头。
3. 检查工具的 `inputSchema` 中带 `x-mcp-header` 标注的属性，提取每个标注属性精确属性路径上的值；无值时省略该标头（见[Schema 扩展](#schema-扩展schema-extension)）。
4. 按[值编码](#值编码value-encoding)规则对各值编码。
5. 为请求附加 `Mcp-Param-{Name}: {Value}` 标头。

若服务器因必需的 `Mcp-Param-*` 标头缺失或与请求体不匹配，以 [`HeaderMismatch`](#服务器校验server-validation) 错误拒绝请求，客户端**应该（SHOULD）**调用 `tools/list` 检查工具 `inputSchema` 是否变化，然后携带适当标头重试原始请求。

#### 自定义标头的服务器行为（Server Behavior for Custom Headers）

不识别某个 `Mcp-Param-{Name}` 标头的中间服务器**必须（MUST）**按 [HTTP Semantics RFC][http-semantics] 的要求转发该标头，其余情况下忽略它。

对于带有已识别 `Mcp-Param-{Name}` 标头但含非法字符的请求，服务器**必须（MUST）**拒绝（见[值编码](#值编码value-encoding)）。

任何处理消息体的服务器**必须（MUST）**校验编码后的标头值（若为 Base64 编码则先解码）与请求体中对应值一致。任何校验失败时，服务器**必须（MUST）**以 HTTP 状态码 `400 Bad Request` 和 JSON-RPC 错误码 `-32020`（`HeaderMismatch`）拒绝请求。

| 场景 | 客户端行为 | 服务器行为 |
| :--- | :--- | :--- |
| 提供了参数值 | 客户端**必须**包含该标头 | 服务器**必须**校验标头与请求体一致 |
| 参数值为 `null` | 客户端**必须**省略该标头 | 服务器**禁止**期待该标头 |
| 参数不在 arguments 中 | 客户端**必须**省略该标头 | 服务器**禁止**期待该标头 |
| 客户端省略标头但请求体中有值 | 不合规客户端 | 服务器**必须**拒绝请求 |

[http-semantics]: https://www.rfc-editor.org/rfc/rfc9110.html#name-field-names

### 大小写敏感性（Case Sensitivity）

标头名（在 [RFC 9110][rfc9110-names] 中称为「字段名」）不区分大小写。客户端与服务器**必须（MUST）**对标头名进行不区分大小写的比较。标头*值*（例如方法名）则区分大小写。

[rfc9110-names]: https://datatracker.ietf.org/doc/html/rfc9110#name-field-names

### 服务器校验（Server Validation）

处理请求体的服务器**必须（MUST）**拒绝标头中指定的值与请求体中对应值不一致的请求。这可防止网络的不同组件依赖不同事实来源时产生安全漏洞（例如负载均衡器按标头路由，而 MCP 服务器按请求体执行）。

> [!NOTE]
>
> 校验整数参数值时，服务器**应该（SHOULD）**按数值而非字符串比较标头值与请求体值（如 `42.0` 与 `42` 视为相等）。

因标头校验失败而拒绝请求时，服务器**必须（MUST）**返回 HTTP 状态码 `400 Bad Request`，且**必须（MUST）**包含使用以下错误码的 JSON-RPC 错误响应：

| 码 | 名称 | 描述 |
| :--- | :--- | :--- |
| `-32020` | [`HeaderMismatch`](https://modelcontextprotocol.io/specification/2026-07-28/schema#headermismatcherror) | HTTP 标头与请求体中对应值不匹配，或必需标头缺失/格式错误。 |

该错误码分配自 MCP 规范为协议定义错误保留的子区间。参见[[03-基础协议]]的「错误码」。

**错误响应示例：**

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

校验失败条件包括：

* 缺少必需的标准标头（`MCP-Protocol-Version`、`Mcp-Method`、`Mcp-Name`）。
* 标头值与请求体中对应值不匹配。对于允许 Base64 哨兵编码的标头（`Mcp-Name` 与 `Mcp-Param-{Name}`），服务器在与请求体值比较前**必须（MUST）**解码编码值（见[值编码](#值编码value-encoding)）。
* 标头值含非法字符。

> [!NOTE]
>
> 中间层**必须（MUST）**对校验失败返回适当的 HTTP 错误状态码（如 `400 Bad Request`），但不要求返回 JSON-RPC 错误响应。

> [!NOTE]
>
> 基于镜像标头强制执行策略的中间层（例如按租户路由或限流）**应该（SHOULD）**验证 `MCP-Protocol-Version` 标头所指示的版本是否需要标头—请求体校验。若版本较旧或标头缺失，中间层**应该（SHOULD）**拒绝该请求，而非信任未经校验的标头值。

> [!NOTE]
>
> [MRTR][mrtr] 重试与原始请求具有相同的 `Mcp-Method` 与 `Mcp-Name`。只有请求体中的 `inputResponses` 或 `requestState` 才将其标识为一次重试。

## 向后兼容（Backward Compatibility）

同时支持现代（逐请求元数据）MCP 版本与需要 `initialize` 握手的遗留版本的客户端，**可以（MAY）**先尝试发送一条现代请求，以检测服务器属于哪个时代。收到 `400 Bad Request` 时，客户端在回退前**应该（SHOULD）**检查响应体：现代服务器对 [`UnsupportedProtocolVersionError`][unsupported-version]、`MissingRequiredClientCapabilityError` 及标头校验失败同样返回 `400`。

* 若响应体包含可识别的现代 JSON-RPC 错误，说明服务器讲的是现代版 MCP——使用其公布的 `supported` 版本重试或修正请求，而**不要**回退。
* 若响应体为空或不是可识别的现代 JSON-RPC 错误，则回退到 `initialize`，后续请求沿用遗留版本继续。

时代模型与兼容矩阵见[[04-版本控制]]。

[lifecycle-compat]: https://modelcontextprotocol.io/specification/2026-07-28/basic/versioning#backward-compatibility-with-initialization-based-versions

### 较早的 Streamable HTTP 修订版（Earlier Streamable HTTP Revisions）

协议版本 `2025-03-26` 至 [`2025-11-25`](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports) 也使用 Streamable HTTP 传输，但形态不同：服务器可通过 `Mcp-Session-Id` 标头分配会话（以 HTTP DELETE 终止）；客户端可通过 HTTP GET 打开独立 SSE 流接收服务器发起的消息；服务器可在 SSE 流上发送 JSON-RPC *请求*；流可通过 `Last-Event-ID` 恢复。**这些机制均不属于本修订版。**

仅支持本修订版的服务器若收到来自旧客户端的此类流量，**应该（SHOULD）**按如下方式响应：

* 对 MCP 端点的 HTTP GET 或 DELETE：返回 `405 Method Not Allowed`。
* 对请求中的 `Mcp-Session-Id` 标头：忽略它，不签发也不回显会话 ID。
* 对 `Last-Event-ID` 标头：忽略它；流不可恢复。

需要与讲这些协议版本的对端互操作的服务器与客户端，除上述版本协商回退外，还需实现相应修订版描述的行为（例如 [2025-11-25：Streamable HTTP](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports#streamable-http)）。

### HTTP+SSE 传输（2024-11-05）

> [!WARNING]
>
> **已废弃**：协议版本 2024-11-05 的 \[HTTP+SSE 传输]\[http-sse] 自协议版本 `2025-03-26` 起已废弃，并依据[特性生命周期策略](https://modelcontextprotocol.io/community/feature-lifecycle.md#deprecating-a-feature)归类为 Deprecated（[SEP-2596](https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2596)）。新实现**不应该（SHOULD NOT）**采用它；现有实现**应该（SHOULD）**迁移至 [Streamable HTTP](https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/streamable-http)。它在未来修订版中具备移除资格；参见[[04-版本控制]]。

客户端与服务器可按如下方式保持与已废弃 [HTTP+SSE 传输][http-sse]（来自协议版本 2024-11-05）的向后兼容：

希望支持旧客户端的**服务器**应：

* 继续同时托管旧传输的 SSE 与 POST 端点，并与 Streamable HTTP 传输定义的新「MCP 端点」并存。
  * 也可以合并旧 POST 端点与新 MCP 端点，但这可能引入不必要的复杂度。

希望支持旧服务器的**客户端**应：

1. 接受用户提供的 MCP 服务器 URL，它可能指向使用旧传输或新传输的服务器。
2. 尝试按上述 `Accept` 标头向该服务器 URL POST 一条请求：
   * 若成功，客户端可假定这是一台支持新 Streamable HTTP 传输的服务器。
   * 若失败并伴随 HTTP 状态码 `400 Bad Request`、`404 Not Found` 或 `405 Method Not Allowed`，**且**响应体不是可识别的现代 JSON-RPC 错误（现代服务器会对不支持的版本、未知方法或标头校验失败返回此类错误）：
     * 向该服务器 URL 发起 GET 请求，预期这将打开一条 SSE 流并以 `endpoint` 事件作为首个事件。
     * 当 `endpoint` 事件到达时，客户端可假定这是一台运行旧 HTTP+SSE 传输的服务器，并应在后续所有通信中使用该传输。

---

## 🤖 AI 总结

**一句话结论**：这是实现改动最密集的一页——把传输彻底简化为无状态请求/响应，同时用标头镜像与一致性校验补足中间设备路由所需的信息。

1. **无状态化**：取消 `Mcp-Session-Id`、GET SSE 流与 `Last-Event-ID` 恢复；每个 JSON-RPC 请求独立 POST，响应为 JSON 或请求作用域 SSE；关闭该 SSE 流即表示取消。
2. **标头契约**：必填 `MCP-Protocol-Version`、`Mcp-Method`、`Mcp-Name`；原始类型参数经 `x-mcp-header` / `Mcp-Param-{name}` 镜像，复杂值使用 `=?base64?...?=` 哨兵编码。
3. **一致性硬约束**：标头与请求体必须匹配，违反时返回 HTTP 400 + `-32020 HeaderMismatch`；`Origin` 校验与本地只绑 `127.0.0.1` 用于防 DNS 重绑定。
4. **向后兼容**：探测旧 HTTP+SSE 服务器时，须同时检查 HTTP 400/404/405 **且**响应体不是可识别的现代 JSON-RPC 错误，再回退到 GET `endpoint` 事件流程。

---

📖 [[00-导航目录|返回导航目录]] ｜ ⬅️ 上一篇 [[06-交互模式-订阅]] ｜ ｜ 下一篇 [[08-授权-概述]] ➡️
