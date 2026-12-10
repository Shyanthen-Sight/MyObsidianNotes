---
title: 第10章 构建Web内容的技术
tags: [图解HTTP, Web, cheatsheet, HTML, JSON]
book: 图解HTTP
chapter: 10
---

# 🔟 构建Web内容的技术

> [!quote] 一句话核心
> HTML 搭骨架、CSS 做样式、DOM 让页面能动；Web 应用靠 CGI/Servlet 在服务器生成内容；数据用 XML/RSS/JSON 发布与交换——HTTP 只是管道，这些才是管道里的内容。

📖 [[书籍阅读/图解http/00-导航目录|返回导航目录]] ｜ ⬅️ 上一章 [[09-基于HTTP的功能追加协议|基于HTTP的功能追加协议]] ｜ 下一章 [[11-Web的攻击技术|Web的攻击技术]] ➡️

---

## 🧠 本章知识树

```mermaid
mindmap
  root((Web内容技术))
    HTML
      版本 4.01/XHTML/5
      CSS 样式
    动态HTML
      JavaScript
      DOM 操作
    Web应用
      CGI
      Servlet
      Java Web应用
    数据格式
      XML
      RSS Atom
      JSON
```

## 🏗️ Web 页面构成

```mermaid
flowchart TB
    H["HTML：结构与内容"] --> C["CSS：表现与样式"]
    C --> D["JavaScript：行为与交互"]
    D --> DOM["DOM：把文档变成可操作对象"]
```

| 技术 | 角色 | 记忆点 |
| :--- | :--- | :--- |
| HTML | 页面骨架/内容 | 超文本标记语言 |
| CSS | 样式表现 | 层叠样式表 |
| 动态 HTML | 让页面动起来 | JS + DOM |
| DOM | 文档对象模型 | 用程序操作 HTML 元素 |

## ⚙️ Web 应用：CGI 与 Servlet

```mermaid
sequenceDiagram
    participant C as 客户端
    participant W as Web服务器
    participant A as 应用CGI/Servlet
    C->>W: 请求动态页面
    W->>A: 调用程序处理
    A-->>W: 生成HTML结果
    W-->>C: 返回响应
```

| 技术 | 说明 | 记忆点 |
| :--- | :--- | :--- |
| CGI | 通用网关接口，Web 服务器调用外部程序 | 老方案，每次起进程 |
| Servlet | Java 编写的服务器端程序 | 常驻内存，效率高 |
| Web 应用 | 提供动态内容的应用程序 | 服务端生成页面 |

## 📦 数据发布格式对比

| 格式 | 用途 | 特点 | 记忆点 |
| :--- | :--- | :--- | :--- |
| **XML** | 可扩展标记语言，描述/存储数据 | 自定义标签、严格 | 通用数据格式 |
| **RSS / Atom** | 发布更新信息（订阅） | XML 的应用 |  Feed 订阅 |
| **JSON** | 轻量级数据交换 | 源于 JS，简洁 | 现在最主流 |

```json
// JSON 示例（简洁）
{ "name": "图解HTTP", "chapter": 10, "tags": ["HTTP", "Web"] }
```

## 📊 易混对比

| 对比 | XML | JSON |
| :--- | :--- | :--- |
| 语法 | 标签成对，冗余多 | 键值对，简洁 |
| 来源 | SGML 衍生 | JavaScript 衍生 |
| 现状 | 配置文件/企业系统多 | Web API 主流 |

| 对比 | CGI | Servlet |
| :--- | :--- | :--- |
| 运行方式 | 每次请求启动进程 | 常驻内存，多线程 |
| 效率 | 低 | 高 |

> [!quote]- 速记口诀（点击展开）
> - **三件套**：HTML（结构）+ CSS（样式）+ JS/DOM（行为）。
> - **动态内容**：CGI（老，起进程）→ Servlet（新，常驻）。
> - **数据格式**：XML 严谨、RSS 订阅、JSON 轻量最流行。
> - HTTP 是"管道"，HTML/JSON 是"货物"。

---

📖 [[书籍阅读/图解http/00-导航目录|返回导航目录]] ｜ ⬅️ 上一章 [[09-基于HTTP的功能追加协议|基于HTTP的功能追加协议]] ｜ 下一章 [[11-Web的攻击技术|Web的攻击技术]] ➡️
