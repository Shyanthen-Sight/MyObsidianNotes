---
title: 02 工具 Tools（TS SDK v1.x）
tags: [MCP, TS SDK, 完整翻译, 核心]
source: https://ts.sdk.modelcontextprotocol.io/server.html
spec_version: 2026-07-28
translated: 2026-12-28
---

# 02 工具 Tools（TS SDK v1.x）

> [!quote] 一句话核心
> `registerTool` 用 Zod 推导 `inputSchema` / `outputSchema`；`structuredContent` 与文本序列化并行返回，工具错误通过 `isError: true` 交模型自纠，而非抛 JSON-RPC 错误。

📖 [[00-导航目录|返回导航目录]] ｜ ⬅️ 上一篇 [[01-Server概览与运行]] ｜ ｜ 🏠 最后一篇

---

## 🧠 本篇知识树

```mermaid
mindmap
  root((registerTool))
    模式
      inputSchema Zod
      outputSchema Zod
      structuredContent
    内容块
      text image audio
      resource resource_link
    错误
      isError true
      不抛 JSON-RPC 错误
    防护
      maxToolInputElements
    变更通知
      sendToolListChanged v1.x
```

---

## 📄 官方原文完整翻译

> [!quote] 原文出处
> https://ts.sdk.modelcontextprotocol.io/server.html（Tools 一节）

---

## Tools（工具）

工具让 MCP 客户端请求你的服务端执行动作。它们通常是 LLM 调用你的应用的主要途径。

典型的 `registerTool` 注册如下：

```typescript
server.registerTool(
    'calculate-bmi',
    {
        title: 'BMI Calculator',
        description: 'Calculate Body Mass Index',
        inputSchema: {
            weightKg: z.number(),
            heightM: z.number()
        },
        outputSchema: { bmi: z.number() }
    },
    async ({ weightKg, heightM }) => {
        const output = { bmi: weightKg / (heightM * heightM) };
        return {
            content: [{ type: 'text', text: JSON.stringify(output) }],
            structuredContent: output
        };
    }
);
```

该片段仅作示意；可运行的工具暴露示例见：

* `simpleStreamableHttp.ts`
* `toolWithSampleServer.ts`

### Image and audio results（图像与音频结果）

工具可在文本之外返回图像与音频内容。使用带相应 MIME 类型的 base64 编码数据：

```typescript
// 例如 const chartPngBase64 = fs.readFileSync('chart.png').toString('base64');
server.registerTool('generate-chart', { description: 'Generate a chart image' }, async () => ({
    content: [
        {
            type: 'image',
            data: chartPngBase64,
            mimeType: 'image/png'
        }
    ]
}));

// 例如 const audioBase64 = fs.readFileSync('speech.wav').toString('base64');
server.registerTool(
    'text-to-speech',
    {
        description: 'Convert text to speech',
        inputSchema: { text: z.string() }
    },
    async ({ text }) => ({
        content: [
            {
                type: 'audio',
                data: audioBase64,
                mimeType: 'audio/wav'
            }
        ]
    })
);
```

### Embedded resource results（嵌入资源结果）

工具可以返回嵌入资源，从而在其响应中附加完整资源对象：

```typescript
server.registerTool('fetch-data', { description: 'Fetch and return data as a resource' }, async () => ({
    content: [
        {
            type: 'resource',
            resource: {
                uri: 'data://result',
                mimeType: 'application/json',
                text: JSON.stringify({ key: 'value' })
            }
        }
    ]
}));
```

### Error handling（错误处理）

要表明工具调用失败，在结果中设置 `isError: true`。`content` 描述出错原因：

```typescript
server.registerTool('risky-operation', { description: 'An operation that might fail' }, async () => {
    try {
        const result = await doSomething();
        return { content: [{ type: 'text', text: result }] };
    } catch (err) {
        return {
            content: [{ type: 'text', text: `Error: ${err.message}` }],
            isError: true
        };
    }
});
```

### Tool change notifications（工具变更通知）

当工具在运行时被添加、移除或更新时，服务端会自动通知已连接的客户端。这在调用 `registerTool()`，或对 `RegisteredTool` 调用 `remove()`、`enable()`、`disable()`、`update()` 时发生。你也可以手动触发：

```typescript
server.sendToolListChanged();
```

### ResourceLink outputs（ResourceLink 输出）

工具可以返回 `resource_link` 内容项来引用大型资源，而无需直接嵌入，使客户端只取所需内容。

README 的 `list-files` 示例从概念上展示了该模式；具体用法见 `src/examples/server` 中的 Streamable HTTP 示例。

### Limit the number of elements in tool arguments（限制工具参数元素数量）

`tools/call` 请求的 `arguments` 中可携带非常大的数组与对象。`McpServer` 可以限制它接受的元素数量。向构造函数传入 `maxToolInputElements`：单次调用参数中可包含的数组元素与对象成员总数上限。它必须是至少为 1 的数字，或为 `Infinity` 表示不限制。

```typescript
const server = new McpServer({ name: 'my-server', version: '1.0.0' }, { maxToolInputElements: 10_000 });
```

该限制默认关闭——不设置则行为不变。设置后，若某次调用超出上限，该调用会返回 `isError: true` 的工具结果并注明限制值，且该结果发生在 schema 校验运行之前，服务端继续处理其他调用。请选择高于你的工具合法可接受的最大参数规模的值。传输层的 `maxRequestBodySize`（默认 4 MiB）是请求大小的主要限制；`maxToolInputElements` 则是针对可能接收大载荷服务端的、对元素数量的更细粒度限制。

---

## 🤖 AI 总结

**一句话结论**：SDK 的 `registerTool` 是规范中 Tools 原语的直接落地，内容块体系与 `isError` 约定跨版本一致；仅列表变更推送方式随 `2026-07-28` 发生了代际变化。

1. **模式与结果**：Zod 对象自动推导输入/输出模式；返回值同时给 `content`（文本序列化）与 `structuredContent`（结构化数据），兼顾新旧客户端。
2. **内容块**：图像、音频、嵌入资源与 `resource_link` 均严格落在 `content` 数组内，遵循统一的 MIME 与 base64 约定。
3. **错误处理**：工具执行失败应返回 `{ content: [...], isError: true }` 让模型自纠，而不是抛 JSON-RPC 错误；后者只用于协议层错误。
4. **防护与差异**：`maxToolInputElements` 在模式校验前拦截超大参数（SDK 扩展，非规范要求）；v1.x 的 `sendToolListChanged()` 直接推送，在新规范下改由客户端经 `subscriptions/listen` 的 `toolsListChanged` 过滤器接收。

---

📖 [[00-导航目录|返回导航目录]] ｜ ⬅️ 上一篇 [[01-Server概览与运行]] ｜ ｜ 🏠 最后一篇
