---
title: 08 Node.js 访问操作系统服务
tags: [Node.js, 读书总结, 系统能力]
book: Node.js Design Patterns 4e
chapter: 1
section: 08
doc_snapshot: Node.js v26.15.1 LTS (2026-12-22)
---

# 08 · 访问操作系统服务

> [!quote] 一句话核心
> Node 的 JS 不在浏览器沙箱里——它通过核心模块**直接调用操作系统能力**：文件、TCP/UDP、HTTP、加密、进程、子进程；能力越大，越要自己把好权限和输入两道门。

⬅️ [[书籍阅读/NodeJs Design Patterns/第1章 Node.js平台/07-Node.js与现代JavaScript|07 现代 JavaScript]] ｜ 🏠 [[书籍阅读/NodeJs Design Patterns/第1章 Node.js平台/00-第1章导读|本章导读]] ｜ 下一篇 [[书籍阅读/NodeJs Design Patterns/第1章 Node.js平台/09-原生代码与Node-API|09 原生代码与 Node-API]] ➡️

---

## 🎯 Node 手里有哪些系统能力

原书用一句话概括：Node 虽然用 JavaScript，但并不跑在浏览器边界内，因此能为操作系统的主要服务提供绑定。

| 核心模块 | 能力 | 典型用途 |
| :--- | :--- | :--- |
| `node:fs` | 读写文件、目录、权限 | 配置、日志、静态资源、本地数据 |
| `node:net` | TCP / IPC socket | 自定义协议、数据库客户端、代理 |
| `node:dgram` | UDP socket | 低延迟广播、DNS、游戏 / IoT |
| `node:http` / `node:https` | HTTP(S) 服务器与客户端 | Web 服务、反向代理、WebHook |
| `node:crypto` | 哈希、HMAC、对称/非对称加密、随机数 | 密码存储、签名、TLS 辅助 |
| `node:v8` / `node:vm` | 访问 V8 内部信息 / 在独立上下文执行代码 | 性能调优、沙箱化脚本 |
| `node:child_process` | 启动并通信其他进程 | 调用系统命令、并行计算、复用现有程序 |
| `process`（全局） | 当前进程信息与环境 | 环境变量、命令行参数、退出码、信号 |

```mermaid
flowchart LR
    APP["你的 Node 进程"]
    APP --> FS["fs<br/>文件系统"]
    APP --> NET["net / dgram / http<br/>网络"]
    APP --> CRYPTO["crypto<br/>加密 / 哈希"]
    APP --> CP["child_process<br/>子进程"]
    CP --> OTHER["其他程序<br/>git · ffmpeg · python …"]
    FS --> OS["操作系统内核"]
    NET --> OS
    CRYPTO --> OS
    APP --> PROC["process<br/>env · argv · cwd · exit"]
```

## 🛠️ 示例 1：读取进程信息（`process`）

`process` 是全局变量，不用 `require` 就能用。最常用的两块是 `process.argv`（启动参数）与 `process.env`（环境变量）：

```js
// args.mjs —— CLI 参数：process.argv 的前两项是 node 路径和脚本路径
console.log(process.argv)
// 运行 node args.mjs --port 8080 --debug
// → ['/usr/bin/node', '/app/args.mjs', '--port', '8080', '--debug']
```

手工解析 `argv` 又土又容易错，Node 18.3+ 自带 `util.parseArgs`：

```js
// cli.mjs —— 用 node:util 的 parseArgs 解析参数（Node 18.3+，建议 Node 22+）
import { parseArgs } from 'node:util'

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    port:  { type: 'string', short: 'p', default: '3000' },
    debug: { type: 'boolean', short: 'd', default: false },
    host:  { type: 'string', default: '127.0.0.1' },
  },
})

console.log('选项:', values)
console.log('位置参数:', positionals)
console.log('环境:', process.env.NODE_ENV ?? '(未设置)')
```

```bash
$ NODE_ENV=development node cli.mjs input.txt -p 8080 -d
选项: { port: '8080', debug: true, host: '127.0.0.1' }
位置参数: [ 'input.txt' ]
环境: development
```

> [!warning] `process.env` 的三个坑
> 1. **值永远是字符串**（或 `undefined`）：`PORT=3000` 拿到的是 `'3000'`，判断时要自己 `Number()`，`if (process.env.DEBUG)` 对 `'false'` 也是真。
> 2. **修改只影响当前进程及其子进程**：`process.env.FOO = 'bar'` 不会改到父 shell。
> 3. **不要把它当配置数据库**：环境变量适合部署期可变项（端口、密钥、运行模式），复杂配置用配置文件并校验结构。

## 🛠️ 示例 2：文件与网络（`fs` / `http` / `fetch`）

```js
// files.mjs —— 优先用 fs/promises，配合 await 读起来像同步代码
import { readFile, writeFile, stat } from 'node:fs/promises'

const info = await stat('./package.json')
console.log('大小:', info.size, '字节')

const text = await readFile('./package.json', 'utf8') // 传 'utf8' 才得到字符串
const pkg = JSON.parse(text)
console.log('name:', pkg.name)

await writeFile('./out.txt', `name=${pkg.name}\n`, 'utf8')
```

```js
// server.mjs —— 核心 http 模块几十行就能起一个服务
import http from 'node:http'

const server = http.createServer((req, res) => {
  if (req.url === '/health') {
    res.writeHead(200, { 'content-type': 'application/json' })
    res.end(JSON.stringify({ ok: true, pid: process.pid }))
    return
  }
  res.writeHead(404)
  res.end('Not Found')
})

server.listen(3000, () => console.log('listening on http://localhost:3000'))

// Node 18+ 全局自带 fetch（与浏览器同源 API），可以直接调自己
const res = await fetch('http://localhost:3000/health')
console.log(res.status, await res.json())

server.close() // 关闭监听句柄，进程才能退出
```

```text
$ node server.mjs
listening on http://localhost:3000
200 { ok: true, pid: 24516 }
```

## 🛠️ 示例 3：调用外部进程（`child_process`）

```js
// git-version.mjs —— 用 execFile 而不是 exec，避免把参数拼进 shell
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'

const execFileAsync = promisify(execFile)
const { stdout } = await execFileAsync('git', ['--version'])
console.log(stdout.trim()) // git version 2.x.x
```

> [!warning] `exec` vs `execFile`
> `exec('git ' + userInput)` 会把用户输入交给 shell 解释，存在命令注入风险；`execFile` 直接以参数数组启动程序，不经过 shell，是调用外部程序的首选。需要完整进程控制或流式通信时，用 `spawn` / `fork`。

## 🔐 官网补充：权限模型（原书第 1 章未涉及）

服务端 JS 能碰整个系统，所以别执行来路不明的代码。从 Node 20 起，官网提供了**权限模型**（Permission Model），默认关闭，需要显式用 `--permission` 开启，再按需放行：

```bash
# 开启权限模型：默认禁止文件写、子进程、worker、原生插件
# 只放行读取 ./data 目录
node --permission --allow-fs-read=./data app.mjs

# 需要写文件时再单独加：--allow-fs-write=./out
# 需要子进程 / worker / 原生插件时：--allow-child-process / --allow-worker / --allow-addons
```

> [!note] 权限模型不是完整沙箱
> 它能挡住误操作与一部分依赖链攻击，但**不能**替代容器、虚拟机等强隔离——尤其是不可信代码，仍应在独立沙箱里运行。具体可用开关与稳定性请以官网权限页为准。

> [!warning] 边界、坑与反模式
> 1. **`process.argv` 前两项不是业务参数**：`argv[0]` 是 node 可执行文件路径，`argv[1]` 是脚本路径；业务参数从 `slice(2)` 开始。
> 2. **`process.env` 值全是字符串**：数字要转换，布尔要看字面量，别用真值判断。
> 3. **核心模块名带 `node:` 前缀更稳**：`import 'node:fs'` 不会被 `node_modules` 里同名的包劫持。
> 4. **`server.close()` / 未关闭的 watcher 会保活进程**：见 [[书籍阅读/NodeJs Design Patterns/第1章 Node.js平台/04-Reactor模式|04 Reactor 模式]] 的退出条件。
> 5. **不要在内网服务里执行用户可控的 shell 命令**：优先 `execFile` / `spawn`，并校验参数。

> [!info]- 🔍 书 × 官网核对（Node.js v26.15.1 LTS）
> | 核对点 | 书中说法 | 官网当前口径 | 结论 |
> | :--- | :--- | :--- | :--- |
> | `fs` 访问文件 | 受操作系统权限约束 | 官网 `fs` 文档：注意异步/同步 API 的选择，同步 API 会阻塞事件循环；权限受进程运行身份约束 | 一致 |
> | `net` / `dgram` / `http` / `https` | 提供 TCP / UDP / HTTP(S) 能力 | 官网均有独立模块文档 | 一致 |
> | `crypto` 使用 OpenSSL | 用标准加密与哈希算法 | 官网 `crypto` 文档：基于 OpenSSL，提供哈希、HMAC、加密、签名等 | 一致 |
> | `process.env` / `process.argv` | 通过 `process` 读取环境变量与命令行参数 | 官网 `process` 文档：`process.env`、`process.argv` 均为标准属性 | 一致 |
> | `v8` / `vm` / `child_process` | 可访问 V8 内部、另起上下文、运行其他进程 | 官网均有对应文档 | 一致 |
> | 权限模型 | 未提 | 官网 `permissions` 文档提供 `--permission` 与 `--allow-fs-read` 等开关，默认关闭 | 官网新增（书未覆盖） |
>
> 官方出处：[process](https://nodejs.org/api/process.html) ｜ [fs](https://nodejs.org/api/fs.html) ｜ [net](https://nodejs.org/api/net.html) ｜ [http](https://nodejs.org/api/http.html) ｜ [crypto](https://nodejs.org/api/crypto.html) ｜ [child_process](https://nodejs.org/api/child_process.html) ｜ [Permissions](https://nodejs.org/api/permissions.html)

> [!quote]- 🧠 自测 3 题（点击展开答案）
> **Q1：** 为什么建议在 `import` 核心模块时加 `node:` 前缀？
> **A1：** 明确指向内置模块，防止 `node_modules` 里同名的第三方包被意外加载；同时也让读代码的人一眼看出这是核心能力。
>
> **Q2：** `process.env.PORT` 拿到 `3000`，可以直接和数字比较吗？
> **A2：** 不能直接依赖宽松相等；环境变量值永远是字符串（这里是 `'3000'`）。应显式 `Number(process.env.PORT)` 并校验 `Number.isInteger`。
>
> **Q3：** `exec('ls ' + dir)` 有什么风险？替代方案是什么？
> **A3：** 用户可控的 `dir` 会被 shell 解释，可能造成命令注入；应使用 `execFile('ls', [dir])` 或 `spawn` 以参数数组传参，不经过 shell 解析。

🔗 **前置**：[[书籍阅读/NodeJs Design Patterns/第1章 Node.js平台/07-Node.js与现代JavaScript|07 现代 JavaScript]] ｜ **相关**：[[书籍阅读/NodeJs Design Patterns/第1章 Node.js平台/02-阻塞IO与非阻塞IO|02 阻塞 I/O 与非阻塞 I/O]]、[[书籍阅读/NodeJs Design Patterns/第1章 Node.js平台/09-原生代码与Node-API|09 原生代码与 Node-API]]、[[书籍阅读/NodeJs Design Patterns/第1章 Node.js平台/10-Node.js与TypeScript|10 TypeScript]]

⬅️ [[书籍阅读/NodeJs Design Patterns/第1章 Node.js平台/07-Node.js与现代JavaScript|07 现代 JavaScript]] ｜ 🏠 [[书籍阅读/NodeJs Design Patterns/第1章 Node.js平台/00-第1章导读|本章导读]] ｜ 下一篇 [[书籍阅读/NodeJs Design Patterns/第1章 Node.js平台/09-原生代码与Node-API|09 原生代码与 Node-API]] ➡️

