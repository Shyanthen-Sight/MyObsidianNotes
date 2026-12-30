---
title: 接口文档学习笔记：OpenAPI 规范 3.1.0 从结构到落地
tags: [接口文档, OpenAPI, Swagger, RESTful, API设计, 契约测试, 学习笔记]
source: https://spec.openapis.org.cn/oas/v3.1.0.html
created: 2026-12-30
handwriting-page-id: 094ee95a-654d-4890-a0df-e9b6bd34a5ba
---

# 接口文档学习笔记：OpenAPI 规范 3.1.0 从结构到落地

> [!quote] 一句话核心  
> 接口文档的价值不在于「把字段写成散文」，而在于产出一份**机器可读的契约**：同一份 OpenAPI 文档可以同时驱动文档展示、客户端/服务端代码生成、 Mock 与契约测试。学习接口文档，本质是学习如何用规范的对象模型把 HTTP 契约表达完整、无歧义。

> [!info] 资料来源与定位
>
> - **一手规范**：[OpenAPI Initiative 注册中心（中文）](https://spec.openapis.org.cn/) → [OpenAPI 规范 v3.1.0](https://spec.openapis.org.cn/oas/v3.1.0.html)。该站是 OpenAPI Initiative 官方规范与注册中心的中文 HTML 版本，提供 OAS `v3.1.0`、`v3.0.3 / 3.0.2 / 3.0.1 / 3.0.0`、`v2.0`（即 Swagger 2.0）、[Arazzo v1.0.0](https://spec.openapis.org.cn/arazzo/v1.0.0.html) 以及非规范性 JSON Schema。
> - **本笔记范围**：先建立「接口文档 → OpenAPI 规范」的整体地图，再拆解 3.1.0 的核心对象、最小完整示例、版本差异与编写流程；后续专题见 [[标准开发/接口文档/README|学习规划与笔记体系]]。
> - **阅读策略**：规范原文按「4.8.1～4.8.24+」逐个对象定义，适合查阅不适合通读；本笔记按「为什么 → 长什么样 → 怎么写 → 怎么验」重组。

## 🧠 知识树

```mermaid
mindmap
  root((接口文档 / OpenAPI))
    为什么需要
      人读: 理解能力边界
      机读: 生成文档/代码/Mock/测试
      契约先行: 前后端并行
    规范地图
      OAS 3.1.0 当前主线
      OAS 3.0.3 平台兼容档
      OAS 2.0 Swagger 遗留
      Arazzo 1.0 工作流编排
      注册中心 Registry
    文档骨架
      openapi + info 必需
      servers 环境地址
      paths 接口清单
      webhooks 被动接收
      components 复用池
      security / tags / externalDocs
    核心对象
      Path Item 路径项
      Operation 操作
      Parameter 参数
      Request Body / Media Type
      Responses / Response
      Schema 数据模型
      Reference $ref
    版本差异 3.1 vs 3.0
      JSON Schema 2020-12
      type 数组取代 nullable
      webhooks 与 pathItems
      $ref 允许兄弟键
    落地流程
      定义资源与状态码
      抽象 components
      补示例与安全
      校验 + 生成 + 契约测试
```

---

## 一、先把概念对齐：接口文档与 OpenAPI 规范

**接口文档**描述的是「调用方如何与一个服务交互」：有哪些端点、接受什么参数与请求体、返回什么状态码与数据结构、如何鉴权、出错时长什么样。它可以是一段自然语言说明，也可以是机器可读的契约文件。

**OpenAPI 规范（OAS）** 给出的正是后者的标准定义。规范原文（第 2 节）表述为：

> OpenAPI 规范定义了一种标准的、与编程语言无关的 HTTP API 接口描述，使人和计算机都能够发现并理解服务的能力，而无需访问源代码、其他文档或检查网络流量。

由此可以推出三个关键性质：

1. **语言无关**：与 Java、Python、Node.js 或框架解耦，只描述 HTTP 层面的契约。
2. **人机双读**：人通过 Swagger UI / ReDoc 阅读，工具通过解析文档生成 SDK、服务端骨架、Mock 服务与测试用例。
3. **单一事实来源（Single Source of Truth）**：接口变更先改契约，再同步实现与文档，避免「代码改了文档没改」。

> [!note] 规范版本 ≠ API 版本  
> 根字段 `openapi: 3.1.0` 指的是**所用 OAS 规范版本**；`info.version: 1.2.0` 指的是**这份 API 文档/接口自身的版本**。两者相互独立，不可混用。

## 二、站点地图：spec.openapis.org.cn 该读什么

| 板块               | 地址/版本                                  | 学习用途                   |
| :--------------- | :------------------------------------- | :--------------------- |
| OpenAPI 规范       | `v3.1.0`（当前主线）                         | 主读对象，对应本文全部内容          |
| OpenAPI 规范       | `v3.0.3` / `3.0.2` / `3.0.1` / `3.0.0` | 兼容旧平台时查阅差异             |
| OpenAPI 规范       | `v2.0`                                 | 维护 Swagger 2.0 遗留项目时查阅 |
| Arazzo 规范        | `v1.0.0`                               | 进阶：多个 API 调用编排成工作流     |
| 注册中心             | `/registry/index.html`                 | 查找公开 API 描述与生态资源       |
| 非规范性 JSON Schema | `oas/3.1/schema/latest.html` 等         | 做自动校验、写校验脚本时引用         |

建议阅读顺序：**先读 3.1.0 的「2. 简介」「3. 定义」「4.3 文档结构」「4.4 数据类型」**，建立骨架；再把「4.8 模式」当字典按需查阅具体对象，不必从第 4.8.1 节一路背到结尾。

## 三、文档骨架：根对象与字段分层

一份 OpenAPI 文档可以是单个 `openapi.yaml` / `openapi.json`（规范建议根文件命名为 `openapi.json` 或 `openapi.yaml`），也可以通过 `$ref` 拆成多个相互引用的文件（第 4.3 节）。

### 3.1 根对象（4.8.1 OpenAPI 对象）

| 字段                  | 类型                                 |  必填 | 作用                                |
| :------------------ | :--------------------------------- | :-: | :-------------------------------- |
| `openapi`           | string                             |  ✅  | OAS 版本号，工具据此选择解析规则                |
| `info`              | Info 对象                            |  ✅  | API 元数据（`title`、`version` 必填）     |
| `jsonSchemaDialect` | string                             |  —  | 文档内 Schema 的 `$schema` 默认值，须为 URI |
| `servers`           | Server 对象数组                        |  —  | 目标服务器地址；缺省或空数组时默认为 `url: /`       |
| `paths`             | Paths 对象                           |  —  | 可用路径与操作                           |
| `webhooks`          | Map[string, Path Item | Reference] |  —  | API 主动接收的传入 Webhook（3.1 新增）       |
| `components`        | Components 对象                      |  —  | 可复用组件池                            |
| `security`          | Security Requirement 数组            |  —  | 全局安全需求；数组元素之间是「或」关系               |
| `tags`              | Tag 对象数组                           |  —  | 标签及展示元数据                          |
| `externalDocs`      | External Documentation 对象          |  —  | 额外外部文档                            |

**3.1 的必填规则变化**：`openapi`、`info` 始终必填，此外 `paths`、`webhooks`、`components` 三者**至少出现一项**。因此纯 Webhook 文档或纯组件库文档也是合法的。

### 3.2 分层覆盖规则（写文档时最容易混淆的地方）

配置可以在三个层级出现，**子级覆盖父级，但不能删除父级参数**：

```text
根级 OpenAPI 对象        servers / security
   └─ Path Item 对象      servers / parameters
        └─ Operation 对象  servers / security / parameters
```

- `parameters`：同名（同 `name` + `in`）可在操作级覆盖路径级定义，但无法移除路径级参数。
- `security`：操作级声明会覆盖全局声明；若要让某接口**免鉴权**，在操作级写 `security: []`（空数组），而不是省略该字段。
- `servers`：操作级 > 路径级 > 根级。

### 3.3 核心对象速查（按规范 4.8.x 章节编号）

| 规范章节      | 对象                       | 关键字段与要点                                                                                                                             |
| :-------- | :----------------------- | :---------------------------------------------------------------------------------------------------------------------------------- |
| 4.8.2     | **Info**                 | `title`、`version` 必填；3.1 新增 `summary`；`description` 支持 CommonMark                                                                   |
| 4.8.5     | **Server**               | `url` 必填，支持 `{variable}` 模板；`variables` 定义默认值与枚举                                                                                    |
| 4.8.7     | **Components**           | `schemas`、`responses`、`parameters`、`examples`、`requestBodies`、`headers`、`securitySchemes`、`links`、`callbacks`、3.1 新增 `pathItems`    |
| 4.8.8     | **Paths**                | 键为以 `/` 开头的相对路径，可含 `{id}` 路径模板                                                                                                      |
| 4.8.9     | **Path Item**            | `get/put/post/delete/options/head/patch/trace`、`$ref`、`parameters`、`servers`                                                        |
| 4.8.10    | **Operation**            | `operationId`（全文档唯一，强烈建议）、`tags`、`summary`、`description`、`parameters`、`requestBody`、`responses`、`security`、`deprecated`、`callbacks` |
| 4.8.12    | **Parameter**            | `name` + `in`（`query`/`header`/`path`/`cookie`）；`in: path` 时 `required: true` 强制；`style`/`explode` 控制序列化                            |
| 4.8.13    | **Request Body**         | `content`（媒体类型 → Media Type 对象）、`required`、`description`                                                                            |
| 4.8.14    | **Media Type**           | `schema`、`example`、`examples`（**键为名称的映射**）、`encoding`                                                                               |
| 4.8.16–17 | **Responses / Response** | 键为 HTTP 状态码字符串或 `default`；每个 Response 必须含 `description`；`content` 定义响应体                                                             |
| 4.8.23    | **Reference**            | `$ref` 指向 JSON Pointer（如 `#/components/schemas/Pet`）；3.1 允许同级 `summary`、`description` 覆盖目标                                          |
| 4.8.24    | **Schema**               | 3.1 起即 JSON Schema 2020-12 超集；`type` 可为数组、`nullable` 已移除                                                                            |

> [!warning] 两个易错点
>
> 1. **状态码键必须加引号**（YAML 中 `'200'` 而非 `200`）：规范要求键是字符串，`200` 会被部分 YAML 解析器读成整数。
> 2. **Schema 里的 `examples` 与 Media Type 里的 `examples` 不是同一个东西**：前者是数组（JSON Schema 2020-12 语法），后者是以示例名为键的映射对象。

## 四、一份最小但完整的 3.1.0 示例

```yaml
openapi: 3.1.0
info:
  title: 图书借阅 API
  summary: 面向校园图书馆的借阅查询与办理接口
  version: 1.0.0
  contact:
    name: 图书馆技术组
servers:
  - url: https://api.example.edu/v1
    description: 生产环境
  - url: https://{env}.example.edu/v1
    description: 多环境示例
    variables:
      env:
        default: staging
        enum: [staging, dev]
paths:
  /books/{bookId}:
    parameters:
      - name: bookId
        in: path
        required: true
        description: 图书唯一编号
        schema:
          type: string
          pattern: '^[0-9]{6}$'
    get:
      tags: [图书]
      summary: 查询单本图书
      operationId: getBookById
      responses:
        '200':
          description: 图书详情
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/Book'
              examples:
                normal:
                  value:
                    bookId: '100231'
                    title: '计算机网络'
                    available: true
        '404':
          $ref: '#/components/responses/NotFound'
  /loans:
    post:
      tags: [借阅]
      summary: 办理借阅
      operationId: createLoan
      security:
        - bearerAuth: []
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/LoanRequest'
      responses:
        '201':
          description: 借阅成功
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/Loan'
        '400':
          description: 请求参数错误
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/Error'
webhooks:
  loan.overdue:
    post:
      summary: 借阅逾期时由服务端推送
      operationId: onLoanOverdue
      requestBody:
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/Loan'
      responses:
        '200':
          description: 接收方确认
components:
  securitySchemes:
    bearerAuth:
      type: http
      scheme: bearer
      bearerFormat: JWT
  responses:
    NotFound:
      description: 资源不存在
      content:
        application/json:
          schema:
            $ref: '#/components/schemas/Error'
  schemas:
    Book:
      type: object
      required: [bookId, title, available]
      properties:
        bookId:
          type: string
        title:
          type: string
        available:
          type: boolean
        borrowedAt:
          type: [string, 'null']   # 3.1 写法：可空用类型数组，不再用 nullable
          format: date-time
    LoanRequest:
      type: object
      required: [bookId, readerId]
      properties:
        bookId:
          type: string
        readerId:
          type: string
    Loan:
      type: object
      properties:
        loanId:
          type: string
        bookId:
          type: string
        readerId:
          type: string
    Error:
      type: object
      required: [code, message]
      properties:
        code:
          type: string
        message:
          type: string
```

这份示例覆盖了「根信息 → 环境 → 路径参数 → 请求体 → 响应 → 复用组件 → 安全 → Webhook」的完整闭环，可作为自己写文档时的骨架模板。

## 五、版本选型：3.1 / 3.0 / 2.0 怎么选

| 维度         | OAS 3.1.0                                                  | OAS 3.0.3                    | OAS 2.0（Swagger）             |
| :--------- | :--------------------------------------------------------- | :--------------------------- | :--------------------------- |
| Schema 基础  | JSON Schema 2020-12 超集                                     | 简化的 JSON Schema Draft 4 子集   | 自有 Schema 定义                 |
| 可空表达       | `type: [string, 'null']`                                   | `nullable: true`             | `x-nullable`（非标准）            |
| 传入 Webhook | `webhooks` 顶层字段                                            | 仅 `callbacks`（依赖先有请求）        | 不支持                          |
| `$ref` 兄弟键 | 允许 `summary`/`description`                                 | 忽略同级字段                       | 忽略同级字段                       |
| 复用路径项      | `components.pathItems`                                     | 不支持                          | 不支持                          |
| 顶层必填       | `openapi` + `info` +（`paths`/`webhooks`/`components` 至少一项） | `openapi` + `info` + `paths` | `swagger` + `info` + `paths` |
| 典型场景       | 新项目、现代工具链                                                  | 企业网关/平台仅支持 3.0.x             | 遗留系统维护                       |

**选型建议**：新建项目默认 3.1.0；若对接的 API 管理平台、网关或自研转换器只接受 `^3\.0\.\d$`，则维护一份 3.0.3 降级档（注意 `nullable`、`examples`、`const`、`exclusiveMinimum`、`$ref` 兄弟键、`webhooks` 等均需改写）。3.1 的核心变化可参考官方博客 [OpenAPI 3.1 的新功能](https://openapis.org.cn/blog/2020/12/15/from-apidays-paris-openapi-3-1-coming-soon) 与 [v3.1 工具开发者资源](https://openapis.org.cn/blog/2022/05/11/openapi-v3-1-resources-for-tooling-developers)。


## 六、从零写一份接口文档的六步流程

1. **划定契约边界**：明确资源名词、版本前缀、认证方式与环境地址（`servers`）。先定资源，再定动作，避免把 RPC 式动词塞进路径。
2. **列出路径与操作**：每个 `path` 下的 HTTP 方法对应一个 `Operation`，为每个操作写唯一 `operationId` 与 `tags`，这是代码生成与测试定位的锚点。
3. **补全参数与状态码**：区分 `path`/`query`/`header`/`cookie`；`path` 参数必须 `required: true`；每个操作至少给出成功码与 `default` 错误响应，并写明 `description`。
4. **定义数据模型**：把请求/响应结构抽到 `components.schemas`，用 `required`、`enum`、`pattern`、`format`、`oneOf`/`allOf` 表达约束，避免把所有字段都写成 `string`。
5. **抽取复用组件**：重复出现的响应、参数、请求体、安全方案分别放进 `components` 的对应槽位，用 `$ref` 引用；3.1 可用 `$ref` 同级 `description` 做场景化补充。
6. **校验与消费**：用规范校验器（如 `openapi-spec-validator`、Redocly CLI）检查合法性，再用 Swagger UI / ReDoc 渲染，用 Apifox / Postman 导入，最后接入契约测试与 Mock。

> [!tip] 与已有知识线的衔接
>
> - HTTP 层基础：[[计算机网络/OSI （Open System Interconnection）开放式系统互联参考模型]]、[[计算机杂学/深入理解 HTTP 反向代理（Nginx）]]
> - 接口测试与自动化：[[软件测试/roadmap/06-api-automation]]、[[软件测试/interview/testing-essentials/12-api-testing-basics]]
> - 工具与替身：[[软件测试/resources/test-tools/api-testing-tools/02-apifox]]、[[计算机杂学/什么是Mock]]、[[计算机杂学/Mock 不是万能替身]]
> - 契约先行的开发节奏：[[计算机杂学/TDD模式]]

## 七、质量自检清单

- [ ] `openapi` 与 `info.title` / `info.version` 齐全，且未混淆规范版本与 API 版本
- [ ] 所有 `operationId` 全文档唯一，所有 `tags` 命名一致
- [ ] `in: path` 的参数均标注 `required: true`，且与路径模板 `{xxx}` 一一对应
- [ ] 状态码键加引号，每个 Response 都有 `description`
- [ ] 错误响应不只写 `400`，定义了统一的 `Error` Schema 与 `default`
- [ ] 请求体与响应体都声明了 `content` 的媒体类型（如 `application/json`）
- [ ] 重复模型已抽到 `components`，`$ref` 路径均能被解析器找到
- [ ] 鉴权方案在 `components.securitySchemes` 定义，免鉴权接口显式写 `security: []`
- [ ] 至少为关键操作提供 `examples`，便于调试与文档阅读
- [ ] 通过规范校验器，且能在 Swagger UI / ReDoc 正常渲染

## 八、进阶方向

- **Arazzo 1.0.0**：当业务流程需要串联多个 API 调用（步骤、输入输出映射、失败处理）时，用 Arazzo 描述工作流，与 OAS 互补。
- **JSON Schema 深度**：3.1 之后 Schema 就是标准 JSON Schema，掌握 `if/then/else`、`unevaluatedProperties`、`$defs` 能显著提升约束表达力。
- **契约测试**：以 OpenAPI 文档为基准做请求/响应校验（如 Schemathesis、Dredd、Pact），防止实现与文档漂移。

---

## 参考与章节索引

- 官方规范：<https://spec.openapis.org.cn/oas/v3.1.0.html> — 重点章节：2 简介、3 定义、4.3 文档结构、4.4 数据类型、4.8.1–4.8.24 对象定义
- 规范首页：<https://spec.openapis.org.cn/> — 版本清单与 Arazzo、注册中心入口
- 官方中文博客：[OpenAPI 3.1 的新功能](https://openapis.org.cn/blog/2020/12/15/from-apidays-paris-openapi-3-1-coming-soon)、[v3.1 工具开发者资源](https://openapis.org.cn/blog/2022/05/11/openapi-v3-1-resources-for-tooling-developers)
- 官方学习站：[learn.openapis.org.cn — 什么是引用](http://learn.openapis.org.cn/referencing/overview.html)

> 返回：[[标准开发/接口文档/README|接口文档 · 学习规划与笔记体系]]
