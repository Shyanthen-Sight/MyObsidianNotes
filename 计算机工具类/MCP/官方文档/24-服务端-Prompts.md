---
title: 24 服务端：Prompts（提示词模板）
tags: [MCP, 官方文档, 规范翻译]
source: https://modelcontextprotocol.io/specification/2026-07-28/server/prompts
spec_version: 2026-07-28
translated: 2026-12-28
---

# Prompts（提示词模板）

> [!quote] 原文出处
> https://modelcontextprotocol.io/specification/2026-07-28/server/prompts

⬅️ [[23-服务端-Discover]] ｜ 🏠 [[00-导航与整体分析]] ｜ [[25-服务端-Resources]] ➡️

---

模型上下文协议（MCP）为服务器向客户端暴露提示词模板提供了标准化方式。Prompts 允许服务器提供结构化的消息与指令，用于与语言模型交互。客户端可以发现可用的提示词、检索其内容，并提供参数对其进行定制。

> [!NOTE]
>
> 为简洁起见，本页的请求示例省略了 `_meta` 请求元数据（`io.modelcontextprotocol/protocolVersion`、`io.modelcontextprotocol/clientInfo` 与 `io.modelcontextprotocol/clientCapabilities`）。每个请求**必须（MUST）**包含必需的 `_meta` 字段；见 [[05-基础协议]] 的 `_meta` 一节。

## 用户交互模型（User Interaction Model）

Prompts 被设计为**用户控制（user-controlled）**，即服务器向客户端暴露它们，是希望由用户显式选择使用。这里指的是「谁决定何时使用提示词」，而非「谁编写其内容」——提示词内容由服务器定义。

通常，提示词通过用户在界面中主动发起的命令触发，便于用户自然地发现并调用可用提示词。

例如，以斜杠命令形式呈现：

![提示词以斜杠命令形式暴露的示例](https://mintcdn.com/mcp/UAHvrCg8SwnAZwI3/specification/2026-07-28/server/slash-command.png?fit=max&auto=format&n=UAHvrCg8SwnAZwI3&q=85&s=7ed7762fc5e3b4b32cba2a71ede48000)

不过，实现者可自由选择任何适合自身需求的界面模式来暴露提示词——协议本身不强制任何特定的用户交互模型。

## 能力（Capabilities）

支持提示词的服务器**必须（MUST）**在其 [`DiscoverResult`](https://modelcontextprotocol.io/specification/2026-07-28/schema#discoverresult) 中声明 `prompts` 能力：

```json
{
  "capabilities": {
    "prompts": {
      "listChanged": true
    }
  }
}
```

`listChanged` 表示当可用提示词列表发生变化时，服务器是否会发出通知。

声明了 `prompts` 能力的服务器**必须（MUST）**响应 `prompts/list` 请求，返回当前对请求客户端可用的提示词集合。该集合**可以（MAY）**为空，也**可以（MAY）**随时间变化（见「列表变更通知」），但**禁止（MUST NOT）**按连接不同而变化，也**禁止**作为该连接上其他请求的副作用而变化。该集合**可以（MAY）**随请求所携带的授权而变化——例如只返回调用者已授予的 scope 所允许的提示词——因为凭据是逐请求输入，而非连接状态。

## 协议消息（Protocol Messages）

### 列出提示词（Listing Prompts）

为获取可用提示词，客户端发送 `prompts/list` 请求。该操作支持[[30-服务端工具-分页|分页]]与[[27-服务端工具-缓存|缓存]]。

**请求：**

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "prompts/list",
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
    "prompts": [
      {
        "name": "code_review",
        "title": "Request Code Review",
        "description": "Asks the LLM to analyze code quality and suggest improvements",
        "arguments": [
          {
            "name": "code",
            "description": "The code to review",
            "required": true
          }
        ],
        "icons": [
          {
            "src": "https://example.com/review-icon.svg",
            "mimeType": "image/svg+xml",
            "sizes": ["any"]
          }
        ]
      }
    ],
    "nextCursor": "next-page-cursor",
    "ttlMs": 600000,
    "cacheScope": "public"
  }
}
```

### 获取提示词（Getting a Prompt）

为获取某个特定提示词，客户端发送 `prompts/get` 请求。其参数可通过[[28-服务端工具-补全|补全 API]]自动补全。

**请求：**

```json
{
  "jsonrpc": "2.0",
  "id": 2,
  "method": "prompts/get",
  "params": {
    "name": "code_review",
    "arguments": {
      "code": "def hello():\n    print('world')"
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
    "description": "Code review prompt",
    "messages": [
      {
        "role": "user",
        "content": {
          "type": "text",
          "text": "Please review this Python code:\ndef hello():\n    print('world')"
        }
      }
    ]
  }
}
```

服务器**可以（MAY）**以 [`InputRequiredResult`](https://modelcontextprotocol.io/specification/2026-07-28/basic/patterns/mrtr#inputrequiredresult) 响应 `prompts/get`，表示在解析该提示词前还需要额外输入。这遵循[[08-交互模式-MRTR|多轮往返请求（MRTR）]]机制。重试请求时，客户端在请求参数中带上 `inputResponses`，以及服务器提供的 `requestState`。

### 列表变更通知（List Changed Notification）

当可用提示词列表发生变化时，声明了 `listChanged` 能力的服务器**应该（SHOULD）**向已打开带 `promptsListChanged: true` 过滤器的 [`subscriptions/listen`](https://modelcontextprotocol.io/specification/2026-07-28/basic/patterns/subscriptions) 流的客户端发送通知：

```json
{
  "jsonrpc": "2.0",
  "method": "notifications/prompts/list_changed",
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
    participant Client
    participant Server

    Note over Client,Server: Discovery
    Client->>Server: prompts/list
    Server-->>Client: List of prompts

    Note over Client,Server: Usage
    Client->>Server: prompts/get
    Server-->>Client: Prompt content

    opt listChanged
      Client->>Server: subscriptions/listen (promptsListChanged: true)
      Server--)Client: notifications/subscriptions/acknowledged
      Note over Client,Server: Changes
      Server--)Client: notifications/prompts/list_changed
      Client->>Server: prompts/list
      Server-->>Client: Updated prompts
    end
```

## 数据类型（Data Types）

### Prompt

提示词定义包含：

* `name`：提示词的唯一标识符
* `title`：可选，供展示用的可读性名称
* `description`：可选，可读性描述
* `icons`：可选，用于用户界面展示的图标数组
* `arguments`：可选，用于定制的参数列表

### PromptMessage

提示词中的消息可包含：

* `role`：`"user"` 或 `"assistant"`，表示发言者
* `content`：以下内容类型之一：

> [!NOTE]
>
> 提示词消息中的所有内容类型都支持可选[[25-服务端-Resources#annotations|注解（annotations）]]，用于提供关于受众、优先级与修改时间的元数据。

#### 文本内容（Text Content）

文本内容表示纯文本消息：

```json
{
  "type": "text",
  "text": "The text content of the message"
}
```

这是自然语言交互中最常用的内容类型。

#### 图像内容（Image Content）

图像内容允许在消息中包含视觉信息：

```json
{
  "type": "image",
  "data": "base64-encoded-image-data",
  "mimeType": "image/png"
}
```

图像数据**必须（MUST）**经过 base64 编码，并包含有效的 MIME 类型。这使视觉上下文重要的多模态交互成为可能。

#### 音频内容（Audio Content）

音频内容允许在消息中包含音频信息：

```json
{
  "type": "audio",
  "data": "base64-encoded-audio-data",
  "mimeType": "audio/wav"
}
```

音频数据**必须（MUST）**经过 base64 编码，并包含有效的 MIME 类型。这使音频上下文重要的多模态交互成为可能。

#### 资源链接（Resource Links）

提示词消息**可以（MAY）**包含指向[[25-服务端-Resources|资源]]的链接，以便在不直接嵌入资源内容的情况下提供额外上下文或数据。此时，提示词消息返回一个可由客户端获取的 URI：

```json
{
  "type": "resource_link",
  "uri": "file:///project/src/main.rs",
  "name": "main.rs",
  "description": "Primary application entry point",
  "mimeType": "text/x-rust"
}
```

资源链接支持与常规资源相同的[[25-服务端-Resources#annotations|资源注解]]，帮助客户端理解如何使用它们。

#### 嵌入资源（Embedded Resources）

嵌入资源允许在消息中直接引用服务器端资源：

```json
{
  "type": "resource",
  "resource": {
    "uri": "resource://example",
    "mimeType": "text/plain",
    "text": "Resource content"
  }
}
```

资源可以是文本数据或二进制（`blob`）数据，且**必须（MUST）**包含：

* 有效的资源 URI
* 相应的 MIME 类型
* 文本内容或 base64 编码的 blob 数据

嵌入资源使提示词能够把服务器管理的内容（如文档、代码示例或其他参考资料）无缝纳入对话流程。

## 错误处理（Error Handling）

对于常见失败情形，服务器**应该（SHOULD）**返回标准 JSON-RPC 错误：

* 无效的提示词名称：`-32602`（Invalid params）
* 缺少必需参数：`-32602`（Invalid params）
* 内部错误：`-32603`（Internal error）

## 实现考量（Implementation Considerations）

1. 服务器**应该（SHOULD）**在处理前校验提示词参数
2. 客户端**应该（SHOULD）**对大型提示词列表处理分页
3. 双方**应该（SHOULD）**遵守能力协商

## 安全（Security）

实现**必须（MUST）**仔细校验所有提示词输入与输出，以防注入攻击或对资源的未授权访问。

---

> [!info]- 📌 本篇要点分析
> Prompts 是三原语中最轻量的「用户显式触发模板」，其协议 design 与 [[25-服务端-Resources]] 高度对称：能力声明 → 列表（分页 + 缓存）→ 获取 → 订阅变更通知。2026-07-28 新增的两个关键点值得注意：一是 `prompts/list` 的结果**可以按逐请求授权不同而不同**（因为凭据是逐请求输入，不是连接状态），这与旧版「按连接固定」的语义有实质区别；二是 `prompts/get` 可以返回 `InputRequiredResult`，走 [[08-交互模式-MRTR]] 补齐参数，而不必失败。五种内容类型（text / image / audio / resource_link / resource）均支持 annotations，且 `list_changed` 通知依赖 `subscriptions/listen` 的 `promptsListChanged` 过滤器而非旧版独立订阅方法。
