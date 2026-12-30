---
title: OpenAPI 规范 v3.1.0 官网原文摘录
tags: [接口文档, OpenAPI, 原文摘录]
source: https://spec.openapis.org.cn/oas/v3.1.0.html
created: 2026-12-30
---

# OpenAPI 规范 v3.1.0 官网原文摘录

> 以下内容逐字剪切自 OpenAPI Initiative 官方中文规范站，未作改写、概括或补充；仅删除页面导航与版式标签，并将官网 HTML 表格转为 Markdown 表格。各节标题保留官网原始章节编号。
> 来源：https://spec.openapis.org.cn/oas/v3.1.0.html （发布日期：2021 年 2 月 15 日）

---

## 官网首页原文（版本与入口）

来源：https://spec.openapis.org.cn/

### OpenAPI Initiative 注册中心

此网站包含 OpenAPI Initiative 注册中心以及 OpenAPI Initiative 管理的规范（如 OpenAPI 规范和 Arazzo 规范）HTML 版本的内容。

#### 注册中心

- 前往 [注册中心](https://spec.openapis.org.cn/registry/index.html)

#### Arazzo 规范

##### 版本

- **[v1.0.0](https://spec.openapis.org.cn/arazzo/v1.0.0.html)**

#### OpenAPI 规范

##### 版本

- **[v3.1.0](https://spec.openapis.org.cn/oas/v3.1.0.html)**
- **[v3.0.3](https://spec.openapis.org.cn/oas/v3.0.3.html)**, [v3.0.2](https://spec.openapis.org.cn/oas/v3.0.2.html), [v3.0.1](https://spec.openapis.org.cn/oas/v3.0.1.html), [v3.0.0](https://spec.openapis.org.cn/oas/v3.0.0.html)
- **[v2.0](https://spec.openapis.org.cn/oas/v2.0.html)**

##### 非规范性 JSON Schema

- **v3.1**
  - [**查看最新 Schema**](https://spec.openapis.org.cn/oas/3.1/schema/latest.html)\
    下载迭代：[最新](https://spec.openapis.org.cn/oas/3.1/schema/latest), [2022‑10‑07](https://spec.openapis.org.cn/oas/3.1/schema/2022-10-07), [2022‑02‑27](https://spec.openapis.org.cn/oas/3.1/schema/2022-02-27), [2021‑09‑28](https://spec.openapis.org.cn/oas/3.1/schema/2021-09-28), [2021‑05‑20](https://spec.openapis.org.cn/oas/3.1/schema/2021-05-20), [2021‑04‑15](https://spec.openapis.org.cn/oas/3.1/schema/2021-04-15), [2021‑03‑02](https://spec.openapis.org.cn/oas/3.1/schema/2021-03-02)
  - [**查看最新 schema-base**](https://spec.openapis.org.cn/oas/3.1/schema-base/latest.html)\
    下载迭代：[最新](https://spec.openapis.org.cn/oas/3.1/schema-base/latest), [2022‑10‑07](https://spec.openapis.org.cn/oas/3.1/schema-base/2022-10-07), [2022‑02‑27](https://spec.openapis.org.cn/oas/3.1/schema-base/2022-02-27), [2021‑09‑28](https://spec.openapis.org.cn/oas/3.1/schema-base/2021-09-28), [2021‑05‑20](https://spec.openapis.org.cn/oas/3.1/schema-base/2021-05-20), [2021‑04‑15](https://spec.openapis.org.cn/oas/3.1/schema-base/2021-04-15), [2021‑03‑02](https://spec.openapis.org.cn/oas/3.1/schema-base/2021-03-02)
  - [**查看最新 meta**](https://spec.openapis.org.cn/oas/3.1/meta/latest.html)\
    下载迭代：[base](https://spec.openapis.org.cn/oas/3.1/meta/base)
  - [**查看最新 dialect**](https://spec.openapis.org.cn/oas/3.1/dialect/latest.html)\
    下载迭代：[base](https://spec.openapis.org.cn/oas/3.1/dialect/base)
- **v3.0**
  - [**查看最新 Schema**](https://spec.openapis.org.cn/oas/3.0/schema/latest.html)\
    下载迭代：[最新](https://spec.openapis.org.cn/oas/3.0/schema/latest), [2021‑09‑28](https://spec.openapis.org.cn/oas/3.0/schema/2021-09-28)

---

## 什么是 OpenAPI 规范？

OpenAPI 规范 (OAS) 定义了一种标准的、与编程语言无关的 HTTP API 接口描述，使人和计算机都能够发现和理解服务的的能力，而无需访问源代码、其他文档或检查网络流量。当通过 OpenAPI 正确定义时，使用者只需最少的实现逻辑即可理解并与远程服务进行交互。类似于接口描述对较低级别编程的作用，OpenAPI 规范消除了调用服务的猜测。

---

## 1. OpenAPI 规范

### 1.1 版本 3.1.0

本文档中的关键词“*必须*”、“*禁止*”、“*需要*”、“*应*”、“*不应*”、“*应该*”、“*不应该*”、“*推荐*”、“*不推荐*”、“*可以*”和“*可选*”应按[BCP 14](https://tools.ietf.org/html/bcp14) \[[RFC2119](https://spec.openapis.org.cn/oas/v3.1.0.html#bib-rfc2119)\] \[[RFC8174](https://spec.openapis.org.cn/oas/v3.1.0.html#bib-rfc8174)\] 中所述进行解释，当且仅当它们以全部大写字母出现时，如这里所示。

本文档根据[Apache 许可证 2.0 版](https://apache.ac.cn/licenses/LICENSE-2.0.html)获得许可。

---

## 2. 简介

OpenAPI 规范 (OAS) 定义了一种标准的、与语言无关的 HTTP API 接口，使人和计算机都能够发现和理解服务的的能力，而无需访问源代码、文档或通过网络流量检查。如果正确定义，使用者只需最少的实现逻辑即可理解并与远程服务进行交互。

然后，OpenAPI 定义可用于文档生成工具来显示 API、代码生成工具来使用各种编程语言生成服务器和客户端、测试工具以及许多其他用例。

---

## 3. 定义

### 3.1 OpenAPI 文档

一个自包含或复合资源，用于定义或描述 API 或 API 的元素。OpenAPI 文档*必须*至少包含一个[paths](#paths-object)字段、一个[components](#oasComponents)字段或一个[webhooks](#oasWebhooks)字段。OpenAPI 文档使用并符合 OpenAPI 规范。

### 3.2 路径模板

路径模板指的是使用由花括号({})分隔的模板表达式来标记 URL 路径的一部分，以便使用路径参数替换。

路径中的每个模板表达式*必须*对应于包含在[Path Item](#path-item-object)本身和/或其每个[Operation](#operation-object)中的路径参数。如果路径项为空，例如由于 ACL 约束，则不需要匹配路径参数。

这些路径参数的值*禁止*包含\[[RFC3986](https://spec.openapis.org.cn/oas/v3.1.0.html#bib-rfc3986)\] [第 3 节](https://datatracker.ietf.org/doc/html/rfc3986#section-3)中描述的任何未转义的“通用语法”字符：正斜杠 (`/`)、问号 (`?`) 或井号 (`#`)。

### 3.3 媒体类型

媒体类型定义分散在多个资源中。媒体类型定义*应该*符合\[[RFC6838](https://spec.openapis.org.cn/oas/v3.1.0.html#bib-rfc6838)\]。

一些可能的媒体类型定义示例

```
  text/plain; charset=utf-8
  application/json
  application/vnd.github+json
  application/vnd.github.v3+json
  application/vnd.github.v3.raw+json
  application/vnd.github.v3.text+json
  application/vnd.github.v3.html+json
  application/vnd.github.v3.full+json
  application/vnd.github.v3.diff
  application/vnd.github.v3.patch
```

### 3.4 HTTP 状态码

HTTP 状态码用于指示执行的操作的状态。可用状态码由\[[RFC7231](https://spec.openapis.org.cn/oas/v3.1.0.html#bib-rfc7231)\] [第 6 节](https://datatracker.ietf.org/doc/html/rfc7231#section-6)定义，注册的状态码列在[IANA 状态码注册表](https://spec.openapis.org.cn/oas/v3.1.0.html#bib-iana-http-status-codes)中。

---

## 4. 规范

### 4.1 版本

OpenAPI 规范使用 `major`.`minor`.`patch` 版本控制方案。版本字符串的 `major`.`minor` 部分（例如 `3.1`）*必须*指定 OAS 功能集。*`.patch`* 版本解决此文档中的错误或提供澄清，而不是功能集。支持 OAS 3.1 的工具*应该*与所有 OAS 3.1.\* 版本兼容。补丁版本*不应该*被工具考虑，例如不区分 `3.1.0` 和 `3.1.1`。

偶尔，在 OAS 的 `minor` 版本中可能会进行不向后兼容的更改，如果认为更改对提供的好处的影响较小。

与 OAS 3.\*.\* 兼容的 OpenAPI 文档包含一个必需的 [`openapi`](#oasVersion) 字段，该字段指定它使用的 OAS 版本。

### 4.2 格式

符合 OpenAPI 规范的 OpenAPI 文档本身是一个 JSON 对象，可以以[JSON](https://spec.openapis.org.cn/oas/v3.1.0.html#bib-rfc7159) 或[YAML](https://spec.openapis.org.cn/oas/v3.1.0.html#bib-yaml) 格式表示。

例如，如果某个字段具有数组值，则将使用 JSON 数组表示形式

```
{
   "field": [ 1, 2, 3 ]
}
```

规范中的所有字段名称都**区分大小写**。这包括用作映射中键的所有字段，除非明确指出键**不区分大小写**。

架构公开两种类型的字段：固定字段，具有声明的名称；模式字段，为字段名称声明正则表达式模式。

模式字段*必须*在包含的对象中具有唯一的名称。

为了保留在 YAML 和 JSON 格式之间进行双向转换的能力，[YAML 1.2 版本](https://spec.openapis.org.cn/oas/v3.1.0.html#bib-yaml)*建议*与一些其他约束一起使用

- 标签*必须*限于 [JSON Schema 规则集](https://yaml.org/spec/1.2/spec.html#id2803231) 允许的标签。
- YAML 映射中使用的键*必须*限于标量字符串，如 [YAML Failsafe 架构规则集](https://yaml.org/spec/1.2/spec.html#id2802346) 定义的那样。

**注意：**虽然 API 可以通过 YAML 或 JSON 格式的 OpenAPI 文档来定义，但 API 请求和响应主体以及其他内容不需要是 JSON 或 YAML。

### 4.3 文档结构

OpenAPI 文档*可以*由单个文档组成，也可以根据作者的意愿划分为多个连接的部分。在后一种情况下，将使用 [`引用对象`](#reference-object) 和 [`架构对象`](#schema-object) `$ref` 关键字。

*建议*将根 OpenAPI 文档命名为：`openapi.json` 或 `openapi.yaml`。

### 4.4 数据类型

OAS 中的数据类型基于 [JSON 架构规范草案 2020-12](https://tools.ietf.org/html/draft-bhutton-json-schema-00#section-4.2.1) 支持的类型。请注意，`integer` 作为一种类型也受支持，并且被定义为没有小数部分或指数部分的 JSON 数字。模型使用 [架构对象](#schema-object) 定义，它是 JSON 架构规范草案 2020-12 的超集。

如 [JSON 架构验证词汇表](https://tools.ietf.org/html/draft-bhutton-json-schema-validation-00#section-7.3) 所定义，数据类型可以具有可选的修饰符属性：`format`。OAS 定义了其他格式，以便为基本数据类型提供更详细的信息。

OAS 定义的格式为

| [`类型`](#data-types) | [`格式`](#dataTypeFormat) | 注释 |
|----|----|----|
| `整数` | `int32` | 带符号的 32 位 |
| `整数` | `int64` | 带符号的 64 位（又名长整型） |
| `数字` | `float` |  |
| `数字` | `double` |  |
| `字符串` | `密码` | 提示 UI 隐藏输入。 |

---

### 4.8 模式

在下述描述中，如果某个字段没有明确

必需或使用

必须 或

应该 进行描述，则可以将其视为

可选。

---

#### 4.8.1 OpenAPI 对象

这是 [OpenAPI 文档](#openapi-document) 的根对象。

##### 4.8.1.1 固定字段

| 字段名称 | 类型 | 描述 |
| --- | --- | --- |
| openapi | `字符串` | 必需。此字符串 必须是 OpenAPI 文档使用的 OpenAPI 规范的 [版本号](https://spec.openapis.org.cn/oas/v3.1.0.html#versions)。`openapi` 字段 应该被工具用来解释 OpenAPI 文档。这与 API [info.version](https://spec.openapis.org.cn/oas/v3.1.0.html#infoVersion) 字符串无关。 |
| info | [信息对象](https://spec.openapis.org.cn/oas/v3.1.0.html#info-object) | 必需。提供有关 API 的元数据。元数据可以根据需要由工具使用。 |
| jsonSchemaDialect | `字符串` | 此 OAS 文档中包含的 [架构对象](https://spec.openapis.org.cn/oas/v3.1.0.html#schema-object) 中 `$schema` 关键字的默认值。这 必须采用 URI 的形式。 |
| servers | [[服务器对象](https://spec.openapis.org.cn/oas/v3.1.0.html#server-object)] | 服务器对象的数组，提供到目标服务器的连接信息。如果未提供 `servers` 属性或其为一个空数组，则默认值为一个 [服务器对象](https://spec.openapis.org.cn/oas/v3.1.0.html#server-object)，其 [url](https://spec.openapis.org.cn/oas/v3.1.0.html#serverUrl) 值为 `/`。 |
| paths | [路径对象](https://spec.openapis.org.cn/oas/v3.1.0.html#paths-object) | API 可用的路径和操作。 |
| webhooks | Map[`string`, [路径项对象](https://spec.openapis.org.cn/oas/v3.1.0.html#path-item-object) \| [引用对象](https://spec.openapis.org.cn/oas/v3.1.0.html#reference-object)] ] | 作为此 API 的一部分 可以接收的传入 Webhook，以及 API 消费者 可以选择实现的 Webhook。与 `callbacks` 功能密切相关，本节描述了由 API 调用以外的其他方式（例如，通过带外注册）发起的请求。键名称是引用每个 Webhook 的唯一字符串，而（可选地引用的）路径项对象描述了 API 提供者可能发起的请求以及预期的响应。 [示例](https://learn.openapis.org.cn/examples/v3.1/webhook-example.html) 可用。 |
| components | [组件对象](https://spec.openapis.org.cn/oas/v3.1.0.html#components-object) | 用于保存文档中各种架构的元素。 |
| security | [[安全需求对象](https://spec.openapis.org.cn/oas/v3.1.0.html#security-requirement-object)] | 跨 API 可以使用哪些安全机制的声明。值的列表包括可以使用的替代安全需求对象。只需满足安全需求对象之一即可授权请求。各个操作可以覆盖此定义。若要使安全性可选，可以在数组中包含一个空的安全需求 (`{}`)。 |
| tags | [[标签对象](https://spec.openapis.org.cn/oas/v3.1.0.html#tag-object)] | 文档使用的一系列标签以及其他元数据。标签的顺序可以用于反映解析工具对其的顺序。并非 [操作对象](https://spec.openapis.org.cn/oas/v3.1.0.html#operation-object) 使用的所有标签都必须声明。未声明的标签 可以随机组织或基于工具的逻辑组织。列表中的每个标签名称 必须唯一。 |
| externalDocs | [外部文档对象](https://spec.openapis.org.cn/oas/v3.1.0.html#external-documentation-object) | 其他外部文档。 |

此对象

可以使用 [规范扩展](#specification-extensions) 进行扩展。

---

#### 4.8.2 Info 对象

该对象提供有关 API 的元数据。如果需要，客户端

可以使用元数据，并且为了方便起见，

可以在编辑或文档生成工具中呈现元数据。

##### 4.8.2.1 固定字段

| 字段名称 | 类型 | 描述 |
| --- | --- | --- |
| title | `字符串` | 必需。API 的标题。 |
| summary | `字符串` | API 的简短摘要。 |
| description | `字符串` | API 的描述。[[CommonMark](https://spec.openapis.org.cn/oas/v3.1.0.html#bib-commonmark)] 语法 可以用于富文本表示。 |
| termsOfService | `字符串` | API 的服务条款的 URL。这 必须采用 URL 的形式。 |
| contact | [联系对象](https://spec.openapis.org.cn/oas/v3.1.0.html#contact-object) | 公开 API 的联系信息。 |
| license | [许可证对象](https://spec.openapis.org.cn/oas/v3.1.0.html#license-object) | 公开 API 的许可证信息。 |
| version | `字符串` | 必需。OpenAPI 文档的版本（与 [OpenAPI 规范版本](https://spec.openapis.org.cn/oas/v3.1.0.html#oasVersion) 或 API 实现版本不同）。 |

此对象

可以使用 [规范扩展](#specification-extensions) 进行扩展。

---

#### 4.8.5 Server 对象

表示服务器的对象。

##### 4.8.5.1 固定字段

| 字段名称 | 类型 | 描述 |
|----|:--:|----|
| URL | `字符串` | ***必需***。目标主机的 URL。此 URL 支持服务器变量，并且*可以*是相对的，以指示主机位置相对于 OpenAPI 文档正在提供服务的位置。当变量在 `{`括号`}`中命名时，将进行变量替换。 |
| 描述 | `字符串` | 一个可选字符串，描述 URL 指定的主机。\[[CommonMark 规范](https://spec.openapis.org.cn/oas/v3.1.0.html#bib-commonmark)\] 语法*可以*用于富文本表示。 |
| 变量 | Map\[`string`, [服务器变量对象](#server-variable-object)\] | 变量名称与其值之间的映射。该值用于服务器的 URL 模板中的替换。 |

此对象

可以使用 [规范扩展](#specification-extensions) 进行扩展。

---

#### 4.8.7 Components 对象

保存 OAS 不同方面的一组可重用对象。除非组件对象中定义的所有对象从组件对象外部的属性显式引用，否则它们对 API 没有任何影响。

##### 4.8.7.1 固定字段

| 字段名称 | 类型 | 描述 |
|----|:---|----|
| 模式 | Map\[`string`, [Schema 对象](#schema-object)\] | 一个对象，用于保存可重用的[Schema 对象](#schema-object)。 |
| 响应 | Map\[`string`, [响应对象](#response-object) \| [引用对象](#reference-object)\] | 一个对象，用于保存可重用的[响应对象](#response-object)。 |
| 参数 | Map\[`string`, [参数对象](#parameter-object) \| [引用对象](#reference-object)\] | 一个对象，用于保存可重用的[参数对象](#parameter-object)。 |
| 示例 | Map\[`string`, [示例对象](#example-object) \| [引用对象](#reference-object)\] | 一个对象，用于保存可重用的[示例对象](#example-object)。 |
| 请求体 | Map\[`string`, [请求体对象](#request-body-object) \| [引用对象](#reference-object)\] | 一个对象，用于保存可重用的[请求体对象](#request-body-object)。 |
| 头部 | Map\[`string`, [头部对象](#header-object) \| [引用对象](#reference-object)\] | 一个对象，用于保存可重用的[头部对象](#header-object)。 |
| 安全方案 | Map\[`string`, [安全方案对象](#security-scheme-object) \| [引用对象](#reference-object)\] | 一个对象，用于保存可重用的[安全方案对象](#security-scheme-object)。 |
| 链接 | Map\[`string`, [链接对象](#link-object) \| [引用对象](#reference-object)\] | 一个对象，用于保存可重用的[链接对象](#link-object)。 |
| 回调 | Map\[`string`, [回调对象](#callback-object) \| [引用对象](#reference-object)\] | 一个对象，用于保存可重用的[回调对象](#callback-object)。 |
| 路径项 | Map\[`string`, [路径项对象](#path-item-object) \| [引用对象](#reference-object)\] | 一个对象，用于保存可重用的[路径项对象](#path-item-object)。 |

此对象

可以使用 [规范扩展](#specification-extensions) 进行扩展。

上面声明的所有固定字段都是对象，这些对象*必须*使用与正则表达式匹配的键：`^[a-zA-Z0-9\.\-_]+$`。

字段名称示例

```
User
User_1
User_Name
user-name
my.org.User
```

---

#### 4.8.8 Paths 对象

保存到各个端点及其操作的相对路径。路径附加到[`Server 对象`](#server-object)中的 URL 以构建完整 URL。由于[访问控制列表 (ACL) 约束](#security-filtering)，路径*可以*为空。

##### 4.8.8.1 模式化字段

| 字段模式 | 类型 | 描述 |
|----|:--:|----|
| /{path} | [路径项对象](#path-item-object) | 到单个端点的相对路径。字段名称*必须*以正斜杠 (`/`) 开头。路径**附加**（无相对 URL 解析）到[`Server 对象`](#server-object)的 `url` 字段中扩展的 URL 以构建完整 URL。[路径模板](#path-templating)是允许的。在匹配 URL 时，将先匹配具体的（非模板化的）路径，然后再匹配其模板化的对应路径。具有相同层次结构但不同模板名称的模板化路径*不得*存在，因为它们是相同的。在出现歧义匹配的情况下，由工具决定使用哪一个。 |

此对象

可以使用 [规范扩展](#specification-extensions) 进行扩展。

##### 4.8.8.2 路径模板匹配

假设以下路径，如果使用具体的定义 `/pets/mine`，则将首先匹配它

```
  /pets/{petId}
  /pets/mine
```

以下路径被认为是相同的且无效的

```
  /pets/{petId}
  /pets/{name}
```

以下可能导致歧义解析

```
  /{entity}/me
  /books/{id}
```

---

#### 4.8.9 Path Item 对象

描述单个路径上可用的操作。由于[ACL 约束](#security-filtering)，路径项*可以*为空。路径本身仍然公开给文档查看器，但他们将不知道哪些操作和参数可用。

##### 4.8.9.1 固定字段

| 字段名称 | 类型 | 描述 |
|----|:--:|----|
| \$ref | `字符串` | 允许此路径项的引用定义。引用的结构*必须*为[路径项对象](#path-item-object)格式。如果定义的对象和引用的对象中都出现了路径项对象字段，则行为未定义。请参阅解析[相对引用](#relative-references-in-uris)的规则。 |
| 摘要 | `字符串` | 一个可选的字符串摘要，旨在应用于此路径中的所有操作。 |
| 描述 | `字符串` | 一个可选的字符串描述，旨在应用于此路径中的所有操作。\[[CommonMark 规范](https://spec.openapis.org.cn/oas/v3.1.0.html#bib-commonmark)\] 语法*可以*用于富文本表示。 |
| get | [操作对象](#operation-object) | 在此路径上定义 GET 操作。 |
| put | [操作对象](#operation-object) | 在此路径上定义 PUT 操作。 |
| post | [操作对象](#operation-object) | 在此路径上定义 POST 操作。 |
| delete | [操作对象](#operation-object) | 在此路径上定义 DELETE 操作。 |
| options | [操作对象](#operation-object) | 在此路径上定义 OPTIONS 操作。 |
| head | [操作对象](#operation-object) | 在此路径上定义 HEAD 操作。 |
| patch | [操作对象](#operation-object) | 在此路径上定义 PATCH 操作。 |
| trace | [操作对象](#operation-object) | 在此路径上定义 TRACE 操作。 |
| 服务器 | \[[服务器对象](#server-object)\] | 此路径中所有操作的服务的备用 `server` 数组。 |
| 参数 | \[[参数对象](#parameter-object) \| [引用对象](#reference-object)\] | 此路径下描述的所有操作都适用的参数列表。这些参数可以在操作级别覆盖，但不能在那里删除。列表*不得*包含重复的参数。唯一参数由[名称](#parameterName)和[位置](#parameterIn)的组合定义。该列表可以使用[引用对象](#reference-object)链接到在[OpenAPI 对象的 components/parameters](#componentsParameters)中定义的参数。 |

此对象

可以使用 [规范扩展](#specification-extensions) 进行扩展。

---

#### 4.8.10 Operation 对象

描述路径上的单个 API 操作。

##### 4.8.10.1 固定字段

| 字段名称 | 类型 | 描述 |
|----|:--:|----|
| 标签 | \[`string`\] | 用于 API 文档控制的一组标签。标签可用于根据资源或任何其他限定符对操作进行逻辑分组。 |
| 摘要 | `字符串` | 操作作用的简短摘要。 |
| 描述 | `字符串` | 操作行为的详细说明。\[[CommonMark 规范](https://spec.openapis.org.cn/oas/v3.1.0.html#bib-commonmark)\] 语法*可以*用于富文本表示。 |
| 外部链接 | [外部文档对象](#external-documentation-object) | 此操作的其他外部链接文档。 |
| 操作 ID | `字符串` | 用于标识操作的唯一字符串。ID*必须*在 API 中描述的所有操作中唯一。operationId 值**区分大小写**。工具和库*可以*使用 operationId 唯一标识操作，因此，*建议*遵循常见的编程命名约定。 |
| 参数 | \[[参数对象](#parameter-object) \| [引用对象](#reference-object)\] | 适用于此操作的参数列表。如果参数已在[路径项](#pathItemParameters)中定义，则新定义将覆盖它，但永远不会删除它。列表*不得*包含重复的参数。唯一参数由[名称](#parameterName)和[位置](#parameterIn)的组合定义。该列表可以使用[引用对象](#reference-object)链接到在[OpenAPI 对象的 components/parameters](#componentsParameters)中定义的参数。 |
| 请求体 | [请求体对象](#request-body-object) \| [引用对象](#reference-object) | 适用于此操作的请求体。`requestBody` 在 HTTP 1.1 规范 \[[RFC7231](https://spec.openapis.org.cn/oas/v3.1.0.html#bib-rfc7231)\] [第 4.3.1 节](https://datatracker.ietf.org/doc/html/rfc7231#section-4.3.1) 已明确定义请求体的语义的 HTTP 方法中得到完全支持。在 HTTP 规范含糊不清的其他情况下（例如 [GET](https://tools.ietf.org/html/rfc7231#section-4.3.1)、[HEAD](https://tools.ietf.org/html/rfc7231#section-4.3.2) 和 [DELETE](https://tools.ietf.org/html/rfc7231#section-4.3.5)），`requestBody` 是允许的，但没有明确定义的语义，并且如果可能，*应该*避免。 |
| 响应 | [响应对象](#responses-object) | 执行此操作后返回的可能响应列表。 |
| 回调 | Map\[`string`, [回调对象](#callback-object) \| [引用对象](#reference-object)\] | 与父操作相关的可能带外回调的映射。键是回调对象的唯一标识符。映射中的每个值都是一个[回调对象](#callback-object)，它描述了 API 提供者可能发起的请求以及预期的响应。 |
| 已弃用 | `布尔值` | 声明此操作已弃用。使用者*应该*避免使用声明的操作。默认值为 `false`。 |
| 安全 | \[[安全需求对象](#security-requirement-object)\] | 声明此操作可以使用哪些安全机制。值列表包含可使用的替代安全需求对象。只需要满足其中一个安全需求对象即可授权请求。若要使安全成为可选，可以在数组中包含一个空的安全需求 (`{}`)。此定义会覆盖任何已声明的顶级 [`security`](#oasSecurity)。若要移除顶级安全声明，可以使用空数组。 |
| 服务器 | \[[服务器对象](#server-object)\] | 此操作的服务替代 `server` 数组。如果在路径项对象或根级别指定了替代 `server` 对象，则此值将覆盖它。 |

此对象

可以使用 [规范扩展](#specification-extensions) 进行扩展。

---

#### 4.8.12 Parameter 对象

描述单个操作参数。

唯一参数由 [名称](#parameterName) 和 [位置](#parameterIn) 的组合定义。

##### 4.8.12.1 参数位置

`in` 字段指定了四个可能的参数位置

- path - 与 [路径模板](#path-templating) 一起使用，其中参数值实际上是操作 URL 的一部分。这并不包括 API 的主机或基本路径。例如，在 `/items/{itemId}` 中，路径参数为 `itemId`。
- query - 附加到 URL 的参数。例如，在 `/items?id=###` 中，查询参数为 `id`。
- header - 作为请求的一部分预期的自定义标头。请注意，\[[RFC7230](https://spec.openapis.org.cn/oas/v3.1.0.html#bib-rfc7230)\] [第 22 页](https://datatracker.ietf.org/doc/html/rfc7230#page-22) 指出标头名称不区分大小写。
- cookie - 用于将特定的 cookie 值传递给 API。

##### 4.8.12.2 固定字段

| 字段名称 | 类型 | 描述 |
| --- | --- | --- |
| 名称 | `字符串` | 必需。参数的名称。参数名称区分大小写。 如果 [in](https://spec.openapis.org.cn/oas/v3.1.0.html#parameterIn) 为 `"path"`，则 `name` 字段必须对应于 [路径](https://spec.openapis.org.cn/oas/v3.1.0.html#pathsPath) 对象中 [路径对象](https://spec.openapis.org.cn/oas/v3.1.0.html#paths-object) 的 [路径](https://spec.openapis.org.cn/oas/v3.1.0.html#pathsPath) 字段中出现的模板表达式。有关更多信息，请参阅 [路径模板](https://spec.openapis.org.cn/oas/v3.1.0.html#path-templating)。 如果 [in](https://spec.openapis.org.cn/oas/v3.1.0.html#parameterIn) 为 `"header"` 且 `name` 字段为 `"Accept"`、`"Content-Type"` 或 `"Authorization"`，则应忽略参数定义。 对于所有其他情况，`name` 对应于 [in](https://spec.openapis.org.cn/oas/v3.1.0.html#parameterIn) 属性使用的参数名称。 |
| in | `字符串` | 必需。参数的位置。可能的值为 `"query"`、`"header"`、`"path"` 或 `"cookie"`。 |
| 描述 | `字符串` | 参数的简要描述。这可能包含使用示例。[[CommonMark 规范](https://spec.openapis.org.cn/oas/v3.1.0.html#bib-commonmark)] 语法可以用于富文本表示。 |
| 必需 | `布尔值` | 确定此参数是否为必需。如果 [参数位置](https://spec.openapis.org.cn/oas/v3.1.0.html#parameterIn) 为 `"path"`，则此属性为必需，其值必须为 `true`。否则，可以包含此属性，其默认值为 `false`。 |
| 已弃用 | `布尔值` | 指定参数已弃用，应停止使用。默认值为 `false`。 |
| 允许空值 | `布尔值` | 设置传递空值参数的能力。这仅对 `query` 参数有效，并允许发送具有空值的参数。默认值为 `false`。如果使用了 [style](https://spec.openapis.org.cn/oas/v3.1.0.html#parameterStyle)，并且如果行为为 `n/a`（无法序列化），则应忽略 `allowEmptyValue` 的值。不建议使用此属性，因为它可能会在以后的修订版中删除。 |

参数序列化的规则以两种方式之一指定。对于更简单的场景，[`schema`](#parameterSchema) 和 [`style`](#parameterStyle) 可以描述参数的结构和语法。

| 字段名称 | 类型 | 描述 |
|----|:--:|----|
| 样式 | `字符串` | 根据参数值的类型描述参数值将如何序列化。默认值（基于 `in` 的值）：对于 `query` - `form`；对于 `path` - `simple`；对于 `header` - `simple`；对于 `cookie` - `form`。 |
| 展开 | `布尔值` | 当此值为 true 时，类型为 `array` 或 `object` 的参数值会为数组的每个值或映射的键值对生成单独的参数。对于其他类型的参数，此属性无效。当 [`style`](#parameterStyle) 为 `form` 时，默认值为 `true`。对于所有其他样式，默认值为 `false`。 |
| 允许保留字符 | `布尔值` | 确定参数值*应*否允许包含 \[[RFC3986](https://spec.openapis.org.cn/oas/v3.1.0.html#bib-rfc3986)\] [第 2.2 节](https://datatracker.ietf.org/doc/html/rfc3986#section-2.2) 定义的保留字符 `:/?#[]@!$&'()*+,;=`，而无需进行百分比编码。此属性仅适用于 `in` 值为 `query` 的参数。默认值为 `false`。 |
| 模式 | [模式对象](#schema-object) | 定义用于参数的类型的模式。 |
| 示例 | 任何 | 参数潜在值的示例。如果存在，则示例*应*与指定的模式和编码属性匹配。`example` 字段与 `examples` 字段互斥。此外，如果引用包含示例的 `schema`，则 `example` 值*应覆盖*模式提供的示例。若要表示 JSON 或 YAML 中无法自然表示的媒体类型的示例，字符串值可以包含示例，并在必要时进行转义。 |
| 示例 | Map\[ `string`, [示例对象](#example-object) \| [引用对象](#reference-object)\] | 参数潜在值的示例。每个示例*应*包含以参数编码中指定的正确格式表示的值。`examples` 字段与 `example` 字段互斥。此外，如果引用包含示例的 `schema`，则 `examples` 值*应覆盖*模式提供的示例。 |

对于更复杂的场景，[`content`](#parameterContent) 属性可以定义参数的媒体类型和模式。参数*必须*包含 `schema` 属性或 `content` 属性，但不能同时包含两者。当与 `schema` 对象一起提供 `example` 或 `examples` 时，示例*必须*遵循参数规定的序列化策略。

| 字段名称 | 类型 | 描述 |
|----|:--:|----|
| 内容 | Map\[`string`, [媒体类型对象](#media-type-object)\] | 包含参数表示形式的映射。键是媒体类型，值描述它。映射*必须*仅包含一个条目。 |

---

#### 4.8.13 Request Body 对象

描述单个请求体。

##### 4.8.13.1 固定字段

| 字段名称 | 类型 | 描述 |
|----|:--:|----|
| 描述 | `字符串` | 请求体的简要描述。这可能包含使用示例。\[[CommonMark 规范](https://spec.openapis.org.cn/oas/v3.1.0.html#bib-commonmark)\] 语法*可以*用于富文本表示。 |
| 内容 | Map\[`string`, [媒体类型对象](#media-type-object)\] | ***必需***。请求体的内容。键是媒体类型或媒体类型范围，请参阅 \[[RFC7231](https://spec.openapis.org.cn/oas/v3.1.0.html#bib-rfc7231)\] [附录 D](https://datatracker.ietf.org/doc/html/rfc7231#appendix-D)，值描述它。对于匹配多个键的请求，仅适用最具体的键。例如，text/plain 覆盖 text/\* |
| 必需 | `布尔值` | 确定请求中是否需要请求体。默认为 `false`。 |

此对象

可以使用 [规范扩展](#specification-extensions) 进行扩展。

---

#### 4.8.14 Media Type 对象

每个媒体类型对象都为其键标识的媒体类型提供模式和示例。

##### 4.8.14.1 固定字段

| 字段名称 | 类型 | 描述 |
|----|:--:|----|
| 模式 | [模式对象](#schema-object) | 定义请求、响应或参数内容的模式。 |
| 示例 | 任何 | 媒体类型的示例。示例对象*应该*采用媒体类型指定的正确格式。`example` 字段与 `examples` 字段互斥。此外，如果引用包含示例的 `schema`，则 `example` 值*必须覆盖* schema 提供的示例。 |
| examples | Map\[ `string`, [示例对象](#example-object) \| [引用对象](#reference-object)\] | 媒体类型的示例。每个示例对象*应该*匹配媒体类型，如果存在，则匹配指定的 schema。`examples` 字段与 `example` 字段互斥。此外，如果引用包含示例的 `schema`，则 `examples` 值*必须覆盖* schema 提供的示例。 |
| encoding | Map\[`string`, [编码对象](#encoding-object)\] | 属性名称与其编码信息之间的映射。键（即属性名称）*必须*在 schema 中作为属性存在。编码对象*必须*仅在媒体类型为 `multipart` 或 `application/x-www-form-urlencoded` 时应用于 `requestBody` 对象。 |

此对象

可以使用 [规范扩展](#specification-extensions) 进行扩展。

---

#### 4.8.16 Responses 对象

操作预期响应的容器。该容器将 HTTP 响应代码映射到预期响应。

文档不一定需要涵盖所有可能的 HTTP 响应代码，因为它们可能事先未知。但是，文档需要涵盖成功操作响应和任何已知错误。

`default`*可以*用作未由 `Responses Object` 单独涵盖的所有 HTTP 代码的默认响应对象。

`Responses Object`

必须包含至少一个响应代码，如果仅提供一个响应代码，则

应该是成功操作调用的响应。

##### 4.8.16.1 固定字段

| 字段名称 | 类型 | 描述 |
|----|:--:|----|
| default | [响应对象](#response-object) \| [引用对象](#reference-object) | 除为特定 HTTP 响应代码声明的响应之外的响应文档。使用此字段来涵盖未声明的响应。 |

##### 4.8.16.2 模式化字段

| 字段模式 | 类型 | 描述 |
| --- | --- | --- |
| [HTTP 状态代码](https://spec.openapis.org.cn/oas/v3.1.0.html#http-status-codes) | [响应对象](https://spec.openapis.org.cn/oas/v3.1.0.html#response-object) \| [引用对象](https://spec.openapis.org.cn/oas/v3.1.0.html#reference-object) | 任何 [HTTP 状态代码](https://spec.openapis.org.cn/oas/v3.1.0.html#http-status-codes) 都可以用作属性名称，但每个代码只有一个属性，以描述该 HTTP 状态代码的预期响应。为了在 JSON 和 YAML 之间兼容，此字段 必须用引号括起来（例如，“200”）。要定义一系列响应代码，此字段 可以包含大写通配符 `X`。例如，`2XX` 表示 `[200-299]` 之间的所有响应代码。仅允许以下范围定义：`1XX`、`2XX`、`3XX`、`4XX` 和 `5XX`。如果使用显式代码定义了响应，则该显式代码定义优先于该代码的范围定义。 |

此对象

可以使用 [规范扩展](#specification-extensions) 进行扩展。

---

#### 4.8.17 Response 对象

描述来自 API 操作的单个响应，包括基于响应的操作的设计时静态 [链接](#link-object)。

##### 4.8.17.1 固定字段

| 字段名称 | 类型 | 描述 |
| --- | --- | --- |
| description | `字符串` | 必需。响应的描述。[[CommonMark](https://spec.openapis.org.cn/oas/v3.1.0.html#bib-commonmark)] 语法 可以用于富文本表示。 |
| headers | Map[`string`, [头部对象](https://spec.openapis.org.cn/oas/v3.1.0.html#header-object) \| [引用对象](https://spec.openapis.org.cn/oas/v3.1.0.html#reference-object)] | 将标头名称映射到其定义。[[RFC7230](https://spec.openapis.org.cn/oas/v3.1.0.html#bib-rfc7230)] [第 22 页](https://datatracker.ietf.org/doc/html/rfc7230#page-22) 指出标头名称不区分大小写。如果使用名称 `"Content-Type"` 定义了响应标头，则 必须忽略它。 |
| content | Map[`string`, [媒体类型对象](https://spec.openapis.org.cn/oas/v3.1.0.html#media-type-object)] | 包含潜在响应有效负载描述的地图。键是媒体类型或媒体类型范围，请参阅[[RFC7231](https://spec.openapis.org.cn/oas/v3.1.0.html#bib-rfc7231)] [附录 D](https://datatracker.ietf.org/doc/html/rfc7231#appendix-D)，其值描述了它。对于匹配多个键的响应，只有最具体的键适用。例如，text/plain 覆盖 text/*。 |
| 链接 | Map[`string`, [链接对象](https://spec.openapis.org.cn/oas/v3.1.0.html#link-object) \| [引用对象](https://spec.openapis.org.cn/oas/v3.1.0.html#reference-object)] | 可以从响应中跟随的操作链接的映射。映射的键是链接的简称，遵循[组件对象](https://spec.openapis.org.cn/oas/v3.1.0.html#components-object)名称的命名约束。 |

此对象

可以使用 [规范扩展](#specification-extensions) 进行扩展。

---

#### 4.8.23 Reference 对象

一个简单的对象，用于在 OpenAPI 文档中（内部和外部）引用其他组件。

`$ref` 字符串值包含一个 URI \[[RFC3986](https://spec.openapis.org.cn/oas/v3.1.0.html#bib-rfc3986)\]，它标识被引用值的位置。

请参阅有关解析[相对引用](#relative-references-in-uris)的规则。

##### 4.8.23.1 固定字段

| 字段名称 | 类型 | 描述 |
|----|:--:|----|
| \$ref | `字符串` | ***必需***。引用标识符。此标识符*必须*采用 URI 的形式。 |
| summary | `字符串` | 简短摘要，默认情况下*应该*覆盖被引用组件的摘要。如果被引用的对象类型不允许使用 `summary` 字段，则此字段无效。 |
| description | `字符串` | 描述，默认情况下*应该*覆盖被引用组件的描述。\[[CommonMark](https://spec.openapis.org.cn/oas/v3.1.0.html#bib-commonmark)\] 语法*可以*用于富文本表示。如果被引用的对象类型不允许使用 `description` 字段，则此字段无效。 |

此对象不能扩展其他属性，任何添加的属性*都将*被忽略。

请注意，此属性限制是引用对象与包含 `$ref` 关键字的[`Schema 对象`](#schema-object)之间的区别。

---

#### 4.8.24 Schema 对象

Schema 对象允许定义输入和输出数据类型。这些类型可以是对象，也可以是基本类型和数组。此对象是[JSON Schema 规范草案 2020-12](https://spec.openapis.org.cn/oas/v3.1.0.html#bib-json-schema-2020-12)的超集。

有关属性的更多信息，请参阅[JSON Schema 核心](https://spec.openapis.org.cn/oas/v3.1.0.html#bib-json-schema-2020-12)和[JSON Schema 验证](https://spec.openapis.org.cn/oas/v3.1.0.html#bib-json-schema-validation-2020-12)。

除非另有说明，否则属性定义遵循 JSON Schema 的定义，并且不添加任何其他语义。在 JSON Schema 指出行为由应用程序定义（例如，对于注释）的地方，OAS 也将语义定义推迟到使用 OpenAPI 文档的应用程序。

##### 4.8.24.1 属性

OpenAPI Schema 对象[方言](https://tools.ietf.org/html/draft-bhutton-json-schema-00#section-4.3.3)被定义为除了 JSON Schema 草案 2020-12 中指定的词汇表之外，还需要[OAS 基本词汇表](#fixed-fields-20)。[通用元模式](https://tools.ietf.org/html/draft-bhutton-json-schema-00#section-8)。

此规范版本的 OpenAPI Schema 对象方言由 URI `https://spec.openapis.org.cn/oas/3.1/dialect/base`（“OAS 方言模式 ID”）标识。

以下属性取自 JSON Schema 规范，但其定义已由 OAS 扩展

- description - \[[CommonMark](https://spec.openapis.org.cn/oas/v3.1.0.html#bib-commonmark)\] 语法*可以*用于富文本表示。
- format - 有关更多详细信息，请参阅[数据类型格式](#dataTypeFormat)。虽然依赖于 JSON Schema 定义的格式，但 OAS 提供了一些其他预定义格式。

除了构成 OAS 方言的 JSON Schema 属性外，Schema 对象还支持来自任何其他词汇表的关键字或完全任意的属性。

OpenAPI 规范的基本词汇表包含以下关键字

##### 4.8.24.2 固定字段

| 字段名称 | 类型 | 描述 |
| --- | --- | --- |
| discriminator | [Discriminator 对象](https://spec.openapis.org.cn/oas/v3.1.0.html#discriminator-object) | 添加对多态性的支持。鉴别器是一个对象名称，用于区分可能满足有效负载描述的其他模式。有关更多详细信息，请参阅[组合和继承](https://spec.openapis.org.cn/oas/v3.1.0.html#composition-and-inheritance-polymorphism)。 |
| xml | [XML 对象](https://spec.openapis.org.cn/oas/v3.1.0.html#xml-object) | 此对象可以仅用于属性模式。它对根模式没有影响。添加其他元数据以描述此属性的 XML 表示形式。 |
| externalDocs | [外部文档对象](https://spec.openapis.org.cn/oas/v3.1.0.html#external-documentation-object) | 此模式的其他外部文档。 |
| example | 任何 | 一个自由格式的属性，用于包含此模式实例的示例。为了表示 JSON 或 YAML 中无法自然表示的示例，可以使用字符串值来包含示例，并在必要时进行转义。 已弃用：`example` 属性已弃用，取而代之的是 JSON Schema `examples` 关键字。不鼓励使用 `example`，并且此规范的更高版本可能会将其删除。 |

此对象*可以*扩展[规范扩展](#specification-extensions)，但如前所述，其他属性*可以*省略此对象中的 `x-` 前缀。

###### 4.8.24.2.1 组合和继承（多态）

OpenAPI 规范允许使用 JSON Schema 的 `allOf` 属性组合和扩展模型定义，实际上提供了模型组合。`allOf` 获取一个对象定义数组，这些定义*独立*验证，但共同组成一个对象。

虽然组合提供了模型的可扩展性，但它并不意味着模型之间存在层次结构。为了支持多态性，OpenAPI 规范添加了 `discriminator` 字段。使用时，`discriminator` 将是用于确定哪个模式定义验证模型结构的属性的名称。因此，`discriminator` 字段*必须*是必需字段。有两种方法可以为继承的实例定义鉴别器的值。

- 使用模式名称。
- 通过使用新值覆盖属性来覆盖模式名称。如果存在新值，则优先于模式名称。因此，没有给定 ID 的内联模式*不能*用于多态性。

###### 4.8.24.2.2 XML 建模

[xml](#schemaXml) 属性允许在将 JSON 定义转换为 XML 时进行额外的定义。[XML 对象](#xml-object)包含有关可用选项的其他信息。

###### 4.8.24.2.3 指定 Schema 方言

对于工具来说，能够确定任何给定资源希望使用哪种方言或元模式非常重要：JSON Schema 核心、JSON Schema 验证、OpenAPI Schema 方言或某些自定义元模式。

`$schema` 关键字*可以*出现在任何根 Schema 对象中，如果存在，则*必须*用于确定处理模式时应使用哪种方言。这允许使用符合 JSON Schema 其他草案（而不是默认的草案 2020-12 支持）的 Schema 对象。工具*必须*支持[OAS 方言模式 ID](#dialectSchemaId)，并且*可以*支持 `$schema` 的其他值。

为了允许对 OAS 文档中包含的所有 Schema 对象使用不同的默认 `$schema` 值，可以在[OpenAPI 对象](#openapi-object)中设置 `jsonSchemaDialect` 值。如果未设置此默认值，则*必须*对这些 Schema 对象使用 OAS 方言模式 ID。Schema 对象中的 `$schema` 值始终会覆盖任何默认值。

当从不是 OAS 文档的外部资源（例如，裸 JSON Schema 资源）引用 Schema 对象时，该资源中模式的 `$schema` 关键字的值*必须*遵循[JSON Schema 规则](https://tools.ietf.org/html/draft-bhutton-json-schema-00#section-8.1.1)。

---

#### 4.8.27 Security Scheme 对象

定义操作可以使用的一种安全方案。

支持的方案包括HTTP身份验证、API密钥（作为标头、cookie参数或查询参数）、双向TLS（使用客户端证书）、OAuth2的常用流程（隐式、密码、客户端凭据和授权码），如\[[RFC6749](https://spec.openapis.org.cn/oas/v3.1.0.html#bib-rfc6749)\]中所定义，以及[OpenID Connect Discovery](https://tools.ietf.org/html/draft-ietf-oauth-discovery-06)。请注意，截至2020年，隐式流程即将被[OAuth 2.0 Security Best Current Practice](https://tools.ietf.org/html/draft-ietf-oauth-security-topics)弃用。对于大多数用例，建议使用带PKCE的授权码授予流程。

##### 4.8.27.1 固定字段

| 字段名称 | 类型 | 应用于 | 描述 |
|----|:--:|----|----|
| 类型 | `字符串` | 任何 | ***必需***。安全方案的类型。有效值为`"apiKey"`、`"http"`、`"mutualTLS"`、`"oauth2"`、`"openIdConnect"`。 |
| 描述 | `字符串` | 任何 | 安全方案的描述。\[[CommonMark](https://spec.openapis.org.cn/oas/v3.1.0.html#bib-commonmark)\]语法*可以*用于富文本表示。 |
| 名称 | `字符串` | `apiKey` | ***必需***。要使用的标头、查询或cookie参数的名称。 |
| 位置 | `字符串` | `apiKey` | ***必需***。API密钥的位置。有效值为`"query"`、`"header"`或`"cookie"`。 |
| 方案 | `字符串` | `http` | ***必需***。如\[[RFC7235](https://spec.openapis.org.cn/oas/v3.1.0.html#bib-rfc7235)\] [第5.1节](https://datatracker.ietf.org/doc/html/rfc7235#section-5.1)中所定义，在Authorization标头中使用的HTTP授权方案的名称。使用的值*应该*在[IANA身份验证方案注册表](https://spec.openapis.org.cn/oas/v3.1.0.html#bib-iana-http-authschemes)中注册。 |
| bearer格式 | `字符串` | `http` (`"bearer"`) | 提示客户端识别承载令牌的格式。承载令牌通常由授权服务器生成，因此此信息主要用于文档目的。 |
| 流程 | [OAuth流程对象](#oauth-flows-object) | `oauth2` | ***必需***。包含支持的流程类型配置信息的 对象。 |
| OpenId Connect URL | `字符串` | `openIdConnect` | ***必需***。用于发现OAuth2配置值的OpenId Connect URL。这*必须*采用URL的形式。OpenID Connect标准要求使用TLS。 |

此对象

可以使用 [规范扩展](#specification-extensions) 进行扩展。

---

#### 4.8.30 Security Requirement 对象

列出执行此操作所需的安全性方案。每个属性使用的名称*必须*对应于在[安全方案](#componentsSecuritySchemes)下[组件对象](#components-object)中声明的安全方案。

包含多个方案的安全需求对象要求所有方案*必须*满足才能授权请求。这支持需要多个查询参数或HTTP标头来传递安全信息的场景。

当在[OpenAPI对象](#openapi-object)或[操作对象](#operation-object)上定义安全需求对象的列表时，列表中只需要满足其中一个安全需求对象即可授权请求。

##### 4.8.30.1 模式化字段

| 字段模式 | 类型 | 描述 |
|----|:--:|----|
| {名称} | \[`string`\] | 每个名称*必须*对应于在[安全方案](#componentsSecuritySchemes)下[组件对象](#components-object)中声明的安全方案。如果安全方案的类型为`"oauth2"`或`"openIdConnect"`，则该值为执行所需的一系列范围名称，如果授权不需要指定的范围，则该列表*可以*为空。对于其他安全方案类型，该数组*可以*包含执行所需的一系列角色名称，但在其他方面未定义或不在带内交换。 |

---

### 4.9 规范扩展

虽然OpenAPI规范试图适应大多数用例，但可以在某些点添加其他数据来扩展规范。

扩展属性实现为模式化字段，这些字段始终以`"x-"`为前缀。

| 字段模式 | 类型 | 描述 |
|----|:--:|----|
| ^x- | 任何 | 允许扩展OpenAPI模式。字段名称*必须*以`x-`开头，例如`x-internal-id`。以`x-oai-`和`x-oas-`开头的字段名称保留用于[OpenAPI Initiative](https://openapis.org.cn/)定义的用途。该值可以为`null`、基本类型、数组或对象。 |

可用的工具可能支持也可能不支持扩展，但这些工具也可以扩展以添加请求的支持（如果工具是内部的或开源的）。

---

## A. 附录 A：修订历史

| 版本      | 日期       | 备注                                  |
|-----------|------------|---------------------------------------|
| 3.1.0     | 2021-02-15 | OpenAPI规范3.1.0版本                  |
| 3.1.0-rc1 | 2020-10-08 | 3.1规范的rc1版本                      |
| 3.1.0-rc0 | 2020-06-18 | 3.1规范的rc0版本                      |
| 3.0.3     | 2020-02-20 | OpenAPI规范3.0.3修订版                |
| 3.0.2     | 2018-10-08 | OpenAPI规范3.0.2修订版                |
| 3.0.1     | 2017-12-06 | OpenAPI规范3.0.1修订版                |
| 3.0.0     | 2017-07-26 | OpenAPI规范3.0.0版本                  |
| 3.0.0-rc2 | 2017-06-16 | 3.0规范的rc2版本                      |
| 3.0.0-rc1 | 2017-04-27 | 3.0规范的rc1版本                      |
| 3.0.0-rc0 | 2017-02-28 | 3.0规范的实现者草稿                   |
| 2.0       | 2015-12-31 | 将Swagger 2.0捐赠给OpenAPI Initiative |
| 2.0       | 2014-09-08 | Swagger 2.0版本                       |
| 1.2       | 2014-03-14 | 正式文档的初始版本。                  |
| 1.1       | 2012-08-22 | Swagger 1.1版本                       |
| 1.0       | 2011-08-10 | Swagger规范的第一个版本               |
