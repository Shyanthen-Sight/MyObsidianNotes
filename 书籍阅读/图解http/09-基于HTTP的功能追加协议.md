---
title: 第9章 基于HTTP的功能追加协议
tags: [图解HTTP, HTTP, cheatsheet, SPDY, WebSocket, HTTP2]
book: 图解HTTP
chapter: 9
---

# 9️⃣ 基于HTTP的功能追加协议

> [!quote] 一句话核心
> HTTP 有"单请求、无状态、明文、头部冗余"等瓶颈，于是冒出 **SPDY（提速）、WebSocket（全双工）、HTTP/2.0（下一代）、WebDAV（远程文件管理）** 来补位。

📖 [[书籍阅读/图解http/00-导航目录|返回导航目录]] ｜ ⬅️ 上一章 [[08-确认访问用户身份的认证|确认访问用户身份的认证]] ｜ 下一章 [[10-构建Web内容的技术|构建Web内容的技术]] ➡️

---

## 🧠 本章知识树

```mermaid
mindmap
  root((追加协议))
    HTTP瓶颈
      单连接单请求
      头部冗余
      明文
      无法推送
    SPDY
      多路复用
      头部压缩
      服务器推送
    WebSocket
      全双工通信
      一次握手持久连接
    HTTP/2.0
      基于SPDY
      二进制帧
    WebDAV
      远程编辑文件
      新增方法状态码
```

## 🚧 HTTP 的瓶颈

```mermaid
flowchart TB
    A["HTTP/1.1 瓶颈"] --> B["一条连接只能一个请求<br/>并行需多连接"]
    A --> C["首部冗余且未压缩"]
    A --> D["服务器不能主动推送"]
    A --> E["每次请求都重复握手"]
```

## 📋 四大协议速记表

| 协议 | 目标 | 核心机制 | 记忆点 |
| :--- | :--- | :--- | :--- |
| **SPDY** | 消除 HTTP 瓶颈 | 多路复用、头部压缩、服务器推送、优先级 | HTTP/2 的前身 |
| **WebSocket** | 浏览器全双工通信 | 一次握手升级协议，持久双向 | 实时聊天/推送 |
| **HTTP/2.0** | 下一代 HTTP | 基于 SPDY：二进制分帧、多路复用、推送 | 更快更安全 |
| **WebDAV** | 远程管理 Web 服务器文件 | 扩展 HTTP/1.1，新增方法 | 在线文档协作 |

## 🔄 WebSocket 全双工通信

```mermaid
sequenceDiagram
    participant C as 浏览器
    participant S as 服务器
    C->>S: HTTP 请求 + Upgrade: websocket（握手）
    S-->>C: 101 Switching Protocols
    C<->>S: 建立连接后双向实时通信（不再走HTTP）
```

| 特性 | 说明 |
| :--- | :--- |
| 握手 | 借 HTTP 完成，响应 101 |
| 之后 | 独立协议，双向通信 |
| 优势 | 服务器可主动推数据，无需轮询 |

## 🗂️ WebDAV 新增方法与状态码

| 类型 | 内容 |
| :--- | :--- |
| 新增方法 | `PUT`、`DELETE`、`PROPFIND`、`PROPPATCH`、`MKCOL`、`COPY`、`MOVE`、`LOCK`、`UNLOCK` |
| 新增状态码 | `102 Processing`、`207 Multi-Status`、`422 Unprocessable Entity`、`423 Locked`、`424 Failed Dependency` |

## 📊 易混对比

| 对比 | SPDY / HTTP2 | WebSocket |
| :--- | :--- | :--- |
| 定位 | 优化 HTTP 请求响应 | 独立的双向通信协议 |
| 用途 | 加速网页加载 | 实时交互（聊天/游戏） |
| 关系 | 传输层优化 | 握手后脱离 HTTP |

> [!quote]- 速记口诀（点击展开）
> - **SPDY 三板斧**：多路复用、首部压缩、服务器推送。
> - **WebSocket**：一次握手（101），双向通话，实时神器。
> - **HTTP/2.0 = SPDY 标准化**：二进制分帧是最大变化。
> - **WebDAV** = 让 HTTP 能像网盘一样增删改查文件。

---

📖 [[书籍阅读/图解http/00-导航目录|返回导航目录]] ｜ ⬅️ 上一章 [[08-确认访问用户身份的认证|确认访问用户身份的认证]] ｜ 下一章 [[10-构建Web内容的技术|构建Web内容的技术]] ➡️
