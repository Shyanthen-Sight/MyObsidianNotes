---
title: 第2章 简单的HTTP协议
tags: [图解HTTP, HTTP, cheatsheet, 方法, Cookie]
book: 图解HTTP
chapter: 2
---

# 2️⃣ 简单的HTTP协议

> [!quote] 一句话核心
> HTTP 是客户端与服务器之间**请求-响应**的对话；它**无状态**（不记谁是谁），靠 **Cookie** 补记忆，靠**持久连接/管线化**省流量，靠 **8 种方法**下达操作命令。

📖 [[书籍阅读/图解http/00-导航目录|返回导航目录]] ｜ ⬅️ 上一章 [[01-了解Web及网络基础|了解Web及网络基础]] ｜ 下一章 [[03-HTTP报文内的HTTP信息|HTTP报文内的HTTP信息]] ➡️

---

## 🧠 本章知识树

```mermaid
mindmap
  root((HTTP协议))
    请求与响应
      客户端发请求
      服务器回响应
      请求报文 响应报文
    无状态
      不保存通信状态
      Cookie补状态
    请求URI
      定位服务器资源
      absolute-form
    8种方法
      GET POST PUT HEAD
      DELETE OPTIONS TRACE CONNECT
    持久连接
      keep-alive
      管线化 pipeline
    Cookie
      服务器发Set-Cookie
      客户端带上Cookie
```

## 🔄 请求-响应模型

```mermaid
sequenceDiagram
    participant C as 客户端
    participant S as 服务器
    C->>S: GET /index.html HTTP/1.1（请求报文）
    S-->>C: HTTP/1.1 200 OK + HTML（响应报文）
```

> 请求报文 = 请求行（方法+URI+版本）+ 首部 + 主体；响应报文 = 状态行 + 首部 + 主体。

## 📋 8 种 HTTP 方法速记表

| 方法 | 作用 | 记忆点 |
| :--- | :--- | :--- |
| **GET** | 获取资源 | 最常用，请求URI定位资源 |
| **POST** | 传输实体主体 | 提交数据，目的非获取响应主体 |
| **PUT** | 传输文件 | 像 FTP 上传，无验证机制少用 |
| **HEAD** | 获得报文首部 | 和 GET 一样但**不返回主体** |
| **DELETE** | 删除文件 | 与 PUT 相反，无验证少用 |
| **OPTIONS** | 询问支持的方法 | 返回 `Allow: GET,POST...` |
| **TRACE** | 追踪路径 | 回显请求，易引发 XST 攻击，少用 |
| **CONNECT** | 隧道协议连接代理 | 配合 SSL/TLS 加密传输 |

## 🍪 Cookie 状态管理流程

```mermaid
sequenceDiagram
    participant C as 客户端
    participant S as 服务器
    Note over C: 第1次请求（无Cookie）
    C->>S: 请求
    S-->>C: 响应 + Set-Cookie: id=123（服务器记住）
    Note over C: 第2次请求（自动带Cookie）
    C->>S: 请求 + Cookie: id=123
    S-->>C: 响应（认出是这个用户）
```

## 🔗 持久连接 & 管线化

```mermaid
flowchart TB
    subgraph 非持久["非持久连接（早期）"]
        A1["请求1"] --> A2["响应1"] --> A3["断开"] --> A4["请求2→重连..."]
    end
    subgraph 持久["持久连接 keep-alive"]
        B1["请求1→响应1→请求2→响应2 ... 保持TCP连接"]
    end
    subgraph 管线["管线化 pipelining"]
        C1["请求1→请求2→请求3 并行发出"] --> C2["响应1→响应2→响应3 顺序返回"]
    end
```

| 特性 | 说明 | 好处 |
| :--- | :--- | :--- |
| 持久连接 | 一次 TCP 连接多次请求响应，默认保持 | 减少握手/断开开销 |
| 管线化 | 多个请求并行发送，不必逐个等响应 | 更快，无需等待 |

## 📊 易混对比

| 对比 | GET | POST |
| :--- | :--- | :--- |
| 目的 | 获取资源 | 传输实体主体 |
| 参数位置 | URL 查询串（可见） | 报文主体 |
| 是否可缓存 | 通常可缓存 | 通常不缓存 |

| 对比 | HEAD | GET |
| :--- | :--- | :--- |
| 首部 | 相同 | 相同 |
| 主体 | **不返回** | 返回 |

> [!quote]- 速记口诀（点击展开）
> - **无状态**：HTTP "用完就忘"，Cookie 是"记忆贴纸"。
> - **8 方法口诀**：取(GET)传(POST)放(PUT)头(HEAD)删(DELETE)问(OPTIONS)追(TRACE)隧(CONNECT)。
> - 持久连接 = "一次握手，多次对话"；管线化 = "连发多问，依次答"。

---

📖 [[书籍阅读/图解http/00-导航目录|返回导航目录]] ｜ ⬅️ 上一章 [[01-了解Web及网络基础|了解Web及网络基础]] ｜ 下一章 [[03-HTTP报文内的HTTP信息|HTTP报文内的HTTP信息]] ➡️
