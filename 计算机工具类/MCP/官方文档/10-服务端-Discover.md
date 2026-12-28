---
title: 10 服务端：Discover
tags: [MCP, 官方文档, 完整翻译, 核心]
source: https://modelcontextprotocol.io/specification/2026-07-28
spec_version: 2026-07-28
translated: 2026-12-28
---

# 10 服务端：Discover

> [!quote] 一句话核心
> `server/discover` 是无状态逐请求协商的入口：请求体为空、协商信息全在 `_meta`，响应同时承载 `supportedVersions`、`capabilities`、`instructions` 与缓存提示 `ttlMs` / `cacheScope`。

📖 [[00-导航目录|返回导航目录]] ｜ ⬅️ 上一篇 [[09-客户端-Elicitation]] ｜ ｜ 下一篇 [[11-服务端-Tools]] ➡️

---

## 🧠 本篇知识树

```mermaid
mindmap
  root((server/discover))
    请求
      空 params
      _meta 版本+能力
    响应
      supportedVersions
      capabilities
      instructions
      ttlMs cacheScope
    约束
      服务器必须实现
      客户端可选调用
      serverInfo 不可信
    附加用途
      stdio 时代探测
```

---

## 📄 官方原文完整翻译

> [!quote] 原文出处
> https://modelcontextprotocol.io/specification/2026-07-28/server/discover

---

`server/discover` 允许客户端在发送任何其他请求之前，查询服务器支持的协议版本、能力集与身份信息。服务器**必须（MUST）**实现该方法。

## 请求（Request）

除标准 `_meta` 外，该请求不携带任何主体参数：

```json
{
  "jsonrpc": "2.0",
  "id": "discover-1",
  "method": "server/discover",
  "params": {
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

## 响应（Response）

服务器回复其支持的协议版本、能力与身份。该操作支持[[11-服务端-Tools|缓存]]。

```json
{
  "jsonrpc": "2.0",
  "id": "discover-1",
  "result": {
    "resultType": "complete",
    "supportedVersions": ["2026-07-28"],
    "capabilities": {
      "tools": {},
      "resources": {}
    },
    "_meta": {
      "io.modelcontextprotocol/serverInfo": {
        "name": "ExampleServer",
        "version": "1.0.0"
      }
    },
    "instructions": "This server provides weather and resource utilities.",
    "ttlMs": 3600000,
    "cacheScope": "public"
  }
}
```

## 何时调用（When to Call）

客户端调用 `server/discover` 是可选的——客户端可以直接内联调用任意 RPC，若服务器不支持所请求的版本，则处理 [`UnsupportedProtocolVersionError`](https://modelcontextprotocol.io/specification/2026-07-28/schema#unsupportedprotocolversionerror)。不过，`server/discover` 在以下两种场景中很有用：

* **展示服务器信息。** 客户端虽然不必调用 `server/discover` 才能使用服务器，但它是通过单次请求获取服务器身份、能力集与受支持版本的便捷途径。例如，客户端可依据单次 `server/discover` 响应展示服务器支持的能力，而无需分别用 `tools/list`、`prompts/list` 与 `resources/list` 请求逐一探测。
* **stdio 向后兼容探测。** 在 stdio 上，没有逐请求的 HTTP 状态码可用于驱动回退。同时支持现代（逐请求 `_meta`）与遗留（`initialize` 握手）服务器的客户端**应该（SHOULD）**先发送 `server/discover`；回退规则见 [[07-传输层-StreamableHTTP]] 的「向后兼容」一节。

完整版本选择流程见 [[04-版本控制]] 的「协议版本协商」。对于未知方法所返回的 HTTP 专有状态码，见 [[07-传输层-StreamableHTTP]] 中的「协议版本标头」一节。

## 数据类型（Data Types）

### DiscoverResult

发现结果包含：

* `supportedVersions`：服务器支持的协议版本。客户端**应该**从中选择一个用于后续请求。
* `capabilities`：服务器支持的能力（tools、resources、prompts 等）
* `_meta['io.modelcontextprotocol/serverInfo']`：服务器软件的名称与版本。服务器**应该（SHOULD）**包含该字段。
* `instructions`：可选的自然语言指引，指导 LLM 如何有效使用该服务器

> [!NOTE]
>
> `serverInfo` 由服务器自行上报，协议并不对其加以验证。它仅用于展示、日志记录与调试。客户端**不应该（SHOULD NOT）**据此改变自身行为，也**不应该（SHOULD NOT）**依赖它做出安全决策。

---

## 🤖 AI 总结

**一句话结论**：`server/discover` 取代了旧版 `initialize` 握手，是无状态协议下客户端了解服务器能力与版本的唯一正规入口。

1. **请求形态**：`params` 为空，所有协商信息位于 `_meta`（版本、客户端能力、可选 `clientInfo`）；服务器**必须**实现该方法，客户端调用是可选的。
2. **响应内容**：`supportedVersions`、`capabilities`、`instructions`，以及六个 `complete` 结果必带的缓存指令 `ttlMs` 与 `cacheScope`。
3. **信任边界**：`serverInfo` 属自报信息，客户端不得据此作出安全判断；能力集不随连接变化，只随逐请求凭证变化。
4. **附加价值**：在 stdio 传输上，`server/discover` 还兼任 Modern / Legacy 时代探测探针。

---

📖 [[00-导航目录|返回导航目录]] ｜ ⬅️ 上一篇 [[09-客户端-Elicitation]] ｜ ｜ 下一篇 [[11-服务端-Tools]] ➡️
