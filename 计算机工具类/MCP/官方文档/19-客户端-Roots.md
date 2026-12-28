---
title: 19 客户端特性：Roots（已废弃）
tags: [MCP, 官方文档, 规范翻译]
source: https://modelcontextprotocol.io/specification/2026-07-28/client/roots
spec_version: 2026-07-28
translated: 2026-12-28
---

# Roots

> [!quote] 原文出处
> https://modelcontextprotocol.io/specification/2026-07-28/client/roots

⬅️ [[18-授权-安全考量]] ｜ 🏠 [[00-导航与整体分析]] ｜ [[20-客户端-Sampling]] ➡️

---

> [!WARNING]
>
> **已废弃**：Roots 特性自协议版本 `2026-07-28` 起已废弃（[SEP-2577](https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2577)）。依据[特性生命周期策略](https://modelcontextprotocol.io/community/feature-lifecycle.md)，它在该修订版发布后至少保留十二个月后才具备移除资格。新实现**不应该（SHOULD NOT）**采用它；现有实现**应该（SHOULD）**迁移为通过工具参数、资源 URI 或服务器配置传递目录或文件。参见[[03-废弃特性]]。

模型上下文协议（MCP）提供标准化方式，让客户端向服务器暴露文件系统「根（roots）」。Roots 告知服务器客户端认为相关的目录与文件，以便服务器相应聚焦其操作。它们是**信息性指引而非访问控制机制**。协议不强制服务器停留在 roots 范围内。服务器可以向支持该特性的客户端请求 roots 列表。

## 用户交互模型（User Interaction Model）

MCP 中的 Roots 通常通过工作区或项目配置界面暴露。

例如，实现可提供工作区/项目选择器，允许用户选择服务器应可访问的目录与文件。这可以与从版本控制系统或项目文件自动检测工作区相结合。

不过，实现可自由采用任何适合其需求的界面模式——协议本身不强制任何特定用户交互模型。

## 能力（Capabilities）

支持 roots 的客户端**必须（MUST）**在每条请求的 `_meta.io.modelcontextprotocol/clientCapabilities` 中声明 `roots` 能力：

```json
{
  "_meta": {
    "io.modelcontextprotocol/clientCapabilities": {
      "roots": {}
    }
  }
}
```

## 协议消息（Protocol Messages）

### 列出 Roots（Listing Roots）

为了在处理客户端请求期间获取 roots，服务器发送一个包含 `roots/list` 请求的 `InputRequiredResult`：

**输入请求（在 [`InputRequiredResult.inputRequests`](https://modelcontextprotocol.io/specification/2026-07-28/basic/patterns/mrtr#inputrequests) 内传递）：**

```json
{
  "method": "roots/list"
}
```

**客户端结果（在重试请求的 `inputResponses` 内返回）：**

```json
{
  "roots": [
    {
      "uri": "file:///home/user/projects/myproject",
      "name": "My Project"
    }
  ]
}
```

## 消息流（Message Flow）

```mermaid
sequenceDiagram
    participant Server
    participant Client

    Note over Server,Client: Initial Request
    Client->>Server: tools/call(id: 1)
    Server-->>Client: InputRequiredResult(roots/list)
    Client->>Server: tools/call(id: 2, inputResponses{key: roots} + requestState)
```

## 数据类型（Data Types）

### Root

一个 root 定义包含：

* `uri`：root 的唯一标识符。在本规范中**必须（MUST）**是 `file://` URI。
* `name`：可选的人类可读名称，用于展示。

不同用例的 root 示例：

#### 项目目录

```json
{
  "uri": "file:///home/user/projects/myproject",
  "name": "My Project"
}
```

#### 多个仓库

```json
[
  {
    "uri": "file:///home/user/repos/frontend",
    "name": "Frontend Repository"
  },
  {
    "uri": "file:///home/user/repos/backend",
    "name": "Backend Repository"
  }
]
```

## 错误处理（Error Handling）

若发生错误，客户端无需携带错误消息重放初始调用，因为在 `InputRequiredResult` 模式下服务器并不等待响应。

## 安全考量（Security Considerations）

1. 客户端**必须（MUST）**：
   * 只暴露具有适当权限的 roots
   * 校验所有 root URI 以防止路径遍历
   * 实施适当的访问控制
   * 监控 root 可访问性

2. 服务器**应该（SHOULD）**：
   * 处理 roots 变得不可用的情形
   * 在操作期间尊重 root 边界
   * 对照所提供的 roots 校验所有路径

## 实现指南（Implementation Guidelines）

1. 客户端**应该（SHOULD）**：
   * 在向服务器暴露 roots 前提示用户同意
   * 提供清晰的 roots 管理界面
   * 暴露前校验 root 可访问性
   * 监控 root 变化

2. 服务器**应该（SHOULD）**：
   * 使用前检查 `roots` 能力
   * 在操作中尊重 root 边界
   * 适当缓存 root 信息

---

> [!warning]- 📌 本篇要点分析
> Roots 的协议机制已完全迁移到 MRTR：服务器在 `InputRequiredResult.inputRequests` 中放 `roots/list`，客户端重试时通过 `inputResponses` 回传，服务器不再主动发起请求。但特性本身在 `2026-07-28` 已废弃，迁移路径是直接通过工具参数、资源 URI 或服务器配置传递目录/文件；仅维护旧端点时参考本篇。
