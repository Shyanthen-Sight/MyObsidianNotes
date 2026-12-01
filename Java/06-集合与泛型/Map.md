# Java Map

> 关联笔记：[[集合总览]]、[[Set]]、[[迭代器]]、[[泛型]]、[[接口]]

## 一句话解释

**==Map 是"键值对"（key → value）的集合==，像一本==字典==：通过 key 能 O(1) 找到对应的 value。最常用的 `HashMap` 底层是"数组 + 链表 + 红黑树"的组合结构。**

```java
Map<String, Integer> scores = new HashMap<>();
scores.put("张三", 95);            // 存
scores.get("张三");                // 取：95，无需遍历
```

---

## 一、键值对模型

Map 与 Collection 家族==平级==（不是 Collection 的子接口），因为它的组织方式完全不同：

| 维度 | Collection（如 List/Set） | Map |
| --- | --- | --- |
| 存储单元 | 一个元素 | 一对（key + value） |
| 取值方式 | 遍历或下标 | ==按 key 直接定位== |
| key 要求 | —— | ==不重复==（重复 put 是覆盖） |
| value 要求 | —— | 可以重复 |

```java
scores.put("张三", 95);
scores.put("张三", 98);         // key 相同 → 覆盖旧值，Map 里一个 key 只有一份
scores.put("李四", 95);         // value 可以重复
```

---

## 二、HashMap 原理：数组 + 链表 + 红黑树

### 1. 存储结构

HashMap 内部是一个==节点数组（桶数组）==：

```mermaid
graph TD
    A[put(&quot;张三&quot;, 95)] --> B["计算 hash('张三')"]
    B --> C["hash & (n-1) 定位桶下标"]
    C --> D{桶为空?}
    D -->|是| E[直接放入]
    D -->|否| F{key 已存在?}
    F -->|是| G[覆盖旧 value]
    F -->|否| H[挂到链表尾部<br>链表长 ≥8 且数组长度 ≥64<br>链表转红黑树]
```

- 同一个桶上冲突的元素==串成单向链表==。
- 链表太长（≥8）时查找退化成 O(n)，所以 JDK 8 引入==链表转红黑树==，把查询拉回 O(log n)。

### 2. put 完整流程

1. 计算 key 的 `hash`（对 `hashCode()` 做扰动混合）。
2. 用 `hash & (数组长度-1)` 定位到某个桶（这就是==数组长度总是 2 的幂==的原因：让取模变成位运算）。
3. 桶空 → 直接放；key 已存在 → 覆盖 value 并返回旧值；否则挂链表/红黑树。
4. 元素个数超过==阈值（容量 × 0.75）==触发扩容。

### 3. 扩容机制

```java
// 默认：初始容量 16，负载因子 0.75
Map<String, Integer> m = new HashMap<>();          // 数组 16
// 装到 16 * 0.75 = 12 个元素时扩容
// 新容量 = 旧容量 << 1（翻倍）
```

扩容代价高：==新数组 + 全部元素重新分配位置==。已知要存大量数据时，初始化指定容量可避免多次扩容：

```java
Map<String, Integer> m = new HashMap<>(1000);      // 预留容量
```

> [!tip] key 不可变性
> ==key 所在的类最好不可变（如 String、Integer）==。因为元素的位置由 key 的 hashCode 决定，==存进去之后再改 key 的字段，hashCode 变了，但元素还留在旧桶里==——它就"失踪"了：get 找不到、remove 也删不掉。

---

## 三、常用 API 与便捷方法

```java
Map<String, Integer> m = new HashMap<>();
m.put("a", 1);
m.get("a");                          // 取，key 不存在返回 null
m.getOrDefault("b", 0);              // key 不存在时给默认值，避免判空
m.putIfAbsent("c", 3);               // ==key 不存在才放==（存在则不动）
m.containsKey("a");                  // 是否含 key
m.containsValue(1);                  // 是否含 value
m.remove("a");                       // 删除
m.size(); m.isEmpty(); m.clear();
```

`merge` 是"计数/累加"神器：

```java
// 统计每个单词出现次数 —— 一行搞定
Map<String, Integer> count = new HashMap<>();
for (String word : words) {
    count.merge(word, 1, Integer::sum);   // 不存在放 1；存在则旧值+1
}
```

---

## 四、三种遍历方式

### 1. entrySet：最推荐

==entrySet 一次取到 key 和 value，只查一次表==，效率最高：

```java
for (Map.Entry<String, Integer> e : m.entrySet()) {
    System.out.println(e.getKey() + " = " + e.getValue());
}
```

### 2. keySet：只要 key 时用

```java
for (String key : m.keySet()) {
    System.out.println(key + " = " + m.get(key));   // 每次 get 又查一次表
}
```

### 3. forEach（Lambda）

```java
m.forEach((key, value) -> System.out.println(key + " = " + value));
```

> [!note] 为什么首选 entrySet
> keySet 遍历后再 `get(key)` 相当于==对每条数据查两次哈希表==。数据量大时 entrySet 明显更快，也更直观。

---

## 五、LinkedHashMap 与 TreeMap 选型

| 实现 | 底层 | 顺序 | 选型场景 |
| --- | --- | --- | --- |
| `HashMap` | 数组+链表+红黑树 | 无序 | ==默认选择==，只要快速存取 |
| `LinkedHashMap` | HashMap + 双向链表 | ==插入顺序== | 要求遍历顺序和 put 顺序一致（如配置项） |
| `TreeMap` | 红黑树 | ==按 key 排序== | 需要按 key 有序遍历（如按成绩排名） |

```java
Map<String, Integer> order = new LinkedHashMap<>();   // 保序
Map<Integer, String> sorted = new TreeMap<>();        // key 自动升序
```

TreeMap 排序依据同样来自 `Comparable` 或 `Comparator`，与 [[Set]] 中 TreeSet 的规则一致。

---

## 小结

> [!abstract] 本篇要点
> 1. Map 是==键值对==模型，key 不重复（重复 put 是覆盖）。
> 2. HashMap = ==数组 + 链表 + 红黑树==；put 时按 hash 定桶，链表 ≥8 转红黑树。
> 3. ==容量 × 0.75 为扩容阈值==，扩容翻倍并重排所有元素；大数据量应预估容量。
> 4. ==key 应不可变==，否则存入后改字段会导致元素"失踪"。
> 5. 遍历首选 ==entrySet==；累加计数用 `merge`；要顺序用 LinkedHashMap，要排序用 TreeMap。

---

## 关联笔记

- [[集合总览]] —— Map 与 Collection 两大体系的关系
- [[Set]] —— HashSet 底层就是 HashMap
- [[迭代器]] —— 遍历中安全删除 entry
- [[泛型]] —— `Map<K, V>` 双泛型参数
- [[接口]] —— Comparable / Comparator 决定 TreeMap 排序
