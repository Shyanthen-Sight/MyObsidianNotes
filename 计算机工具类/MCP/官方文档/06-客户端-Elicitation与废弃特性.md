---
title: 06 客户端 Elicitation 与废弃特性
tags: [MCP, 官方文档, Elicitation, 废弃特性]
source: https://modelcontextprotocol.io/specification/2026-07-28/specification/client
spec_version: 2026-07-28
---

# 6️⃣ 客户端 Elicitation 与废弃特性

> [!quote] 一句话核心
> `Elicitation` 是 `2026-07-28` **唯一活跃**的客户端特性，且完全走 [[03-交互模式|MRTR]]；表单模式只收非敏感扁平数据，URL 模式专用于带外敏感交互，必须核实「打开 URL 的人 = 发起请求的人」。

📖 [[计算机工具类/MCP/官方文档/00-导航目录|返回导航目录]] ｜ ⬅️ 上一篇 [[05-授权与安全|05 授权与安全]] ｜ 下一篇 [[07-服务端-三原语与工具页|07 服务端三原语]] ➡️

---

## 🧠 本篇知识树

```mermaid
mindmap
  root((客户端特性))
    Elicitation 活跃
      表单模式
        扁平基本类型 多选枚举
        严禁索要凭据
      URL 模式
        带外敏感交互
        不得预取 展示完整 URL
        核实打开者身份
      三动作 accept decline cancel
    废弃三项 SEP-2577
      Roots → 工具参数/URI/配置
      Sampling → 直连 LLM API
      Logging → stderr + OpenTelemetry
```

## 6.1 Elicitation 两种模式对照

| 维度 | 表单模式 `ElicitRequestFormParams` | URL 模式 `ElicitRequestURLParams` |
| :--- | :--- | :--- |
| 用途 | 补齐非敏感参数 | OAuth、凭据、支付等带外敏感交互 |
| Schema 约束 | 仅顶层基本类型（字符串/数字/布尔）与单/多选枚举；**禁嵌套对象与任意数组** | 不返回 `content` |
| 客户端义务 | 清晰展示字段与服务器身份，禁止索要密码/令牌 | **不得预取 URL**、展示完整 URL、用安全浏览器打开 |
| 服务器义务 | 只请求必要信息 | **必须核实打开 URL 的人 == 发起请求的人**，防钓鱼与账户接管 |

**三动作模型**：`accept`（同意，表单模式带 `content`）、`decline`（显式拒绝）、`cancel`（直接关闭）。显式拒绝与关闭必须区分。

## 6.2 废弃三项与迁移路径

| 废弃特性 | 原机制 | 迁移路径 |
| :--- | :--- | :--- |
| **Roots** | 客户端报告工作区根目录 | 直接通过工具参数、资源 URI 或服务器配置传递目录/文件；MRTR 下仍可见 `roots/list`，但特性已废弃 |
| **Sampling** | 服务器借客户端代理调用 LLM（无需持有 API Key） | 服务器直接集成 LLM 提供商 API；`includeContext` 的 `"thisServer"` / `"allServers"` 同步废弃 |
| **Logging** | `logging/setLevel` + `notifications/message` | stdio 写 `stderr`，结构化可观测性用 OpenTelemetry；过渡期至少 12 个月 |

> Sampling 的设计精华是「服务器不持有 LLM Key，通过客户端代理调用」，工具循环还要求 `tool_use` 与 `tool_result` 严格一一配对；虽然废弃，理解其消息约束对设计工具调用仍有参考价值。

---

📖 [[计算机工具类/MCP/官方文档/00-导航目录|返回导航目录]] ｜ ⬅️ 上一篇 [[05-授权与安全|05 授权与安全]] ｜ 下一篇 [[07-服务端-三原语与工具页|07 服务端三原语]] ➡️
