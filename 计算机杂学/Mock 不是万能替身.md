---
title: 常青翻新｜Mock 不是万能替身：Dummy/Stub/Spy/Mock/Fake 五种 Test Double 的边界与踩坑
tags: [测试, TestDouble, Mock, pytest, AI测试, Agent, 转载, 深度解析]
source: https://developer.aliyun.com/article/1764540
author: 阿里云开发者社区
published: 2026-09-18
handwriting-page-id: dd68f034-e830-456d-978d-21a56ccdbaf4
---

# 常青翻新｜Mock 不是万能替身：Dummy/Stub/Spy/Mock/Fake 五种 Test Double 的边界与踩坑

> [!quote] 一句话核心
> 选哪种测试替身，不取决于「被替换的是什么」，而取决于「这条测试到底断言什么」：断言数据用 Stub，断言交互用 Mock/Spy，断言真实行为用 Fake，凑数用 Dummy。

> [!info] 原文出处与解析说明
> - **原文**：[常青翻新｜Mock 不是万能替身：Dummy/Stub/Spy/Mock/Fake 五种 Test Double 的边界与踩坑](https://developer.aliyun.com/article/1764540)，阿里云开发者社区，发布于 2026-09-18。
> - **原文简介**：本文厘清测试替身的五大分类（Dummy/Stub/Spy/Mock/Fake），指出滥用「万能 Mock」导致测试脆弱或假绿的根源：混淆「提供数据」与「验证交互」。强调选型核心原则——**先明确断言对象（数据？交互？真实行为？），再决定替身类型**，并结合 AI 场景（如 Agent 轨迹验证、假模型替代）赋予经典模式新生命力。
> - **搬运方式**：原文全部段落、4 段 Python 代码与五分法对照表逐字保留；仅剔除站点广告、「AI 代码解读」按钮等页面 UI 噪声，并修复代码块中被 HTML 高亮拆行的花括号。
> - **解析方式**：每节附 `🔍 深度分析` 分层点评，文末 `## 七、AI 深度解析` 做体系化展开（决策树、术语订正、库实现映射、脆弱测试机制、Agent 测试策略、Review 清单与自测）。

## 🧠 知识树

```mermaid
mindmap
  root((Test Double 五分法))
    Dummy 哑对象
      只为填满参数
      断言对象: 无
    Stub 桩
      提供预设返回值
      断言对象: 被测对象输出
      禁顺手断言调用次数
    Spy 间谍
      记录调用与顺序
      断言对象: 交互是否发生
      AI: Trajectory 断言
    Mock 模拟
      预设期望交互并验证
      断言对象: 交互本身
      仅当交互即契约
    Fake 伪实现
      真实但轻量的实现
      断言对象: 端到端状态
      AI: 假模型 / 内存向量库
    选型主线
      先问断言什么
      再倒推替身类型
```

## 📊 五分法总览速查

| 替身 | 一句话职责 | 断言打在谁身上 | 主风险 |
| :--- | :--- | :--- | :--- |
| **Dummy** | 凑满参数，测试里不用 | 无 | 给 Dummy 加断言 |
| **Stub** | 喂固定数据 | 被测对象的返回值 / 状态 | 顺手断言调用次数 → 假红 |
| **Spy** | 记录调用序列 | 交互是否发生、顺序如何 | 用 Spy 顶替存取验证 → 假绿 |
| **Mock** | 预设并验证期望交互 | 交互本身（参数、次数） | 每个依赖都 Mock → 脆弱测试 |
| **Fake** | 真能跑的轻量实现 | 端到端真实状态 | 用 Stub 塞死返回值代替真跑 |

> [!tip] 一句话判据
> 看**断言写在谁身上**：写在被测对象产出上 → 健康（Stub / Fake）；写在一堆 `assert_called_with` 上而产出没验 → 高危（Mock 滥用）。

## 📑 文章结构

1. [[#一、先把五个名字分清：断言对象决定用哪种替身]]
2. [[#二、Stub：只提供数据，别顺手断言交互]]
3. [[#三、Spy：记录调用序列，AI 场景里它对应 Trajectory]]
4. [[#四、Mock：断言交互，且只在交互本身是契约时才用]]
5. [[#五、Fake：真能跑的轻量实现，AI 场景里替掉不确定的模型]]
6. [[#五点五、一个 code review 就能用的识别口诀]]
7. [[#六、五种替身一张表：用途、断言对象、典型误用、AI 场景]]
8. [[#写在最后]]
9. [[#七、AI 深度解析]]

---

## 一、先把五个名字分清：断言对象决定用哪种替身

### 📖 原文

一段很常见的 pytest 代码：测试一个下单服务，作者写下 `mock_db = MagicMock()`，然后既让它 `return_value` 返回一条订单，又在结尾 `mock_db.save.assert_called_once()` 断言它被调了一次。测试过了。可过两周，有人给下单流程加了一步「保存前先校验库存」，多调了一次 db，这条 `assert_called_once` 就莫名其妙红了——而红的原因和「下单对不对」毫无关系。

同一份代码里，还藏着另一个更隐蔽的问题：那个 `MagicMock` 到底是在**提供数据**，还是在**验证交互**？作者自己大概也说不清，反正「Mock 嘛，万能」。

这就是把所有测试替身都笼统叫「Mock」的代价：测试要么脆得一碰就红，要么假绿——看着断言了一堆，其实什么都没真正验证到。Gerard Meszaros 在《xUnit Test Patterns》里早就把测试替身分成了五种：Dummy、Stub、Spy、Mock、Fake。它们各有明确的用途和断言对象，混用就是 bug 的温床。今天这篇常青翻新，把这五分法按 AI 时代的语境重讲一遍。

先给结论：选哪种替身，不取决于「被替换的东西是什么」，而取决于「你这条测试到底要断言什么」。

| 替身             | 作用                                                                 | 断言对象                     |
| :------------- | :----------------------------------------------------------------- | :----------------------- |
| **Dummy**（哑对象） | 只是为了填满参数列表，测试里根本不用它                                                | 无                        |
| **Stub**（桩）    | <mark style="background:#fff88f">提供预设的返回值</mark>，把「被测对象依赖的数据」喂成固定的 | 被测对象拿到这些数据后的**状态 / 返回值** |
| **Spy**（间谍）    | 记录自己被怎么调用了（调了几次、什么参数），但不改变行为                                       | **调用发生过没有**              |
| **Mock**（模拟）   | 预设「期望的交互」，测试结束时验证这些交互是否如约发生                                        | **交互本身**                 |
| **Fake**（伪实现）  | 一个真的能跑、但轻量的实现，比如内存数据库                                              | 被测对象在**真实行为**下的状态        |

一句话记法：**Stub 管「输入数据」，Mock/Spy 管「交互行为」，Fake 管「真实但轻量的实现」，Dummy 管「凑数」。** 开头那段代码的病根，就是把「提供订单数据」（该用 Stub）和「验证 save 被调一次」（Mock 交互断言）揉进了同一个 MagicMock，结果一条本该只验数据的测试，被交互断言拖累得极脆。

### 🔍 深度分析

> [!note] 开篇案例的精确诊断
> 原文把病灶归为「一个 MagicMock 身兼两职」，这个判断准确，但还可以再拆细一层：`MagicMock` 在 `unittest.mock` 中天然是 **Stub + Spy + Mock 三合一**——只要你访问它的任何属性，它就会自动生成一个子 Mock 并记录调用，无需你「主动开启」记录能力。因此真正的病根不是「用错了类」，而是**没有为这条测试限定单一断言对象**，导致一个替身同时承载了「数据供给」与「交互契约」两种语义，测试由此耦合了实现细节。
>
> 补充一个常被忽略的判据：开头的 `assert_called_once` 究竟是不是错，**取决于「保存一次」是不是业务契约**。若业务要求「下单必须且只能持久化一次」（幂等性 / 防重复扣款），这条交互断言反而是必要的；错的不是交互断言本身，而是**在未声明契约的前提下把它塞进了一条以数据为目标的测试里**。原文在第四节明确了「交互本身是契约才用 Mock」，就是这个前提，但开头没有显式交代，阅读时容易误读成「所有 `assert_called_once` 都有害」。

| 维度 | Dummy | Stub | Spy | Mock | Fake |
| :---: | :---: | :---: | :---: | :---: | :---: |
| 含真实逻辑 | 否 | 否 | 转发真实逻辑 | 否 | **是** |
| 预设返回值 | 否 | **是** | 否（透传） | 可（可选） | 否（自行计算） |
| 记录调用 | 否 | 否 | **是** | **是** | 通常否 |
| 自动验期望 | 否 | 否 | 否 | **是** | 否 |
| 断言对象 | 无 | 输出数据 | 调用事实 | 交互契约 | 状态正确性 |

> [!warning] 一个术语边界
> 原文「Spy……但不改变行为」与「把行为留给真实实现或默认值」是两句不同的话：在 Meszaros 原始定义中，Spy 是**包装并转发给真实依赖、同时记录调用**；若替身自带 `return_value`，它同时还是 Stub（即 Stub-Spy 混合体）。第三节的示例 `tools = MagicMock()` 并设了 `return_value`，严格说属于「Stub + Spy」，只是**断言打在调用序列上**，按原文的功能分类归为 Spy 是合理的教学简化。详见 [[#7.2 原文术语与实现级订正]]。

---

## 二、Stub：只提供数据，别顺手断言交互

### 📖 原文

Stub 的职责单一——被测对象问它要什么，它就返回预设的什么，测试只断言被测对象自己的输出。

```python
from unittest.mock import MagicMock

def test_order_total_uses_discount():
    # Stub：只负责返回固定的折扣率，不关心它被调了几次
    pricing = MagicMock()
    pricing.get_discount.return_value = 0.1     # 提供数据

    from service import calc_total
    total = calc_total(pricing, base=100)        # 100 * (1 - 0.1)

    assert total == 90                           # 断言被测对象的返回值，不断言 pricing 的调用
```

**为什么这么写、踩过什么坑。** 这里刻意**没有**写 `pricing.get_discount.assert_called_once()`。Stub 的价值就在于稳定：只要它返回 0.1，`calc_total` 该算出 90 就算出 90，至于内部调了一次还是两次折扣查询，那是实现细节，不该被这条测试锁死。最常见的坑就是给 Stub 顺手加交互断言——一旦实现重构（比如加了缓存、少调一次），测试就假红。记住：**你断言的是返回值，就别再断言调用次数。**

### 🔍 深度分析

> [!tip] Stub 的稳定性来自「把实现细节留在测试之外」
> 这条测试把 `calc_total` 当作纯函数验证：给它一个 0.1 的折扣率，输出必须是 90。至于折扣率来自缓存、远程配置还是一次查询，属于 `calc_total` 的内部实现，与「折扣计算是否正确」无关。一旦加上 `assert_called_once`，测试就从「规格测试」退化为「实现镜像测试」——代码没错、测试却红了，这正是**脆弱测试（Brittle Test）**的典型症状。
>
> 更稳妥的写法是用 `SimpleNamespace` 或 `create_autospec` 建立最小契约，避免 `MagicMock` 自动放行不存在的属性：

```python
from types import SimpleNamespace
from unittest.mock import create_autospec
from service import calc_total, Pricing

# 方案 A：最小数据对象，无调用记录、无自动派生 Mock
pricing = SimpleNamespace(get_discount=lambda: 0.1)
assert calc_total(pricing, base=100) == 90

# 方案 B：带签名的 Stub，拼错方法名会立即抛 AttributeError
pricing = create_autospec(Pricing, instance=True)
pricing.get_discount.return_value = 0.1
assert calc_total(pricing, base=100) == 90
```

> [!warning] 反例边界：什么时候 Stub 会「假绿」
> Stub 只喂固定数据，因此它**无法发现依赖方协议变更**。若 `pricing.get_discount` 改为返回「百分比整数 10」而非「小数 0.1」，Stub 仍返回 0.1，测试依旧全绿，线上却算错。这类「替身与真实依赖行为漂移」的问题，需要靠**契约测试 / 集成测试 / Fake 实现**去补，而不是给 Stub 加交互断言。

---

## 三、Spy：记录调用序列，AI 场景里它对应 Trajectory

### 📖 原文

Spy 记录「被怎么调用了」，但把行为留给真实实现或默认值。它在 AI 测试里格外重要——当被测对象是 Agent，你想验证它「按什么顺序调了哪些工具」，用的就是 Spy 的思路。

```python
from unittest.mock import MagicMock

def test_agent_calls_tools_in_order():
    tools = MagicMock()
    tools.query_order.return_value = {"status": "paid"}
    tools.do_refund.return_value = {"ok": True}

    from agent import run_refund_agent
    run_refund_agent(tools, order_id="A1001")

    # Spy 式断言：记录并校验调用序列（呼应 Trajectory 断言）
    called = [c[0] for c in tools.method_calls]
    assert called == ["query_order", "do_refund"], f"工具调用顺序不对：{called}"
```

**为什么这么写、踩过什么坑。** Spy 断言的是「调用发生过、且顺序对」，这正是本日旗舰那篇讲的 Trajectory 断言的最小雏形——把 Agent 的工具调用序列记录下来做校验。坑在于用 Spy 去顶替本该用 Fake 的场景：比如你想测「订单存进库再查出来对不对」，用 Spy 记录 `save` 被调了没有任何意义，因为你根本没验证数据真的存进去了——这时候要的是 Fake。Spy 只回答「调没调、怎么调」，不回答「结果对不对」。

### 🔍 深度分析

> [!note] 精确理解 `method_calls`
> `tools.method_calls` 是 `MagicMock` 自动维护的调用记录列表，元素形如 `call.query_order(order_id='A1001')`，`c[0]` 取到方法名。它不是「Spy 专属 API」，而是所有 `Mock` 共有的内建能力——这再次印证：Python 生态里 Stub / Spy / Mock 的界限不在类型，而在**你选择读哪一类断言**。
>
> 但要注意两个实现级陷阱：① 没有 `spec` 时，访问任意属性都会生成子 Mock，因此 `tools.query_orderr()`（拼写错误）不会报 `AttributeError`，只会在 `called` 里多出一个错名，测试仍可能给出误导性结果；② 嵌套调用如 `tools.db.save()` 会产生 `call.db.save()`，`c[0]` 是 `'db'`，简单列表比对会失真。生产级 Agent 测试建议使用 `create_autospec` 或直接封装真实的工具注册表做记录。

```python
# 更健壮的 Spy：包装真实工具对象，只记录转发，不改行为
from functools import wraps

def spy_on(obj, names):
    calls = []
    for name in names:
        fn = getattr(obj, name)
        @wraps(fn)
        def wrapped(*args, _name=name, **kwargs):
            calls.append((_name, args, kwargs))
            return fn(*args, **kwargs)   # 真实逻辑照跑
        setattr(obj, name, wrapped)
    return calls
```

> [!warning] Trajectory 断言的脆弱性比普通 Spy 更高
> 原文把「严格顺序相等」当作 Trajectory 断言的雏形，这在教学上直观，但在 Agent 场景里风险更大：LLM 的规划路径本就不确定，只要提示词微调、模型版本升级或工具延迟波动，`["query_order", "do_refund"]` 就可能变成先查日志再退款，业务逻辑其实完全正确。工程上更推荐分级断言（详见 [[#7.6 AI 时代：Agent 测试的确定性谱系]]）：**关键前置约束（先查单后退款）用偏序，其余用集合包含，仅对安全关键动作做严格次数限制**。

---

## 四、Mock：断言交互，且只在交互本身是契约时才用

### 📖 原文

Mock 预设期望的交互并在结尾验证。它适合的场景很窄：当「有没有发出这个交互」本身就是被测契约时——比如「必须发一条审计日志」「必须调用一次风控」。

```python
from unittest.mock import MagicMock

def test_payment_triggers_audit_log():
    auditor = MagicMock()               # Mock：交互本身就是契约
    from service import process_payment
    process_payment(auditor, amount=100)

    # 断言「审计日志被以正确参数记了一次」——这就是本测试要验的契约
    auditor.log.assert_called_once_with(event="payment", amount=100)
```

**为什么这么写、踩过什么坑。** 这里用 Mock 是对的，因为「支付必须留审计痕迹」是一条真实契约，交互本身就是被测目标。但 Mock 是最容易被滥用的替身：很多人把每个依赖都换成 Mock、给每条测试堆一摞 `assert_called_with`，结果测试全在验证「内部怎么调的」，没有一条验证「对外产出对不对」。这种测试改一次实现就红一片，是脆弱测试的头号来源。**判断标准很简单：如果这个交互不是对外契约、只是实现细节，就别用 Mock 断言它。**

### 🔍 深度分析

> [!note] 「交互即契约」的判定方法
> 一条交互是不是契约，有一个可操作的检验：**如果去掉这次调用，系统的外部可观测结果或合规义务会不会被破坏？** 审计日志（合规要求）、风控调用（资金安全）、发送确认邮件（用户承诺）——去掉就出事，是契约；内部先查缓存再查库、多调一次库存校验——去掉只是性能或实现路径变化，不是契约。
>
> Meszaros 对 Mock 的原始定义还强调「**期望前置设定 + 自动验证**」：测试开始前就声明「应该收到什么」，测试结束时由 Mock 自行核对，未满足即失败。而 `unittest.mock` 的常规用法是「事后 `assert_called_*`」，更接近 Spy 断言；真正的 Mock 风格在 Python 里对应 `unittest.mock.Mock` 的 `assert_*` 系列或第三方 `responses` / `requests-mock` 的预期注册机制。原文采用社区通称，不影响选型结论。

| 断言形态 | 语义强度 | 适用场景 | 脆弱度 |
| :--- | :--- | :--- | :--- |
| `assert_called()` | 至少一次 | 只关心副作用发生 | 低 |
| `assert_called_once()` | 恰好一次 | 幂等 / 单次触发契约 | 中 |
| `assert_called_once_with(...)` | 恰好一次且参数精确 | 审计日志、风控参数 | 高 |
| `assert_has_calls([...], any_order=False)` | 调用序列 | 有严格先后依赖的协议 | 很高 |
| `assert_not_called()` | 禁止发生 | 安全边界（如禁退款未授权） | 低 |

> [!tip] 降脆技巧
> 对参数做**语义匹配**而非全等匹配：用 `unittest.mock.ANY` 忽略时间戳 / trace_id，或用 `assert_called_once()` + 手动解包 `call_args.kwargs` 逐字段校验关键字段，避免无关字段变更引发假红。

---

## 五、Fake：真能跑的轻量实现，AI 场景里替掉不确定的模型

### 📖 原文

Fake 是一个真实但轻量的实现，最经典的就是内存数据库。它不记录交互、不预设返回，而是真跑一遍逻辑，让被测对象在接近真实的行为下被验证。

```python
class InMemoryOrderRepo:
    """Fake：内存版订单仓储，真存真取，替代真实数据库"""
    def __init__(self):
        self._data = {}
    def save(self, order):
        self._data[order["id"]] = order
    def get(self, order_id):
        return self._data.get(order_id)

def test_order_roundtrip():
    repo = InMemoryOrderRepo()          # Fake
    from service import place_order
    place_order(repo, {"id": "A1", "sku": "X"})
    assert repo.get("A1")["sku"] == "X"  # 断言真实存取后的状态
```

**为什么这么写、踩过什么坑。** Fake 的价值在于「真的存进去、真的查出来」，验证的是端到端的状态正确，而不是某个方法被调了。在 AI 场景里，Fake 有一个特别贴切的用法：**把不确定的大模型调用替成一个行为确定的假模型。** 真实模型每次输出都可能不同，测试没法稳定断言；写一个 Fake LLM——按输入规则返回固定响应——就能让 Agent 测试变得可复现。这比用 Stub 硬塞一个 `return_value` 更强，因为 Fake 能模拟「不同输入给不同输出」的真实决策逻辑，让被测 Agent 的多步流程真正跑起来。

### 🔍 深度分析

> [!note] Fake 是唯一「替身自己也有业务逻辑」的一类
> Stub / Spy / Mock 都不实现被测依赖的真实行为，只有 Fake 实现了——内存仓储真的做 `dict` 读写、内存向量库真的算余弦相似度、Fake LLM 真的按规则路由提示词。这带来两个直接收益：① 断言可以打在**端到端状态**上，不绑定调用次数；② 能跑通多步交互与错误分支（例如「查无此单」让 Fake 返回 `None`，触发 Agent 的兜底逻辑），而单一 `return_value` 的 Stub 只能覆盖一条路径。
>
> 代价是**维护成本与行为漂移**：手写的 Fake 必须跟真实依赖保持语义一致。真实数据库有事务、唯一约束、级联删除、事务隔离级别，而 `InMemoryOrderRepo` 全没有——若被测代码依赖「重复主键抛异常」，这个 Fake 会静默覆盖旧值，测试立刻假绿。因此 Fake 的适用边界是：**被替代依赖的语义足够简单，或 Fake 覆盖了被测路径所依赖的关键语义**。复杂依赖更宜用真实容器（Testcontainers / SQLite in-memory 模式）。

> [!warning] 对原文两处绝对化表述的订正
> 原文说 Fake「不记录交互、不预设返回」，这两句都偏绝对：Fake 内部完全可以记录调用（Spy-on-Fake / Partial Fake），也常需要预设初始状态（如预置两条订单再测查询）；区分 Fake 的关键不是「记不记录」，而是**它是否包含真实逻辑、断言是否打在真实状态上**。此外，原文「写一个 Fake LLM——按输入规则返回固定响应」与后半句「不同输入给不同输出」看似矛盾，准确说法应是：**按输入规则返回确定性响应**（规则可以是多分支的，而非单一固定值）。

---

## 五点五、一个 code review 就能用的识别口诀

### 📖 原文

五分法讲完，落到日常最实用的其实是一条 review heuristic：**看一条测试的断言写在谁身上。** 断言写在被测对象的返回值/状态上，那它用的多半是 Stub 或 Fake，健康；断言写在一堆替身的 `assert_called_with` 上、被测对象自己的产出反而没验，那这条测试大概率被 Mock 滥用了，是脆弱测试的高危信号。再补两条快速判据：其一，一条测试里最好只有一种「主替身」承担核心职责，如果你发现同一个 `MagicMock` 既在 `return_value` 提供数据、又在结尾被断言调用次数，基本就是开头那段代码的病——把它拆成一个 Stub 加一个 Spy，各自职责单一。其二，替身能不能被轻松替换，取决于被测代码有没有把依赖作为参数传进来（依赖注入）；如果依赖是在函数内部 `new` 出来或全局 import 死的，你连替身都塞不进去，只能靠 `patch` 打补丁，测试自然又脆又难读。所以「替身用不对」往往不只是测试的问题，它会在 review 里反向暴露出被测代码耦合过紧的设计问题——这也是把五分法讲清楚的另一层价值。

### 🔍 深度分析

> [!tip] 这条 heuristic 的真正价值：从测试反推设计
> 原文最后一句是全文最有工程分量的洞察：**测试替身塞不进去，是生产代码耦合过紧的早期信号**。依赖在构造时硬编码（`order_db = MySQLRepo()`）或全局单例导入，会让单元测试被迫依赖 `patch("service.order_db")` 这类字符串路径打补丁——一旦模块改名、类重命名或调用层级变化，测试成片失效，且补丁路径与实现强绑定。
>
> 改造方向是把依赖提到边界：构造函数注入 / 函数参数注入 / 依赖容器，生产代码只认协议（Protocol / ABC），测试和运行时各自提供实现。这样替身是「正常传进去的」，不需要 monkey-patch。

```python
# ✗ 难测：依赖在函数内部硬编码，只能靠 patch 打补丁
def place_order(order):
    db = MySQLOrderRepo()          # 硬编码
    db.save(order)

# ✓ 可测：依赖注入 + 协议约束，Stub / Spy / Fake 都能直接传入
from typing import Protocol

class OrderRepo(Protocol):
    def save(self, order: dict) -> None: ...

def place_order(order: dict, repo: OrderRepo) -> None:
    repo.save(order)
```

> [!note] 「拆成 Stub + Spy」的适用边界
> 原文建议把既供数据又验调用的 `MagicMock` 拆成一个 Stub 加一个 Spy。这个建议在**两者确实都是测试目标**时成立；但更常见的情况是：交互断言本身就是多余的，此时应直接**删掉交互断言、只留 Stub**，而不是再引入一个 Spy 让测试继续背负实现细节。Review 时应先问「这个调用次数值得被锁死吗」，再决定是否拆分。

---

## 六、五种替身一张表：用途、断言对象、典型误用、AI 场景

### 📖 原文

把五分法汇总成一张对照表，选型时对着查即可：

| 替身 | 用途 | 断言对象 | 典型误用 | AI 场景对应做法 |
| :--- | :--- | :--- | :--- | :--- |
| Dummy | 凑满参数，不使用 | 无 | 给 Dummy 加断言 | 占位传入不相关的上下文对象 |
| Stub | 提供固定返回值 | 被测对象的返回值/状态 | 顺手断言调用次数 | 把模型调用 Stub 成固定响应 |
| Spy | 记录调用序列 | 交互是否发生、顺序 | 用 Spy 顶替该用 Fake 的存取验证 | 记录 Agent 工具调用做 Trajectory 断言 |
| Mock | 验证期望交互 | 交互本身（参数、次数） | 把每个依赖都 Mock、堆一摞脆弱断言 | 断言「必须触发风控/审计」这类契约 |
| Fake | 真实但轻量的实现 | 端到端状态正确性 | 用 Stub 塞死返回值代替真跑逻辑 | 写一个按规则决策的假模型/内存向量库 |

这张表的核心不是背下五个名字，而是那条选型主线：**先问「我这条测试要断言什么」，再倒推该用哪种替身。** 断言数据用 Stub，断言交互用 Mock/Spy，断言真实行为用 Fake，凑数用 Dummy。把这条主线立起来，开头那种「一个 MagicMock 既提供数据又断言交互」的混用就不会再出现。

### 🔍 深度分析

> [!note] 这张表最容易被忽略的一列是「断言对象」
> 五列里，只有「断言对象」是**因变量**，其余四列（用途、误用、AI 做法）都是它的推论。选型时从这一列出发，其余自然确定；反过来先挑「我要用 Fake」再找断言，就容易把 Fake 用成带状态的 Stub。
>
> 表中 AI 场景一列还有一条隐含递进：**Dummy → Stub → Spy → Fake 对应 Agent 测试成熟度从单步到多步**。单步提示词测 Stub 即可；多步工具链需要 Spy 看轨迹；要验证 Agent 在真实状态迁移下能否达成目标，就必须上 Fake（假模型 + 内存库 + 模拟工具环境）。

---

## 写在最后

### 📖 原文

「Mock 万能」是个流传很广的误解，它让无数测试要么脆得一碰就红、要么假绿得什么都没验。五种 Test Double 的分界从来清晰：断言对象是数据、是交互、还是真实行为，决定了你该伸手拿哪一种。

到了 AI 时代，这套老分类不但没过时，反而更重要——被测对象从确定代码变成了不确定的模型和 Agent，你更需要用 Stub 把模型固定住、用 Spy 把工具调用序列记下来、用 Fake 造一个行为可复现的假模型。替身多替了一层，但选型的那条主线一点没变。

**别问「这个依赖该不该 Mock」，先问「我这条测试到底要断言什么」——答案会自己告诉你该用哪种替身。**

### 🔍 深度分析

> [!abstract] 全文论证链复盘
> **现象**（`assert_called_once` 因无关改动变红）→ **归因**（一个 MagicMock 混淆数据供给与交互验证）→ **框架**（Meszaros 五分法，以断言对象为轴）→ **逐类展开**（每类配一段 pytest 代码 + 一类典型踩坑）→ **Review 口诀**（断言写在谁身上）→ **时代延展**（AI Agent 的 Stub/Spy/Fake 映射）。结构完整，落点可操作，适合作为团队测试规范的入门锚文本。
>
> 需要补充的视角是：**Test Double 只是可测试性的一层，不能替代测试分层**。大量用 Stub 的单元测试即使全绿，也证明不了各依赖拼起来能工作；必须有少量带真实依赖的集成测试兜底契约漂移。五分法解决的是「单条测试该怎么写得既稳又真」，不是「整套测试策略该怎么配」。

---

## 七、AI 深度解析

> [!info] 本节为在原图文基础上的体系化增量分析
> 覆盖选型决策树、原文术语订正、Python 实现映射、脆弱测试成因机制、依赖注入改造、AI Agent 测试策略谱系与 Code Review 清单。

### 7.1 选型决策树

```mermaid
flowchart TD
    A[这条测试要断言什么？] --> B{断言被测对象的<br/>返回值 / 状态？}
    B -->|是| C{依赖需要真实逻辑<br/>才能驱动被测流程？}
    C -->|否，喂固定数据即可| D[Stub]
    C -->|是，需存取 / 决策 / 状态迁移| E[Fake]
    B -->|否| F{断言交互契约<br/>还是仅记录调用？}
    F -->|交互本身即契约<br/>如审计、风控| G[Mock]
    F -->|仅关心是否发生 / 顺序| H[Spy]
    A --> I[只是填参数，<br/>完全不使用？]
    I -->|是| J[Dummy]
```

| 快速自问 | 命中即选 |
| :--- | :--- |
| 这个参数我压根不用，只为过签名？ | **Dummy** |
| 我只要依赖返回某个固定值，然后验自己的输出？ | **Stub** |
| 我要确认「调了谁、按什么顺序、带了什么参」？ | **Spy** |
| 「必须发出这次调用」本身就是产品/合规契约？ | **Mock** |
| 我要让依赖真跑一遍轻量逻辑，验端到端状态？ | **Fake** |

### 7.2 原文术语与实现级订正

| # | 原文表述 | 精确化 / 订正 | 影响 |
| :-: | :--- | :--- | :--- |
| 1 | 「Spy……但不改变行为」 | Meszaros 定义中 Spy **转发真实实现**并记录；示例用 `MagicMock` + `return_value` 实际是 **Stub + Spy 混合体** | 理解 Spy 与 Stub 的组合关系 |
| 2 | 「Spy 把行为留给真实实现**或默认值**」 | 留默认值时已不是纯 Spy，而是 Spy-Stub 复合替身 | 消除原文两句间的张力 |
| 3 | 「开篇 `assert_called_once` 导致假红」 | 需补前提：**除非「只保存一次」是业务契约**；若是幂等契约，该断言反而必要 | 避免误认为一切交互断言都有害 |
| 4 | 「Fake 不记录交互、不预设返回」 | 过于绝对；Fake 可带记录（Spy-on-Fake）与初始状态，判据是**有无真实逻辑、断言打在哪** | 防止把 Fake 与 Stub 对立起来 |
| 5 | 「Fake LLM 返回固定响应……不同输入给不同输出」 | 应表述为**按输入规则返回确定性响应**（多分支确定性函数） | 澄清固定响应与规则决策的区别 |
| 6 | `tools.method_calls` 直接取 `c[0]` | 无 `spec` 时任意拼错的属性都会生成子 Mock 而不报错，存在**假绿风险**；嵌套调用 `c[0]` 失真 | 建议配合 `create_autospec` 或包装真实工具对象 |
| 7 | 测试内 `from service import calc_total` | 局部导入虽可运行，但隐藏了依赖来源；建议模块顶层导入并显式注入依赖 | 提升可读性与静态检查友好度 |
| 8 | 章节编号「五点五」 | 编号不规范，宜并入「Review 口诀」或独立为「工程落地」 | 结构整洁度 |

### 7.3 Python `unittest.mock` 能力映射

`MagicMock` 并非「Mock 这一种替身」，而是一个**可扮演四种角色的多面手**；理解各 API 对应的角色，才能避免无意识混用。

| API | 扮演的替身 | 说明 |
| :--- | :--- | :--- |
| `MagicMock()` 传入不用 | Dummy | 仅占位 |
| `.return_value = x` / `.side_effect = [a, b]` | Stub | 固定值或序列/异常/动态函数 |
| `.call_args` / `.call_count` / `.method_calls` | Spy | 事后读调用记录 |
| `.assert_called_once_with(...)` | Mock | 事后核期望；配合 `spec` 更接近真 Mock |
| `create_autospec(cls, instance=True)` | 带契约的 Stub / Spy | 强制签名与属性存在，防拼写假绿 |
| 自定义类实现真实简化逻辑 | **Fake** | `unittest.mock` 不提供，必须手写或用真实轻量组件（SQLite / Testcontainers） |

> [!warning] `side_effect` 的两种身份
> `side_effect = ValueError("not found")` 或 `side_effect = [res1, res2]` 仍是 **Stub**（预设输出/异常，含序列）；只有当 `side_effect` 是一个**依据输入计算输出的函数**时，它才开始具备 **Fake** 性质——但通常仍建议显式写类，可读性与可复用性更好。

### 7.4 脆弱测试与假绿的成因机制

```mermaid
flowchart LR
    subgraph 脆弱测试["脆弱测试（False Negative：代码对、测试红）"]
        A1[替身身兼多职] --> A2[断言锁死实现细节]
        A2 --> A3[重构调用路径/加缓存]
        A3 --> A4[无关测试变红]
    end
    subgraph 假绿["假绿（False Positive：测试绿、代码错）"]
        B1[替身与真实依赖行为漂移] --> B2[断言只打在替身上]
        B2 --> B3[真实协议变更未覆盖]
        B3 --> B4[线上故障]
    end
```

| 病灶 | 典型写法 | 后果 | 处置 |
| :--- | :--- | :--- | :--- |
| 过度指定交互 | 每个依赖都 `assert_called_with` | 实现一动就红一片 | 只断言对外契约 |
| 断言对象错位 | 验了 Mock 没验返回值 | 假绿，什么都没测到 | 断言必须落在被测产出 |
| 替身语义漂移 | Fake 少了唯一约束 / Stub 返回过时结构 | 单测全绿、集成炸 | 契约测试 + 少量真实依赖集成测试 |
| 无 `spec` 的 Mock | 拼错方法名静默生成子 Mock | 断言可能误判 | `create_autospec` / Protocol |
| 依赖硬编码 | 内部 `new` / 全局 import | 只能 `patch` 字符串路径 | 依赖注入 |

### 7.5 可测试性：依赖注入与 `patch` 的边界

> [!note] 什么时候不得不用 `patch`
> 现实中的遗留代码、第三方 SDK、框架全局对象（如 `datetime.now`、`os.environ`、模块级单例）无法注入，只能用 `unittest.mock.patch` / pytest `monkeypatch`。此时要控制**补丁半径**：用 `with patch(...) as m:` 限定作用域、优先补在**使用点**而非定义点、避免 `@patch` 装饰器堆叠造成参数错位，并配合 `autospec=True` 校验被替对象签名。

```python
from unittest.mock import patch
from datetime import datetime

# 补在使用点（service.now），带 autospec 校验签名
with patch("service.now", autospec=True, return_value=datetime(2026, 1, 1)):
    assert service.is_expired("2025-12-31") is True
```

### 7.6 AI 时代：Agent 测试的确定性谱系

原文把五分法映射到 AI 场景，方向准确，但工程落地还需要一条**确定性谱系**——按「要验什么」从轻到重选择替身与断言强度：

| 层次 | 替身组合 | 验什么 | 确定性 | 成本 |
| :--- | :--- | :--- | :---: | :---: |
| L1 单步输出 | Stub LLM | 提示词构造、输出解析 | 最高 | 最低 |
| L2 工具调用序列 | Stub + Spy | 是否调用了规定工具 | 高 | 低 |
| L3 多步决策 | **Fake LLM** + Fake 工具/内存库 | 不同状态下 Agent 决策与终止条件 | 高 | 中 |
| L4 轨迹约束 | Spy（偏序 / 关键边） | 安全关键先后关系（先鉴权后退款） | 中高 | 中 |
| L5 真实模型回归 | 真实模型 + `temperature=0` + 固定种子 + 评测集 | 端到端质量、语义正确性 | 低（需语义断言 / 多次采样统计） | 高 |

> [!tip] Fake LLM 的最小可用设计
> 一个真正有用的 Fake LLM 不是「永远返回同一句话」，而是**按输入特征路由 + 可编排多轮状态**的确定性函数：

```python
class FakeLLM:
    """Fake：按输入规则确定性决策，替掉不确定的真实模型"""
    def __init__(self, rules=None):
        self.rules = rules or []
        self.prompts = []

    def complete(self, prompt: str) -> str:
        self.prompts.append(prompt)              # 附带 Spy 能力
        for match, reply in self.rules:
            if match in prompt:
                return reply                     # 多分支确定性输出
        return '{"action": "ask_user", "reason": "no matching rule"}'

def test_refund_agent_happy_path():
    llm = FakeLLM(rules=[
        ("查询订单", '{"action": "query_order"}'),
        ("订单已支付", '{"action": "do_refund"}'),
        ("退款完成", '{"action": "finish"}'),
    ])
    result = run_agent(llm, goal="为 A1001 退款")
    assert result.status == "refunded"
    assert len(llm.prompts) == 3                  # 断言打在多步流程的真实终态
```

> [!warning] Trajectory 断言分级建议
> 不要把「工具调用列表完全相等」当成默认断言，否则模型升级即回归。更稳健的分级是：① **安全关键边**用偏序断言（鉴权必须先于退款、退款不得先于查单）；② **可选探索步骤**只断言「不出现禁调用工具」与「总步数上限」；③ **最终结果**用状态断言兜底。原文第三节的精确序列断言适合单步确定性 Agent，不适合开放规划型 Agent。

### 7.7 Code Review 检查清单

> [!question] 一条测试 PR 的快速审查项
> 1. 这条测试的**断言对象**是数据、交互还是真实行为？是否与替身类型一致？
> 2. 有没有在 Stub 上顺手加 `assert_called_*`？若有，这个调用次数是不是对外契约？
> 3. 同一个替身是否同时承担「供数据」与「验交互」两种职责？是否应拆分或删去多余断言？
> 4. `MagicMock` 是否配了 `spec` / `create_autospec`，防止拼错属性静默通过？
> 5. 被替代依赖的语义（异常、约束、边界）是否被替身忠实保留？是否需要补集成测试？
> 6. 依赖是注入进来的，还是靠 `patch` 字符串路径硬塞的？后者是否暴露了耦合设计？
> 7. 若被测对象是 Agent：轨迹断言是否只锁安全关键边，而终态断言是否打在真实状态上？

### 7.8 自测（4 题）

1. 为什么给 Stub 顺手加 `assert_called_once()` 会造成「代码重构、测试假红」？在什么情况下这条断言反而是合理的？
2. 原文第三节的 `tools = MagicMock()` 同时设置了 `return_value` 又读了 `method_calls`，按 Meszaros 五分法它实际扮演了哪几种角色？风险是什么？
3. 要测试「下单后订单确实能被查出来」与「下单必须写一条审计日志」，分别该选哪种替身？断言各打在哪？
4. 在 Agent 测试中，为什么「工具调用序列完全相等」通常比「安全关键偏序 + 终态断言」更脆弱？Fake LLM 与 Stub LLM 的本质差别是什么？

> [!quote]- 参考答案（点击展开）
> 1. Stub 的职责是提供固定输入，调用次数属于被测对象的实现细节；一旦内部加缓存或调整查询路径，次数变化但业务结果不变，断言即误报。若「只保存一次」本身是幂等性/防重复下单的对外契约，则交互断言合理，但应独立成一条契约测试，不要混在验数据的测试里。
> 2. `return_value` 是 Stub，`method_calls` 是 Spy，二者叠加为 Stub-Spy 混合体；没有 `spec` 时任意拼错的属性都会自动生成子 Mock 而不报错，可能让错误的调用序列被误判为通过，应使用 `create_autospec` 或包装真实工具对象。
> 3. 「存进去再查出来」选 Fake（如内存仓储），断言打在 `repo.get(...)` 返回的端到端状态上；「必须写审计日志」选 Mock，断言打在 `auditor.log.assert_called_once_with(...)` 这条契约交互上。
> 4. 开放规划型 Agent 的合法路径不唯一，模型版本、提示词微调或工具耗时都可能改变非关键步骤顺序，完全相等会造成大量假红；只锁安全关键先后关系（偏序）并用终态断言验收，既守住安全底线又保留规划自由度。Stub LLM 只按单一固定响应喂数据，Fake LLM 是能依据输入规则做多分支决策、驱动多步真实流程的轻量实现。

## 📌 延伸术语对照

| 英文 | 中文常用译法 | 关键辨析 |
| :--- | :--- | :--- |
| Test Double | 测试替身 | Meszaros 对一切「代替真实依赖的对象」的总称，Mock 只是其中一种 |
| Dummy | 哑对象 | 仅填参数，绝不产生行为 |
| Stub | 桩 | 只提供预设响应，不验证交互 |
| Spy | 间谍 | 记录调用，可包装真实实现 |
| Mock | 模拟对象 | 预设期望并验证交互契约 |
| Fake | 伪实现 | 真实但简化的实现，带业务逻辑 |
| Trajectory | 轨迹 | Agent 执行过程中工具调用与状态迁移的序列 |
| Brittle Test | 脆弱测试 | 代码正确却因实现细节变动而失败的测试 |
| False Green | 假绿 | 断言未覆盖真实风险却全部通过的测试 |

## 📄 附：原文《职场人们天天说的接口Mock测试，今天我终于搞懂了》

> 来源：CSDN [https://blog.csdn.net/AI_Green/article/details/121266869](https://blog.csdn.net/AI_Green/article/details/121266869)｜作者：软件测试君（AI_Green）｜原创 2021-11-11
> 以下为原文正文（已去除网页导航栏、专栏推广与文末引流广告，保留正文文字、代码与配图链接）。

### 01 关于Mock测试

#### 01 含义和目的

**1、什么是Mock测试？**

Mock 测试就是在测试过程中，对于某些不容易构造（如 HttpServletRequest 必须在Servlet 容器中才能构造出来）或者不容易获取的比较复杂的对象（如 JDBC 中的ResultSet 对象），用一个虚拟的对象（Mock 对象）来创建以便测试的测试方法。

**2、为什么要进行Mock测试？**

Mock是为了解决不同的单元之间由于耦合而难于开发、测试的问题。所以，Mock既能出现在单元测试中，也会出现在集成测试、系统测试过程中。Mock 最大的功能是帮你把单元测试的耦合分解开，如果你的代码对另一个类或者接口有依赖，它能够帮你模拟这些依赖，并帮你验证所调用的依赖的行为。

比如一段代码有这样的依赖：

![图片](https://i-blog.csdnimg.cn/blog_migrate/3b568e8c84a012b6f61af3d778683556.jpeg)

当我们需要测试A类的时候，如果没有 Mock，则我们需要把整个依赖树都构建出来，而使用 Mock 的话就可以将结构分解开，像下面这样：

![图片](https://i-blog.csdnimg.cn/blog_migrate/c1d385bde9eb8c4bd64c17d3ec17537f.jpeg)

#### 02 Mock对象适用场景

需要将当前被测单元和其依赖模块独立开来，构造一个独立的测试环境，不关注被测单元的依赖对象，只关注被测单元的功能逻辑。

比如被测代码中需要依赖第三方接口返回值进行逻辑处理，可能因为网络或者其他环境因素，调用第三方经常会中断或者失败，无法对被测单元进行测试，这个时候就可以使用mock技术来将被测单元和依赖模块独立开来，使得测试可以进行下去。

被测单元依赖的模块尚未开发完成，而被测单元需要依赖模块的返回值进行后续处理。

① 前后端项目中，后端接口开发完成之前，接口联调；

② 依赖的上游项目的接口尚未开发完成，需要接口联调测试；

比如service层的代码中，包含对Dao层的调用，但是，DAO层代码尚未实现

被测单元依赖的对象较难模拟或者构造比较复杂。

比如支付宝支付的异常条件有很多，但是模拟这种异常条件很复杂或者无法模拟，比如，查询聚划算的订单结果，无法在测试环境进行模拟。

#### 03 Mock测试的优势

**1、团队可以并行工作**

有了Mock，前后端人员只需要定义好接口文档就可以开始并行工作，互不影响，只在最后的联调阶段往来密切；后端与后端之间如果有接口耦合，也同样能被Mock解决；测试过程中如果遇到依赖接口没有准备好，同样可以借助Mock；不会出现一个团队等待另一个团队的情况。这样的话，开发自测阶段就可以及早开展，从而发现缺陷的时机也提前了，有利于整个产品质量以及进度的保证

**2、开启TDD模式，即测试驱动开发**

单元测试是TDD实现的基石，而TDD经常会碰到协同模块尚未开发完成的情况，但是有了mock，这些一切都不是问题。当接口定义好后，测试人员就可以创建一个Mock，把接口添加到自动化测试环境，提前创建测试。

![图片](https://i-blog.csdnimg.cn/blog_migrate/1223e9e530f4ec635ca4f7fcf2fc29b5.jpeg)

**3、可以模拟那些无法访问的资源**

比如说，你需要调用一个“墙”外的资源来方便自己调试，就可以自己Mock一个。

**4、隔离系统**

假如我们需要调用一个post请求，为了获得某个响应，来看当前系统是否能正确处理返回的“响应”，但是这个post请求会造成数据库中数据的污染，那么就可以充分利用Mock，构造一个虚拟的post请求，我们给他指定返回就好了。

**5、可以用来演示**

假如我们需要创建一个演示程序，并且做了简单的UI，那么在完全没有开发后端服务的情况下，也可以进行演示。说到演示了，假如你已经做好了一个系统，并且需要给客户进行演示，但是里面有些真实数据并不想让用户看到，那么同样，你可以用Mock接口把这些敏感信息接口全部替换。

**6、测试覆盖度**

假如有一个接口，有100个不同类型的返回，我们需要测试它在不同返回下，系统是否能够正常响应，但是有些返回在正常情况下基本不会发生，比如，我们需要测试在当接口发生500错误的时候，app是否崩溃，别告诉我你一定要给服务端代码做些手脚让他返回500 。而使用mock，这一切就都好办了，想要什么返回就模拟什么返回，不用再担心我的测试覆盖度了！

#### 04 Mock测试存在的问题

使用Mock测试有时可以提高团队的开发效率，但当B、C都开发完成代码后，这时应该把E2E测试代码从使用Mock测试改为调用真实的模块，以避免出现模块之间集成部分漏测的问题。这里说mock存在的问题，主要是让开发和测试不要过分的依赖/相信mock接口。

**使用mock时，切记的几点：**

- 测试人员不应该被覆盖率高的E2E自动化测试所迷惑，覆盖率高不代表没有问题。尤其在接手新项目中，需要查看E2E测试中有没有使用Mock测试，进一步去判断这些地方使用Mock测试是否合理，这些Mock测试是否应该换成真实模块间的调用和集成。
- 当把mock接口换成实际接口后，测试/开发也必须把之前的测试重新做一遍。

ps：当你使用mock接口来提高效率，请注意：

你的工作量其实是比 直接只用实际接口 多了 一倍的。如果测试时偷懒，替换成实际接口后，只是简单测试，那么 当实际接口和mock预期接口有差异时，故障便和你相遇了。

建议： mock接口只能主流程联调/ 异常返回测试，不要过分依赖mock接口进行测试。

- 测试完毕，上线前请一定确保 为了mock而做的相关代码/配置文件的修改，已经完全恢复了。

建议：上线checklist中条条列出，并上线前review

### 02 Mock测试方式

#### 01 Mock Server-Moco

这是一个jar包，只要执行该jar包，指定配置文件，就可开启一个http服务器提供服务，并且修改配置文件后也无需重启服务，支持动态加载。我使用的是moco-runner-0.10.2-standalone.jar，运行方式如下：

```text
java -jar moco-runner-0.10.2-standalone.jar start -p 8080 -c XXX.json
```

XXX.json就是我们的mock配置文件，比如：

```json
[    
   {       
      "description": "api 1",        
      "request" :
          {            
             "method" : "get",        
             "uri" : "/foo"        
           },        

      "response": 
{            
      "json": {"foo":"bar"}        
      }    
   }
]
```

以上就可以实现当我们访问127.0.0.0:8080/foo时，返回一个json为{“foo”:“bar”}。

#### 02 fiddler

fiddler大家都很熟了，在windows环境可以随便自定义返回内容，但一个很大的缺点是，它不跨平台，而我们平时的很多场景下是需要在Linux下进行mock的。

还有一些其他mock工具，大多都是通过编写js代码或者python、java等代码来达到mock目的，此处就不再介绍了。

**在选择mock工具时，可参考以下几个方面：**

- 一是数据要好管理，别让我管理一堆文件；
- 二是mock接口最好可以设置成和真实接口完全一致，这样就只需要切换hosts就可以切换mock接口和真实接口，不需要修改代码；
- 三是跨平台，mock接口在windows和Linux下都需要可用。至于跨域、动态加载什么的，这是必须条件。

### 03 Mock测试示例

使用Fiddler进行Mock测试，这种调试方式适用于rest接口调试，web界面调试等。

测试工程师在做测试时，也需要服务器返回一些特殊的数据来做测试，使用 Fiddler AutoResponder功能来伪造测试数据（创建虚拟对象），能大大减少测试工程师的工作量。

**1、Fiddler AutoResponder工作原理**

使用Fiddler可以替换自动返回的一个【伪造】的HTTP响应，这与使用断点修改HTTP响应类似，只不过AutoResponder是自动的，操作更加方便。即浏览器发出的HTTP请求并没有到达服务器，而是被Fiddler直接返回了一个【伪造】的HTTP响应。

**2、使用Fiddler进行Mock测试**

- 接口抓包-----找到要mock的接口

以掘金首页为例，找到下面的接口 https://gold-tag-ms.juejin.im/v1/categories

- 复制接口数据到本地

在接口上进行右键点击，选择save -> …and Open as Local File -> 默认会保存至桌面，示例中的数据，保存到了桌面的test.json

- 修改数据

修改保存到本地的json文件，示例中仅修改了页面的标签数据。

- 替换json文件

在web session 面板中找到对应的请求，然后将其拖到AutoResponder面板中，在RuleEditor中单击“Find a file…”，选择本地json文件的路径。

- 激活规则

选中“Enable rules”，激活规则。选中“Unmatched requests passthrough"，放行不匹配的HTTP请求。

- save，刷新页面

单击“Save”按钮。只需修改本地保存的json文件，然后刷新浏览器（或直接访问接口），就可以看到效果了。
