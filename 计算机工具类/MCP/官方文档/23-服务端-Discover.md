---
title: 23 服务端：Discover（发现）
tags: [MCP, 官方文档, 规范翻译]
source: https://modelcontextprotocol.io/specification/2026-07-28/server/discover
spec_version: 2026-07-28
translated: 2026-12-28
---

# 发现（Discovery）

> [!quote] 原文出处
> https://modelcontextprotocol.io/specification/2026-07-28/server/discover

⬅️ [[22-服务端-概述]] ｜ 🏠 [[00-导航与整体分析]] ｜ [[24-服务端-Prompts]] ➡️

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

服务器回复其支持的协议版本、能力与身份。该操作支持[[27-服务端工具-缓存|缓存]]。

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
* **stdio 向后兼容探测。** 在 stdio 上，没有逐请求的 HTTP 状态码可用于驱动回退。同时支持现代（逐请求 `_meta`）与遗留（`initialize` 握手）服务器的客户端**应该（SHOULD）**先发送 `server/discover`；回退规则见 [[13-传输层-stdio]] 的「向后兼容」一节。

完整版本选择流程见 [[06-版本控制]] 的「协议版本协商」。对于未知方法所返回的 HTTP 专有状态码，见 [[14-传输层-StreamableHTTP]] 中的「协议版本标头」一节。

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

> [!info]- 📌 本篇要点分析
> `server/discover` 是 2026-07-28「无状态逐请求协商」得以落地的入口：**请求体为空、所有协商信息位于 `_meta`，响应同时承载 `supportedVersions`、`capabilities`、`instructions` 与缓存指令 `ttlMs`/`cacheScope`**。注意两点关键约束：一是服务器**必须**实现它，但客户端调用是可选的；二是 `serverInfo` 属于不可信自报信息，客户端不得据此做安全判断，这与 [[05-基础协议]] 中对 `_meta` 的信任边界一致。在 stdio 上它还兼任新旧时代探测探针（见 [[06-版本控制]]）。
