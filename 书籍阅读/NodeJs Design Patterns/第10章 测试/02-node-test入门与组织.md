---
title: 02 node:test 入门与测试组织
tags: [Node.js, 读书总结, 测试, node-test]
book: Node.js Design Patterns 4e
chapter: 10
section: 02
doc_snapshot: Node.js v26.15.1 LTS (2026-12-22)
---

# 02 · node:test 入门与测试组织

> [!quote] 一句话核心
> Node 内置的测试运行器由 `node:test`（用例 API）+ `node:assert`（断言）+ `node --test`（执行与报告）组成。**零依赖**即可写单元测试，并能按文件/名称过滤、并发执行、输出 TAP/spec 等报告。

⬅️ [[书籍阅读/NodeJs Design Patterns/第10章 测试/01-测试基础与测试金字塔|01 测试基础与测试金字塔]] ｜ 🏠 [[书籍阅读/NodeJs Design Patterns/第10章 测试/00-第10章导读|本章导读]] ｜ 下一篇 [[书籍阅读/NodeJs Design Patterns/第10章 测试/03-异步测试与Mock|03 异步测试与 Mock]] ➡️

---

## 💻 第一个单元测试

```js
// src/math.test.js —— 与被测文件同目录，*.test.js 会被运行器自动发现
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { discount } from './math.js'

test('满 100 减 10', () => {
  assert.equal(discount(120), 110)
})

test('未满 100 不打折', () => {
  assert.equal(discount(99), 99)
})
```

```bash
# 运行：自动发现 **/*.test.js、**/test/**/*.js 等
node --test

# 只看匹配名称的用例 / 指定文件 / 开启监听重跑
node --test --test-name-pattern="折扣"
node --test src/math.test.js
node --test --watch

# 覆盖率与报告器
node --test --experimental-test-coverage
node --test --test-reporter=spec      # spec | tap | dot | junit | lcov
node --test --test-reporter=junit --test-reporter-destination=report.xml
```

## 🗂️ 组织：describe / it / before / after

```js
import { describe, it, before, after, beforeEach } from 'node:test'
import assert from 'node:assert/strict'

describe('UserRepository', () => {
  let repo
  before(async () => { repo = await createTestRepo() })       // 整个套件一次
  beforeEach(() => repo.clear())                               // 每个用例前
  after(async () => { await repo.close() })                   // 收尾

  it('找不到返回 null', async () => {
    assert.equal(await repo.findById(999), null)
  })

  it('创建后可按 id 取回', async () => {
    const u = await repo.create({ name: 'Ada' })
    assert.equal((await repo.findById(u.id)).name, 'Ada')
  })

  describe('校验', () => {                                     // 可嵌套子套件
    it('name 必填', async () => {
      await assert.rejects(() => repo.create({}), /name/)
    })
  })
})
```

| 写法 | 适用 | 备注 |
| :--- | :--- | :--- |
| `test('名称', fn)` | 简单独立用例 | 顶层直接写 |
| `describe` + `it` | 一组共享准备/清理 | 套件钩子 `before/after/beforeEach/afterEach` |
| `t.test('子用例', fn)` | 在用例内部再拆步骤 | `await t.test(...)` 串行等待 |
| 跳过 / 只跑 | `test('x', { skip: true }, fn)` / `{ only: true }` | CI 前记得清理 `.only` |
| 参数化 | `for (const [in, out] of cases) test(...)` | 或用 `test` 循环生成多个用例 |

```js
// 参数化：用循环给每个用例生成独立测试条目，失败时一眼看出是哪个输入
const cases = [[0, 0], [99, 99], [100, 90], [250, 225]]
for (const [input, expected] of cases) {
  test(`discount(${input}) === ${expected}`, () => assert.equal(discount(input), expected))
}
```

> [!warning] 用 node:test 的注意点
> - **断言用 `node:assert/strict`**：`strict` 版本的 `equal` 是 `===`，避免弱相等坑。
> - **异步用例必须 `return` 或 `await` Promise**，否则运行器会在完成前判定通过。
> - **并行**：同一文件的顶层用例默认并行执行（除非用 `describe` 分组或用 `--test-concurrency=1`）；共享全局状态的用例要注意隔离。
> - **`.only` / `.skip` 残留** 会把整个流水线变假绿。

> [!info]- 🔍 书 × 官网核对（Node.js v26.15.1 LTS）
> | 核对点 | 书中说法 | 官网当前口径 | 结论 |
> | :--- | :--- | :--- | :--- |
> | `node:test` 模块组成 | `test`、`describe`、`it`、`before/after`、mock | 官网 `node:test` 一致 | 一致 |
> | `node --test` 文件发现 | 自动发现 `**/*.test.?(c|m)js` 等命名约定 | 官网 Test runner 执行模型章节一致（还支持 `--test` 通配符参数） | 一致 |
> | 覆盖率选项 | `--experimental-test-coverage` | 官网选项仍在；并提供 `--test-coverage-*` 系列阈值开关 | 一致 |
> | 报告器 | spec / tap / dot / junit | 官网 `--test-reporter` 支持多个，含 `junit`、`lcov` | 一致 |
>
> 官方出处：[node:test](https://nodejs.org/api/test.html) ｜ [Test runner execution model](https://nodejs.org/api/test.html#test-runner-execution-model)

> [!quote]- 🧠 自测
> **Q1：** 运行器如何"发现"测试文件？
> **A1：** `node --test` 按命名与目录约定自动匹配（`*.test.js`、`test/**` 等），也可显式传入文件或通配符。
>
> **Q2：** `describe` 的钩子执行顺序？
> **A2：** 进入套件前执行一次 `before`，每个用例前 `beforeEach`，用例后 `afterEach`，套件结束后 `after`。

🔗 **前置**：[[书籍阅读/NodeJs Design Patterns/第10章 测试/01-测试基础与测试金字塔|01 测试基础与测试金字塔]] ｜ **相关**：[[书籍阅读/NodeJs Design Patterns/第10章 测试/03-异步测试与Mock|03 异步测试与 Mock]]

⬅️ [[书籍阅读/NodeJs Design Patterns/第10章 测试/01-测试基础与测试金字塔|01 测试基础与测试金字塔]] ｜ 🏠 [[书籍阅读/NodeJs Design Patterns/第10章 测试/00-第10章导读|本章导读]] ｜ 下一篇 [[书籍阅读/NodeJs Design Patterns/第10章 测试/03-异步测试与Mock|03 异步测试与 Mock]] ➡️
