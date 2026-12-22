---
title: 09 原生代码与 Node-API
tags: [Node.js, 读书总结, 原生模块, Node-API]
book: Node.js Design Patterns 4e
chapter: 1
section: 09
doc_snapshot: Node.js v26.15.1 LTS (2026-12-22)
---

# 09 · 原生代码与 Node-API

> [!quote] 一句话核心
> Node 最强大的能力之一，是让 userland 模块**绑定到 C/C++/Rust 编译出的原生代码**：复用现成生态、碰硬件、榨性能；而 **Node-API** 用 ABI 稳定的 C 接口，让一次编译的扩展能跨 Node 版本复用。

⬅️ [[书籍阅读/NodeJs Design Patterns/第1章 Node.js平台/08-Node.js访问操作系统|08 访问操作系统服务]] ｜ 🏠 [[书籍阅读/NodeJs Design Patterns/第1章 Node.js平台/00-第1章导读|本章导读]] ｜ 下一篇 [[书籍阅读/NodeJs Design Patterns/第1章 Node.js平台/10-Node.js与TypeScript|10 Node.js 与 TypeScript]] ➡️

---

## 🎯 为什么还要写原生代码

原书给了四个理由：

| 理由 | 说明 | 例子 |
| :--- | :--- | :--- |
| **复用现成库** | 开源世界有海量 C/C++ 库，几行绑定就能用 | 图像处理、音视频编解码、SQLite |
| **复用遗留代码** | 公司原有 C/C++ 资产不必重写迁移 | 老业务引擎、行业算法库 |
| **访问底层硬件** | 驱动、USB、串口等 JS 根本碰不到的东西 | IoT、自制机器人 |
| **性能** | V8 很快，但 CPU 密集场景原生代码仍可能更快 | 科学计算、大量数据处理 |

> [!note] 先别急着上原生
> 大多数业务里 V8 的性能足够；上原生意味着构建工具链、跨平台编译、崩溃风险与调试成本。**先量测，再决定**；真要提速，worker threads、算法优化、WASM 往往先于手写 addon。

## 🧱 Node-API：一次编译，多版本可用

早期的 Node 原生扩展依赖 V8 内部 API 与 NAN，Node 一升级、V8 一改，扩展就得重编甚至改代码。**Node-API**（曾用名 N-API）解决了这个问题：

- 它是一层 **C 语言 API**，对 V8 / Node 内部实现做了抽象；
- 官方承诺 **ABI 稳定性**：在同一个 Node 大版本线内，按旧版 Node-API 编译的 addon 无需重新编译即可在新版 Node 上运行；
- 写 C 直接 `#include <node_api.h>`；写 C++ 可用官方维护的 **node-addon-api** 头文件封装，接口更接近 C++ 习惯。

```mermaid
flowchart TB
    A["JS: const addon = require('./build/Release/addon.node')"]
    B["Node 的 C++ 层<br/>加载 .node 动态库 · 调 Init 注册导出"]
    C["你的 addon（C/C++/Rust）<br/>NAPI_MODULE 入口 · napi_* 函数"]
    D["Node-API 运行时<br/>Node 内置 · ABI 稳定"]
    A --> B --> C --> D
```

## 💻 写一个最小的 C 扩展

目标：导出一个 `add(a, b)` 函数，把两个数字相加返回。

```c
// hello.c —— 最小 Node-API 原生模块（C 语言）
#include <node_api.h>

// 对应 JS 里的 add(a, b)
static napi_value Add(napi_env env, napi_callback_info info) {
    size_t argc = 2;
    napi_value args[2];
    napi_get_cb_info(env, info, &argc, args, NULL, NULL);   // 取参数

    double a, b;
    napi_get_value_double(env, args[0], &a);                // JS number → C double
    napi_get_value_double(env, args[1], &b);

    napi_value sum;
    napi_create_double(env, a + b, &sum);                   // C double → JS number
    return sum;
}

// 模块入口：Node 加载 .node 文件时调用
static napi_value Init(napi_env env, napi_value exports) {
    napi_value fn;
    napi_create_function(env, NULL, 0, Add, NULL, &fn);
    napi_set_named_property(env, exports, "add", fn);       // exports.add = Add
    return exports;
}

NAPI_MODULE(NODE_GYP_MODULE_NAME, Init)
```

还需要一个构建描述文件，告诉 `node-gyp` 编译哪个源文件、产物叫什么：

```python
# binding.gyp
{
  "targets": [
    {
      "target_name": "addon",
      "sources": ["hello.c"]
    }
  ]
}
```

```bash
# 安装构建工具并编译（需要本机 C 编译器：Windows 装 VS Build Tools，macOS 装 Xcode CLT）
$ npm install --save-dev node-gyp
$ npx node-gyp configure build

# 产物：build/Release/addon.node
```

```js
// index.mjs —— 像普通模块一样加载编译产物
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)

const addon = require('./build/Release/addon.node')
console.log(addon.add(1, 2))   // 3
console.log(addon.add(0.1, 0.2)) // 0.30000000000000004（就是 IEEE 754 浮点）
```

## 🧰 C++ 写法：node-addon-api

C 接口稳定但啰嗦；C++ 项目可用 **node-addon-api**（官方维护的 C++ 封装），同样的 `add` 会短很多：

```cpp
// addon.cc —— C++ 版（npm install node-addon-api）
#include <napi.h>

Napi::Value Add(const Napi::CallbackInfo& info) {
  Napi::Env env = info.Env();
  double a = info[0].As<Napi::Number>().DoubleValue();
  double b = info[1].As<Napi::Number>().DoubleValue();
  return Napi::Number::New(env, a + b);
}

Napi::Object Init(Napi::Env env, Napi::Object exports) {
  exports.Set("add", Napi::Function::New(env, Add));
  return exports;
}

NODE_API_MODULE(addon, Init)
```

```python
# binding.gyp 换成 C++ 源文件
{
  "targets": [
    {
      "target_name": "addon",
      "sources": ["addon.cc"],
      "cflags_cc": ["-std=c++17"]
    }
  ]
}
```

Rust 生态也有 **napi-rs**，同样是绑 Node-API，只是把入口包成了 Rust 宏。无论哪种语言，核心都是：**编译成 `.node` 动态库，实现 Node-API 的模块初始化入口**。

> [!tip] 生产上别让用户现场编译
> 发 npm 包时通常用 **prebuildify / prebuild-install** 之类方案预编译多平台二进制，安装时只下载对应平台的 `.node`，避免用户机器缺少编译工具链；同时保留源码回退编译（fallback build）。

## 🌐 另一条路：WebAssembly（Wasm）

现在大多数 JS 虚拟机（包括 Node）都支持 **WebAssembly**：一种低层指令格式，可以把 C++、Rust 等语言编译成 JS 引擎能执行的 `.wasm`。它带来"复用其他语言生态 / 接近原生性能"的好处，却**不用直接对接原生代码**，也不用为每个平台编 addon：

```bash
# 示意：Rust 编译出 wasm32 目标（需先 rustup target add wasm32-unknown-unknown）
$ rustc --target wasm32-unknown-unknown -O add.rs -o math.wasm
```

```js
// wasm.mjs —— 在 Node 里直接实例化并调用 .wasm 导出函数
import { readFile } from 'node:fs/promises'

const bytes = await readFile('./math.wasm')            // 示例中导出 add(a, b) -> i32
const { instance } = await WebAssembly.instantiate(bytes)
console.log(instance.exports.add(1, 2))                // 3
```

| 维度 | 原生 addon（Node-API） | WebAssembly |
| :--- | :--- | :--- |
| 可访问系统 / 硬件 | ✅ 完整系统调用能力 | ❌ 沙箱内，只能通过导入的宿主函数间接访问 |
| 跨平台分发 | 每个平台 / 架构各编一份 `.node` | 一份 `.wasm` 到处跑 |
| 启动开销 | 加载动态库，较小 | 需要编译 / 实例化，但可缓存 |
| 适用场景 | 驱动、USB、复用现有 C/C++ 库、系统级能力 | 算法密集、跨平台复用、浏览器 / 服务端共用 |

> [!warning] 边界、坑与反模式
> 1. **用 V8 内部 API 写 addon**：Node 升级即失效；新代码一律走 Node-API / node-addon-api。
> 2. **原生代码崩溃 ≠ JS 异常**：段错误 / 非法内存访问会直接干掉整个 Node 进程，没法 `try/catch`，调试要上 `gdb` / `lldb` 或 core dump。
> 3. **构建环境是隐形依赖**：CI、Docker、Windows 用户都可能卡在编译器 / Python / node-gyp 上，优先预编译产物。
> 4. **别随便安装带原生扩展的小众包**：它在你的机器上执行原生代码，安全风险高于纯 JS 包。
> 5. **以为 addon 一定快**：跨 JS ↔ C 边界的数据拷贝 / 类型转换也有成本；高频小调用可能还不如纯 JS。

> [!info]- 🔍 书 × 官网核对（Node.js v26.15.1 LTS）
> | 核对点 | 书中说法 | 官网当前口径 | 结论 |
> | :--- | :--- | :--- | :--- |
> | Node-API 提供原生模块支持 | 官方支持用 Node-API 实现原生模块 | 官网 Addons 文档：Node-API 提供跨 Node 版本 ABI 稳定的 C API，推荐新 addon 使用；`node-addon-api` 为 C++ 封装（独立 npm 包） | 一致 |
> | 适用理由 | 复用 C/C++ 库、遗留代码、硬件驱动、性能 | 官网 Addons 文档同样以"复用原生库、性能、系统能力"说明用途 | 一致 |
> | 构建工具 | 未给具体命令 | 官网 Addons 文档使用 `node-gyp` 构建，产物为 `.node` | 官网补充 |
> | WebAssembly | 提及 Node/V8 支持 Wasm | 官网 `globals` 文档列有 `WebAssembly` 全局对象；具体能力由 V8 提供 | 一致 |
>
> 官方出处：[Addons](https://nodejs.org/api/addons.html) ｜ [Node-API](https://nodejs.org/api/n-api.html) ｜ [node-addon-api](https://github.com/nodejs/node-addon-api) ｜ [WebAssembly 全局对象](https://nodejs.org/api/globals.html#webassembly)

> [!quote]- 🧠 自测 3 题（点击展开答案）
> **Q1：** Node-API 解决了早期原生模块的什么痛点？
> **A1：** 早期扩展依赖 V8 内部 API / NAN，Node 或 V8 升级后必须重编或改代码；Node-API 提供 ABI 稳定的 C 接口，一次编译的 addon 可跨 Node 版本复用。
>
> **Q2：** 什么时候该选 WebAssembly 而不是 Node-API addon？
> **A2：** 需要跨平台跑同一份二进制、做纯计算 / 算法加速、或希望浏览器与 Node 复用同一模块时选 Wasm；需要访问硬件、系统调用或复用现成 C/C++ 库时选 Node-API。
>
> **Q3：** 生产环境为什么通常要提供 prebuilds（预编译二进制）？
> **A3：** 用户机器和 CI 未必有 C/C++ 编译器和 Python；现场 `node-gyp rebuild` 容易失败且慢，预编译多平台 `.node` 可直接下载使用，源码编译只作为兜底。

🔗 **前置**：[[书籍阅读/NodeJs Design Patterns/第1章 Node.js平台/08-Node.js访问操作系统|08 访问操作系统服务]] ｜ **相关**：[[书籍阅读/NodeJs Design Patterns/第1章 Node.js平台/05-libuv引擎|05 libuv 引擎]]、[[书籍阅读/NodeJs Design Patterns/第1章 Node.js平台/10-Node.js与TypeScript|10 TypeScript]] ｜ **延伸**：第 11 章 worker threads

⬅️ [[书籍阅读/NodeJs Design Patterns/第1章 Node.js平台/08-Node.js访问操作系统|08 访问操作系统服务]] ｜ 🏠 [[书籍阅读/NodeJs Design Patterns/第1章 Node.js平台/00-第1章导读|本章导读]] ｜ 下一篇 [[书籍阅读/NodeJs Design Patterns/第1章 Node.js平台/10-Node.js与TypeScript|10 Node.js 与 TypeScript]] ➡️

