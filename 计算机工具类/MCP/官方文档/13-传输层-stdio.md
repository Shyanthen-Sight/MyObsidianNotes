---
title: 13 传输层：stdio
tags: [MCP, 官方文档, 规范翻译]
source: https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/stdio
spec_version: 2026-07-28
translated: 2026-12-28
---

# stdio

> [!quote] 原文出处
> https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/stdio

⬅️ [[12-传输层-概述]] ｜ 🏠 [[00-导航与整体分析]] ｜ [[14-传输层-StreamableHTTP]] ➡️

---

在 **stdio** 传输中，客户端将 MCP 服务器作为子进程启动。两端通过子进程的标准流通信：

* 服务器从 `stdin` 读取 JSON-RPC 消息，向 `stdout` 写入 JSON-RPC 消息。
* 每条消息是单个 JSON-RPC 请求、通知或响应。
* 消息以换行符分隔，且**禁止（MUST NOT）**包含内嵌换行符。
* 服务器**可以（MAY）**向 `stderr` 写入 UTF-8 字符串用于任何日志目的，包括信息、调试与错误消息。
* 客户端**可以（MAY）**捕获、转发或忽略服务器的 `stderr` 输出，且**不应该（SHOULD NOT）**假定 `stderr` 输出表示错误情形。
* 服务器**禁止（MUST NOT）**向 `stdout` 写入任何非合法 MCP 消息的内容。
* 客户端**禁止（MUST NOT）**向服务器的 `stdin` 写入任何非合法 MCP 消息的内容。

标准流是规范信道，但本绑定中除进程生命周期外，没有任何内容依赖它们。线格式（在可靠双向字节流上每行一条以换行符分隔的 JSON-RPC 消息）无需改动即可用于 Unix 域套接字、TCP 连接或任何类似信道。建立在此类流上的[自定义传输](https://modelcontextprotocol.io/specification/2026-07-28/basic/transports#custom-transports)**应该（SHOULD）**复用本页的成帧与消息规则；只有子进程相关方面（启动、`stderr`、通过关闭流来关闭、进程重启）需要信道对应的等价机制。

## 发送消息（Sending Messages）

客户端通过向服务器的 `stdin` 写入 JSON-RPC *请求*与*通知*来发送消息，每行一条。客户端**禁止（MUST NOT）**写入 JSON-RPC *响应*。

## 接收消息（Receiving Messages）

客户端从 `stdout` 读取服务器消息，每行一条。所有消息共享这一条信道；不存在按请求划分的流。

服务器写入三类消息：

1. 对客户端请求的*响应*，通过 JSON-RPC `id` 关联。
2. 与进行中请求相关的*通知*，例如 `notifications/progress` 与 `notifications/message`。
3. 为活动的 [`subscriptions/listen`][subscriptions-listen] 请求投递的*通知*。客户端**必须（MUST）**使用 `_meta` 中的 `io.modelcontextprotocol/subscriptionId` 字段关联这些通知；参见 [`SubscriptionsListenRequest`][subscriptions-listen-request]。

服务器**禁止（MUST NOT）**向 `stdout` 写入 JSON-RPC *请求*。服务器到客户端的交互通过 [`InputRequiredResult`][mrtr-input-required] 答复承载；参见[[08-交互模式-MRTR]]。

[mrtr]: https://modelcontextprotocol.io/specification/2026-07-28/basic/patterns/mrtr

[mrtr-input-required]: https://modelcontextprotocol.io/specification/2026-07-28/basic/patterns/mrtr#inputrequiredresult

[subscriptions-listen]: https://modelcontextprotocol.io/specification/2026-07-28/basic/patterns/subscriptions

[subscriptions-listen-request]: https://modelcontextprotocol.io/specification/2026-07-28/schema#subscriptionslistenrequest

## 请求元数据（Request Metadata）

stdio 传输的所有请求元数据都内联在 JSON-RPC 消息体中。协议版本、逐请求能力与可选的客户端身份位于 [`_meta.io.modelcontextprotocol/*`][meta-fields]；方法名与参数位于 JSON-RPC 规定的位置。不存在标头层。

[meta-fields]: https://modelcontextprotocol.io/specification/2026-07-28/basic#_meta

## 取消（Cancellation）

要取消进行中的请求，客户端**必须（MUST）**发送引用该请求 ID 的 `notifications/cancelled` 通知。由于 stdio 是单一共享双向信道，没有可按请求关闭的流。服务器**应该（SHOULD）**在可行时尽快停止对被取消请求的工作，且**禁止（MUST NOT）**再为其发送任何消息。完整规则见[[10-交互模式-取消]]。

[cancellation]: https://modelcontextprotocol.io/specification/2026-07-28/basic/patterns/cancellation

## 关闭（Shutdown）

客户端**应该（SHOULD）**按以下步骤发起关闭：

1. 关闭通往子进程（服务器）的输入流。
2. 等待服务器退出。
3. 若服务器未在合理时间内退出，则使用适合操作系统的机制强制终止进程。

在 POSIX 系统上，强制终止通常从 [`SIGTERM`][sigterm] 升级到 `SIGKILL`。在 Windows 上，由于没有 POSIX 信号，客户端可使用 [`TerminateProcess`][terminateprocess] 或 [Job Objects][job-objects]。

当标准输入被关闭或读取返回文件结束（EOF）时，服务器**应该（SHOULD）**迅速退出。这是首要的优雅关闭信号，也是唯一可移植的信号，遵守它可减少强制终止的需要。

服务器**可以（MAY）**通过关闭通往客户端的输出流并退出，主动发起关闭。

## 意外终止（Unexpected Termination）

若服务器进程意外退出，客户端**应该（SHOULD）**重启它。由于协议是无状态的，任何进行中的请求都会直接丢失，客户端可在新进程上重试。活动的 [`subscriptions/listen`][subscriptions-listen] 流在重启后也必须重新建立。

[sigterm]: https://pubs.opengroup.org/onlinepubs/9699919799/basedefs/signal.h.html

[terminateprocess]: https://learn.microsoft.com/windows/win32/api/processthreadsapi/nf-processthreadsapi-terminateprocess

[job-objects]: https://learn.microsoft.com/windows/win32/procthread/job-objects

## 向后兼容（Backward Compatibility）

同时支持现代（逐请求元数据）MCP 版本与需要 `initialize` 握手的遗留版本的客户端，在发送任何其他请求前**应该（SHOULD）**用 [`server/discover`][server-discover] 探测，并在 `_meta` 中设置其首选现代版本。探测有三种可能结果：

* 服务器返回 `DiscoverResult`：服务器是现代服务器。从 `supportedVersions` 中选择双方都支持的版本并继续。
* 服务器返回可识别的现代 JSON-RPC 错误，如 [`UnsupportedProtocolVersionError`][unsupported-version]：服务器是现代服务器，但不支持所请求的版本。使用它公布的 `supported` 列表中的某个版本。**不要**回退到 `initialize`。
* 服务器返回任何其他错误，或在合理超时内未响应：服务器是遗留服务器。回退到 `initialize` 握手。

回退**禁止（MUST NOT）**绑定到某一个特定错误码：遗留服务器对未知的 `initialize` 前请求，会以实现自定义的错误（常见为 `-32601` 或 `-32602`）作答，或干脆不响应。

仅支持现代版本的客户端不需要探测，但仍**推荐（RECOMMENDED）**探测：某些遗留服务器并不校验请求是否在 `initialize` 之后到达，会按遗留语义处理时代歧义的方法（如 `tools/call`）。探测能带来确定性的失败，而非误执行。

时代模型与兼容矩阵参见[[06-版本控制]]。

[server-discover]: https://modelcontextprotocol.io/specification/2026-07-28/schema#discoverrequest

[unsupported-version]: https://modelcontextprotocol.io/specification/2026-07-28/schema#unsupportedprotocolversionerror

[lifecycle-compat]: https://modelcontextprotocol.io/specification/2026-07-28/basic/versioning#backward-compatibility-with-initialization-based-versions

---

> [!info]- 📌 本篇要点分析
> stdio 的线格式就是「每行一条 UTF-8 JSON-RPC，禁止内嵌换行，`stdout` 只准写合法 MCP 消息」，`stderr` 专用于日志且不可当作出错信号。取消靠通知，关闭靠关闭 stdin + 等待退出。服务器崩溃后可直接重试，订阅必须重建。向后兼容探测的关键是**按「是否可识别现代错误」分类**，而非按单个错误码。
