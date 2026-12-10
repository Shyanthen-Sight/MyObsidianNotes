---
title: 第3章 HTTP报文内的HTTP信息
tags: [图解HTTP, HTTP, cheatsheet, 报文, 编码]
book: 图解HTTP
chapter: 3
---

# 3️⃣ HTTP报文内的HTTP信息

> [!quote] 一句话核心
> HTTP 报文 = **首部 + 空行 + 主体**；为了让传输又快又准，用**内容编码压缩**、**分块传输**切段、**多部分对象集合**装多种数据、**范围请求**取一部分、**内容协商**挑最合适的版本。

📖 [[书籍阅读/图解http/00-导航目录|返回导航目录]] ｜ ⬅️ 上一章 [[02-简单的HTTP协议|简单的HTTP协议]] ｜ 下一章 [[04-返回结果的HTTP状态码|返回结果的HTTP状态码]] ➡️

---

## 🧠 本章知识树

```mermaid
mindmap
  root((HTTP报文))
    报文结构
      请求报文
      响应报文
      首部 + 空行 + 主体
    编码压缩
      内容编码 gzip
      分块传输 chunked
    多部分对象集合
      multipart/form-data
      边界boundary
    范围请求
      Range 206
      断点续传
    内容协商
      Accept
      服务器/代理驱动
```

## 📐 报文结构（背下来）

```mermaid
flowchart TB
    subgraph 请求报文
        A1["请求行：GET / HTTP/1.1"]
        A2["请求首部：Host / Accept ..."]
        A3["空行 CRLF"]
        A4["报文主体（可选）"]
    end
    subgraph 响应报文
        B1["状态行：HTTP/1.1 200 OK"]
        B2["响应首部：Server / Content-Type ..."]
        B3["空行 CRLF"]
        B4["报文主体"]
    end
```

| 部分 | 请求报文 | 响应报文 |
| :--- | :--- | :--- |
| 第一行 | 请求行（方法+URI+版本） | 状态行（版本+状态码+原因短语） |
| 首部 | 请求首部/通用首部/实体首部 | 响应首部/通用首部/实体首部 |
| 分隔 | 空行（CRLF） | 空行（CRLF） |
| 主体 | 可有可无 | 通常有 |

## 🗜️ 编码与传输技术速记表

| 技术 | 作用 | 关键首部/码 |
| :--- | :--- | :--- |
| 报文主体 vs 实体主体 | 实体主体是报文主体的一部分，编码后两者不同 | — |
| 内容编码 | 压缩传输（gzip/deflate/br） | `Content-Encoding` |
| 分块传输编码 | 把主体切成多块逐步发送 | `Transfer-Encoding: chunked` |
| 多部分对象集合 | 一次发多份不同类型数据 | `multipart/form-data` + boundary |
| 范围请求 | 只请求资源的一部分 | `Range` + `206 Partial Content` |
| 内容协商 | 返回最合适的内容（语言/编码/字符集） | `Accept*` + `Vary` |

## 📦 多部分对象集合

```
Content-Type: multipart/form-data; boundary=----boundary

------boundary
Content-Disposition: form-data; name="file"; filename="a.jpg"
Content-Type: image/jpeg
（图片二进制数据）
------boundary--
```

## 🔀 内容协商的三种驱动方式

```mermaid
flowchart LR
    A["客户端带Accept头"] -->|服务器参考| B["服务器驱动协商"]
    A -->|透明返回给客户端| C["透明协商"]
    A -->|代理参与| D["代理驱动协商"]
```

## 📊 易混对比

| 对比 | 内容编码 | 分块传输编码 |
| :--- | :--- | :--- |
| 目的 | 压缩体积 | 分块逐步传输 |
| 首部 | `Content-Encoding` | `Transfer-Encoding` |
| 结果 | 实体被压缩 | 主体被切块 |

| 对比 | 报文主体 | 实体主体 |
| :--- | :--- | :--- |
| 定义 | HTTP 报文承载的数据 | 作为实体传输的原始数据 |
| 关系 | 编码后报文主体≠实体主体 | 编码前两者相同 |

> [!quote]- 速记口诀（点击展开）
> - **报文三段**：首部、空行、主体——空行是分界线。
> - **五大传输术**：压（内容编码）、块（分块）、包（多部分）、段（范围）、商（协商）。
> - 范围请求状态码是 **206**，配合 `Range` / `Content-Range`。

---

📖 [[书籍阅读/图解http/00-导航目录|返回导航目录]] ｜ ⬅️ 上一章 [[02-简单的HTTP协议|简单的HTTP协议]] ｜ 下一章 [[04-返回结果的HTTP状态码|返回结果的HTTP状态码]] ➡️
