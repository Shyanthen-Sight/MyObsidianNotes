---
title: 25 服务端：Resources（资源）
tags: [MCP, 官方文档, 规范翻译]
source: https://modelcontextprotocol.io/specification/2026-07-28/server/resources
spec_version: 2026-07-28
translated: 2026-12-28
---

# Resources（资源）

> [!quote] 原文出处
> https://modelcontextprotocol.io/specification/2026-07-28/server/resources

⬅️ [[24-服务端-Prompts]] ｜ 🏠 [[00-导航与整体分析]] ｜ [[26-服务端-Tools]] ➡️

---

模型上下文协议（MCP）为服务器向客户端暴露资源提供了标准化方式。资源允许服务器共享为语言模型提供上下文的数据，例如文件、数据库模式或应用专有信息。每个资源由 [URI](https://datatracker.ietf.org/doc/html/rfc3986) 唯一标识。

> [!NOTE]
>
> 为简洁起见，本页的请求示例省略了 `_meta` 请求元数据（`io.modelcontextprotocol/protocolVersion`、`io.modelcontextprotocol/clientInfo` 与 `io.modelcontextprotocol/clientCapabilities`）。每个请求**必须（MUST）**包含必需的 `_meta` 字段；见 [[05-基础协议]] 的 `_meta` 一节。

## 用户交互模型（User Interaction Model）

MCP 中的资源被设计为**应用驱动（application-driven）**，由宿主应用决定如何根据自身需要纳入上下文。

例如，应用可以：

* 通过树状或列表视图的 UI 元素暴露资源，供显式选择
* 允许用户搜索与过滤可用资源
* 基于启发式规则或 AI 模型的选择实现自动上下文纳入

![资源上下文选择器示例](https://mintcdn.com/mcp/UAHvrCg8SwnAZwI3/specification/2026-07-28/server/resource-picker.png?fit=max&auto=format&n=UAHvrCg8SwnAZwI3&q=85&s=e2aa63c0e97d97eff5da87bdd3c2260e)

不过，实现者可自由通过任何适合自身需求的界面模式暴露资源——协议本身不强制任何特定的用户交互模型。

## 能力（Capabilities）

支持资源的服务器**必须（MUST）**声明 `resources` 能力：

```json
{
  "capabilities": {
    "resources": {
      "listChanged": true,
      "subscribe": true
    }
  }
}
```

该能力支持两个可选特性：

* `listChanged`：当可用资源列表变化时，服务器是否会发出通知。
* `subscribe`：服务器是否支持针对通过 `subscriptions/listen` 使用 `resourceSubscriptions` 过滤器所请求资源的特定资源更新通知。

服务器可以独立、同时或均不通告这两个特性。

若两个特性都不支持，服务器可以省略这两个字段：

```json
{
  "capabilities": {
    "resources": {}
  }
}
```

声明了 `resources` 能力的服务器**必须（MUST）**响应 `resources/list` 请求，返回当前对请求客户端可用的资源集合。该集合**可以（MAY）**为空，也**可以（MAY）**随时间变化（见「列表变更通知」），但**禁止（MUST NOT）**按连接不同而变化，也**禁止**作为该连接上其他请求的副作用而变化。该集合**可以（MAY）**随请求所携带的授权而变化——例如只返回调用者已授予的 scope 所允许的资源——因为凭据是逐请求输入，而非连接状态。

## 协议消息（Protocol Messages）

### 列出资源（Listing Resources）

为发现可用资源，客户端发送 `resources/list` 请求。该操作支持[[30-服务端工具-分页|分页]]与[[27-服务端工具-缓存|缓存]]。

**请求：**

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "resources/list",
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
    "resources": [
      {
        "uri": "file:///project/src/main.rs",
        "name": "main.rs",
        "title": "Rust Software Application Main File",
        "description": "Primary application entry point",
        "mimeType": "text/x-rust",
        "icons": [
          {
            "src": "https://example.com/rust-file-icon.png",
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

### 读取资源（Reading Resources）

为获取资源内容，客户端发送 `resources/read` 请求。该操作支持[[27-服务端工具-缓存|缓存]]。

**请求：**

```json
{
  "jsonrpc": "2.0",
  "id": 2,
  "method": "resources/read",
  "params": {
    "uri": "file:///project/src/main.rs"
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
    "contents": [
      {
        "uri": "file:///project/src/main.rs",
        "mimeType": "text/x-rust",
        "text": "fn main() {\n    println!(\"Hello world!\");\n}"
      }
    ],
    "ttlMs": 60000,
    "cacheScope": "private"
  }
}
```

服务器**可以（MAY）**在单次 `resources/read` 响应中返回多个资源内容。例如，读取目录资源时可返回若干文件的内容。

服务器**可以（MAY）**以 [`InputRequiredResult`](https://modelcontextprotocol.io/specification/2026-07-28/basic/patterns/mrtr#inputrequiredresult) 响应 `resources/read`，表示在读取资源前还需要额外输入。这遵循[[08-交互模式-MRTR|多轮往返请求（MRTR）]]机制。重试请求时，客户端在请求参数中带上 `inputResponses`，以及服务器提供的 `requestState`。

或者，若 `uri` 的 scheme 为 `https://`，客户端可以直接从 Web 获取该资源。更多信息见「常见 URI 方案」一节的 `https://` 部分。

### 资源模板（Resource Templates）

资源模板允许服务器使用 [URI 模板（RFC 6570）](https://datatracker.ietf.org/doc/html/rfc6570)暴露参数化资源。其参数可通过[[28-服务端工具-补全|补全 API]]自动补全。该操作支持[[30-服务端工具-分页|分页]]与[[27-服务端工具-缓存|缓存]]。

**请求：**

```json
{
  "jsonrpc": "2.0",
  "id": 3,
  "method": "resources/templates/list",
  "params": {
    "cursor": "optional-cursor-value"
  }
}
```

**响应：**

```json
{
  "jsonrpc": "2.0",
  "id": 3,
  "result": {
    "resultType": "complete",
    "resourceTemplates": [
      {
        "uriTemplate": "file:///{path}",
        "name": "Project Files",
        "title": "📁 Project Files",
        "description": "Access files in the project directory",
        "mimeType": "application/octet-stream",
        "icons": [
          {
            "src": "https://example.com/folder-icon.png",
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

### 列表变更通知（List Changed Notification）

当可用资源列表发生变化时，声明了 `listChanged` 能力的服务器**应该（SHOULD）**向已打开带 `resourcesListChanged: true` 过滤器的 [`subscriptions/listen`](https://modelcontextprotocol.io/specification/2026-07-28/basic/patterns/subscriptions) 流的客户端发送通知：

```json
{
  "jsonrpc": "2.0",
  "method": "notifications/resources/list_changed",
  "params": {
    "_meta": {
      "io.modelcontextprotocol/subscriptionId": "listen-1"
    }
  }
}
```

### 订阅（Subscriptions）

客户端通过发送 [`subscriptions/listen`](https://modelcontextprotocol.io/specification/2026-07-28/schema.md#subscriptionslistenrequest) 请求（在 `notifications.resourceSubscriptions` 中列出资源 URI）来订阅特定资源的变更通知。每当被监视的资源发生变化时，服务器就在所得流上投递 `notifications/resources/updated`：

```json
{
  "jsonrpc": "2.0",
  "method": "notifications/resources/updated",
  "params": {
    "_meta": { "io.modelcontextprotocol/subscriptionId": 4 },
    "uri": "file:///project/src/main.rs"
  }
}
```

完整的协议机制（确认、`subscriptionId` 关联与取消）见 [[09-交互模式-订阅]]。

## 消息流（Message Flow）

```mermaid
sequenceDiagram
    participant Client
    participant Server

    Note over Client,Server: Resource Discovery
    Client->>Server: resources/list
    Server-->>Client: List of resources

    Note over Client,Server: Resource Template Discovery
    Client->>Server: resources/templates/list
    Server-->>Client: List of resource templates

    Note over Client,Server: Resource Access
    Client->>Server: resources/read
    Server-->>Client: Resource contents

    Note over Client,Server: Subscribe to changes
    Client->>Server: subscriptions/listen (resourceSubscriptions)
    Server--)Client: notifications/subscriptions/acknowledged

    Note over Client,Server: Resource updated
    Server--)Client: notifications/resources/updated
    Client->>Server: resources/read
    Server-->>Client: Updated contents
```

## 数据类型（Data Types）

### Resource

资源定义包含：

* `uri`：资源的唯一标识符
* `name`：资源名称
* `title`：可选，供展示用的可读性名称
* `description`：可选描述
* `icons`：可选，用于用户界面展示的图标数组
* `mimeType`：可选 MIME 类型
* `annotations`：可选[[25-服务端-Resources#annotations|注解]]
* `size`：可选，以字节为单位的大小

### Resource Template

资源模板定义包含：

* `uriTemplate`：用于构造资源 URI 的 [URI 模板](https://datatracker.ietf.org/doc/html/rfc6570)
* `name`：资源模板名称
* `title`：可选，供展示用的可读性名称
* `description`：可选描述
* `icons`：可选，用于用户界面展示的图标数组
* `mimeType`：可选 MIME 类型，仅当匹配该模板的所有资源具有相同类型时才包含
* `annotations`：可选[[25-服务端-Resources#annotations|注解]]

### Resource Contents

资源可以包含文本或二进制数据：

#### 文本内容（Text Content）

```json
{
  "uri": "file:///example.txt",
  "mimeType": "text/plain",
  "text": "Resource content"
}
```

#### 二进制内容（Binary Content）

```json
{
  "uri": "file:///example.png",
  "mimeType": "image/png",
  "blob": "base64-encoded-data"
}
```

### Annotations（注解）

资源、资源模板与内容块支持可选注解，向客户端提示如何使用或展示该资源：

* **`audience`**：数组，指明该资源的目标受众。有效值为 `"user"` 与 `"assistant"`。例如 `["user", "assistant"]` 表示内容对两者都有用。
* **`priority`**：0.0 到 1.0 之间的数字，表示该资源的重要程度。1 表示「最重要」（实际上为必需），0 表示「最不重要」（完全可选）。
* **`lastModified`**：ISO 8601 格式时间戳，表示资源最后修改时间（例如 `"2025-01-12T15:00:58Z"`）。

带注解的资源示例：

```json
{
  "uri": "file:///project/README.md",
  "name": "README.md",
  "title": "Project Documentation",
  "mimeType": "text/markdown",
  "annotations": {
    "audience": ["user"],
    "priority": 0.8,
    "lastModified": "2025-01-12T15:00:58Z"
  }
}
```

客户端可利用这些注解：

* 按目标受众过滤资源
* 确定优先纳入上下文的资源
* 显示修改时间或按新旧排序

## 常见 URI 方案（Common URI Schemes）

协议定义了若干标准 URI 方案。该列表并非穷举——实现始终可以自由使用额外的自定义 URI 方案。

### `https://`

用于表示 Web 上可用的资源。

服务器**应该（SHOULD）**仅在客户端能够自行从 Web 获取并加载该资源（即无需通过 MCP 服务器读取）时使用此方案。

对于其他用例，服务器**应该（SHOULD）**优先使用其他 URI 方案或自定义方案，即使服务器本身将通过互联网下载资源内容。

### `file://`

用于标识行为类似文件系统的资源。但这些资源并不需要映射到真实的物理文件系统。

MCP 服务器**可以（MAY）**用 [XDG MIME 类型](https://specifications.freedesktop.org/shared-mime-info-spec/0.14/ar01s02.html#id-1.3.14)（如 `inode/directory`）标识 `file://` 资源，以表示没有标准 MIME 类型的非普通文件（例如目录）。

### `git://`

Git 版本控制集成。

### 自定义 URI 方案（Custom URI Schemes）

自定义 URI 方案**必须（MUST）**符合 [RFC3986](https://datatracker.ietf.org/doc/html/rfc3986)，并遵循上述指引。

## 错误处理（Error Handling）

若请求的资源不存在，服务器**必须（MUST）**返回错误码为 `-32602`（Invalid Params）的 JSON-RPC 错误。内部错误**应该（SHOULD）**返回 `-32603`。

为向后兼容，客户端**应该（SHOULD）**也接受 `-32002` 作为「资源未找到」错误，因为早期协议版本使用该错误码。

服务器**禁止（MUST NOT）**对不存在的资源返回空的 `contents` 数组。空数组具有歧义——它可能意味着资源存在但无内容，也可能意味着该资源根本不存在。

错误示例：

```json
{
  "jsonrpc": "2.0",
  "id": 5,
  "error": {
    "code": -32602,
    "message": "Resource not found",
    "data": {
      "uri": "file:///nonexistent.txt"
    }
  }
}
```

## 安全考量（Security Considerations）

1. 服务器**必须（MUST）**校验所有资源 URI
2. 对敏感资源**应该（SHOULD）**实施访问控制
3. 二进制数据**必须（MUST）**正确编码
4. 操作前**应该（SHOULD）**检查资源权限
5. 在提供 `file://` 资源时，服务器**必须（MUST）**净化文件路径以防目录穿越攻击

---

> [!info]- 📌 本篇要点分析
> Resources 承载「应用驱动的只读上下文」，2026-07-28 的变化集中在三处：其一，`resources` 能力的 `subscribe` 特性已与 `listChanged` 解耦，两者均通过统一的 [[09-交互模式-订阅|`subscriptions/listen`]] 过滤器工作（`resourceSubscriptions` / `resourcesListChanged`），取消与确认语义一并收拢；其二，`resources/read` 可返回 `InputRequiredResult` 走 [[08-交互模式-MRTR]]；其三，资源列表按逐请求授权过滤被明确允许。另一个容易踩坑的硬性要求是：**资源不存在时必须返回 `-32602` JSON-RPC 错误，禁止用空 `contents` 数组表达**，同时客户端应兼容旧码 `-32002`。另注意 `https://` URI 的语义约束：仅当客户端能自行取回时才使用该方案，避免把服务器代理下载伪装成可直接访问资源。
