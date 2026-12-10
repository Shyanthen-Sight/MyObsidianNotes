---
title: 第6章 HTTP首部
tags: [图解HTTP, HTTP, cheatsheet, 首部字段]
book: 图解HTTP
chapter: 6
---

# 6️⃣ HTTP首部

> [!quote] 一句话核心
> 首部字段是 HTTP 报文里承载各类信息的"标签"，分**通用 / 请求 / 响应 / 实体**四大类，外加 **Cookie 专用首部**和**安全首部**；记住"字段名—作用"配对就能读懂大部分通信意图。

📖 [[书籍阅读/图解http/00-导航目录|返回导航目录]] ｜ ⬅️ 上一章 [[书籍阅读/图解http/05-与HTTP协作的Web服务器|与HTTP协作的Web服务器]] ｜ 下一章 [[07-确保Web安全的HTTPS|确保Web安全的HTTPS]] ➡️

---

## 🧠 本章知识树

```mermaid
mindmap
  root((HTTP首部))
    通用首部
      Cache-Control
      Connection Date Pragma
      Transfer-Encoding Via
    请求首部
      Accept系列 Host
      If系列 Range
      Referer User-Agent
    响应首部
      ETag Location
      Server Vary
      WWW-Authenticate
    实体首部
      Content系列
      Expires Last-Modified
    Cookie首部
      Set-Cookie Cookie
    其他安全首部
      X-Frame-Options
      X-XSS-Protection DNT
```

## 🗂️ 四大类首部速查表

### ① 通用首部（请求响应都要用）

| 字段 | 作用 | 记忆点 |
| :--- | :--- | :--- |
| `Cache-Control` | 控制缓存行为（no-cache/max-age 等） | 缓存总开关 |
| `Connection` | 控制连接（close / keep-alive） | 连接管理 |
| `Date` | 报文创建日期时间 | 时间戳 |
| `Pragma` | 历史遗留，no-cache | 兼容 HTTP/1.0 |
| `Transfer-Encoding` | 主体传输编码（chunked） | 分块传输 |
| `Via` | 追踪经过的代理/网关 | 路由痕迹 |
| `Warning` | 缓存相关警告 | 警示 |

### ② 请求首部（客户端发出）

| 字段 | 作用 | 记忆点 |
| :--- | :--- | :--- |
| `Accept` | 可接收的媒体类型 | 我要什么格式 |
| `Accept-Encoding` | 可接收的内容编码 | 要 gzip 等 |
| `Accept-Language` | 可接收的语言 | 要中文/英文 |
| `Authorization` | 认证信息 | 身份凭证 |
| `Host` | 请求的服务器域名 | 虚拟主机必需 |
| `If-Match` / `If-None-Match` | 条件请求（配合 ETag） | 条件判断 |
| `If-Modified-Since` | 条件请求（配合时间） | 缓存校验 |
| `Range` | 请求部分内容 | 断点续传 |
| `Referer` | 从哪个页面链接过来 | 来源追踪 |
| `User-Agent` | 客户端浏览器/系统信息 | 我是谁 |

### ③ 响应首部（服务器发出）

| 字段 | 作用 | 记忆点 |
| :--- | :--- | :--- |
| `Accept-Ranges` | 是否支持范围请求 | 能否分段 |
| `Age` | 资源在缓存代理中存在多久 | 缓存年龄 |
| `ETag` | 资源的唯一标识（版本） | 实体标签 |
| `Location` | 重定向目标 URI | 往哪跳 |
| `Retry-After` | 多久后重试（配合 503） | 重试时间 |
| `Server` | 服务器软件名 | 服务器是谁 |
| `Vary` | 缓存协商的参考首部 | 按什么缓存 |
| `WWW-Authenticate` | 告知认证方式（配合 401） | 要怎么认证 |

### ④ 实体首部（描述主体）

| 字段 | 作用 | 记忆点 |
| :--- | :--- | :--- |
| `Allow` | 资源支持的 HTTP 方法 | 能怎么操作 |
| `Content-Encoding` | 主体内容编码 | 压缩方式 |
| `Content-Language` | 主体语言 | 语言 |
| `Content-Length` | 主体字节数 | 大小 |
| `Content-Type` | 主体媒体类型 | MIME 类型 |
| `Expires` | 资源过期时间 | 缓存到期 |
| `Last-Modified` | 资源最后修改时间 | 修改时间 |

## 🍪 Cookie 专用首部

```mermaid
sequenceDiagram
    participant C as 客户端
    participant S as 服务器
    S-->>C: Set-Cookie: id=123; expires=...; path=/; secure; HttpOnly
    C->>S: Cookie: id=123
```

| 字段 | 方向 | 作用 |
| :--- | :--- | :--- |
| `Set-Cookie` | 服务器→客户端 | 设置 Cookie，带属性（expires/path/domain/secure/HttpOnly） |
| `Cookie` | 客户端→服务器 | 带回保存的 Cookie 值 |

## 🔐 其他安全首部

| 字段 | 作用 |
| :--- | :--- |
| `X-Frame-Options` | 防止点击劫持（DENY/SAMEORIGIN） |
| `X-XSS-Protection` | 开启浏览器 XSS 过滤 |
| `DNT` | Do Not Track，拒绝被追踪 |
| `P3P` | 隐私保护偏好 |

## 📊 端到端 vs 逐跳首部

| 类型 | 英文 | 说明 | 例子 |
| :--- | :--- | :--- | :--- |
| 端到端 | End-to-end | 转发时不改变，最终到达 | `Cache-Control` |
| 逐跳 | Hop-by-hop | 只在本次连接有效，转发会变 | `Connection`、`Transfer-Encoding` |

> [!quote]- 速记口诀（点击展开）
> - **四大类**：通（通用）请（请求）响（响应）实（实体）。
> - **缓存三兄弟**：`Cache-Control`（新）、`Expires`（旧）、`ETag`（校验）。
> - **条件请求四件套**：If-Match / If-None-Match（配 ETag）、If-Modified-Since / If-Unmodified-Since（配时间）。
> - **内容协商 Accept 三兄弟**：Accept（类型）、Accept-Encoding（编码）、Accept-Language（语言）。
> - `Referer` 拼写本来就是错的（应为 Referrer），但标准就这么定。

---

📖 [[书籍阅读/图解http/00-导航目录|返回导航目录]] ｜ ⬅️ 上一章 [[书籍阅读/图解http/05-与HTTP协作的Web服务器|与HTTP协作的Web服务器]] ｜ 下一章 [[07-确保Web安全的HTTPS|确保Web安全的HTTPS]] ➡️
