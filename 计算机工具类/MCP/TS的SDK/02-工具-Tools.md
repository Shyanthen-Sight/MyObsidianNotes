---
title: 02 工具（Tools）与调用限制（v1.x）
tags: [MCP, TS SDK, 文档翻译]
source: https://ts.sdk.modelcontextprotocol.io/server.html
sdk_version: v1.x
translated: 2026-12-28
---

# Tools、Resources 与 Prompts：Tools（工具）

> [!quote] 原文出处
> https://ts.sdk.modelcontextprotocol.io/server.html（Tools 一节）

⬅️ [[01-Server概览与运行]] ｜ 🏠 [[00-导航与整体分析]] ｜ [[03-资源-提示词-补全与日志]] ➡️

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

> [!info]- 📌 本篇要点分析
> 这一节是 SDK 用法与 [[26-服务端-Tools]] 规范类型的直接对应：`inputSchema` / `outputSchema` 由 Zod 对象推导，`structuredContent` 与文本序列化并行返回以兼顾向后兼容；图像、音频、嵌入资源、资源链接与错误结果均严格落在 `content` 内容块体系内。工具错误必须通过 `isError: true` 返回给模型自纠，而非抛 JSON-RPC 错误——与 [[35-Schema-能力发现与订阅类型]] 中 `CallToolResult.isError` 的规定完全一致。`maxToolInputElements` 是 SDK 提供的额外防护，在模式校验之前拦截超大参数，与拒绝服务防护相关，规范本身不定义该参数。注意 v1.x 的 `sendToolListChanged()` 属于旧版列表变更推送，2026-07-28 规范下客户端经 `subscriptions/listen` 的 `toolsListChanged` 过滤器接收（见 [[09-交互模式-订阅]]）。
