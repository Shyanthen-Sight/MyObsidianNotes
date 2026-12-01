# Java Stream

> 关联笔记：[[函数式接口]]、[[Lambda表达式]]、[[方法引用]]、[[集合总览]]

## 一句话解释

**==Stream 是对集合数据进行"流水线式"处理的工具==，==它像一条装配线：数据从一头进去，经过过滤、转换、排序等一道道工序，最后从另一头收集出结果==。**

打个比方：集合是一箱原料（静态数据），Stream 是加工流水线——==流水线本身不存原料，也不改变箱子里的原料==，它只是把数据处理一遍，产出新的结果。

---

## 一、Stream 是什么（不是集合）

先澄清最重要的认知：==Stream 不是集合，不存储数据==。

| 对比 | 集合（Collection） | Stream |
| --- | --- | --- |
| 存不存数据 | ==存数据== | ==不存，是对数据的运算视图== |
| 大小 | 有固定大小 | 可以是无限大 |
| 能否复用 | 可以反复遍历 | ==只能"消费"一次== |
| 是否改原数据 | 可以增删改 | ==不改源集合，返回新结果== |
| 遍历方式 | 外部迭代（自己写 for） | 内部迭代（Stream 帮你遍历） |

```java
List<Integer> nums = Arrays.asList(3, 1, 2);

// 传统写法：外部迭代，自己控制循环
for (int n : nums) {
    if (n > 1) System.out.println(n);
}

// Stream 写法：声明"做什么"，不写"怎么做"
nums.stream()
    .filter(n -> n > 1)
    .forEach(System.out::println);
```

> [!note] 一句话区别
> 集合告诉你"有什么数据"，Stream 告诉你"要对数据做什么"。==Stream 更像一个函数式的数据处理管道==。

---

## 二、中间操作与终结操作

Stream 的操作分两大类，这是理解 Stream 的关键：

- **中间操作（Intermediate）**：==对数据做加工，返回新的 Stream，可以链式串多个==。如 `filter`、`map`、`sorted`。
- **终结操作（Terminal）**：==触发实际计算，产生最终结果或副作用，一个 Stream 只能有一个终结操作==。如 `forEach`、`collect`、`count`。

```java
List<String> result = list.stream()          // 创建流
        .filter(s -> s.length() > 3)         // 中间操作：过滤
        .map(String::toUpperCase)            // 中间操作：转换
        .sorted()                            // 中间操作：排序
        .collect(Collectors.toList());       // 终结操作：收集成 List
```

### 1. 常用中间操作

```java
List<Integer> nums = Arrays.asList(5, 3, 1, 3, 2, 4);

nums.stream()
    .filter(n -> n % 2 == 0)   // 过滤：留下偶数 → 2, 4
    .map(n -> n * 10)          // 转换：每个数 ×10 → 20, 40
    .distinct()                 // 去重
    .sorted()                   // 排序（自然序）
    .limit(3)                   // 只取前 3 个
    .forEach(System.out::println);
```

| 操作 | 作用 |
| --- | --- |
| `filter(Predicate)` | 按条件过滤，留下满足的元素 |
| `map(Function)` | 把每个元素转换成另一种形式 |
| `distinct()` | 去重（靠 `equals`/`hashCode`） |
| `sorted()` / `sorted(Comparator)` | 排序 |
| `limit(n)` | 截取前 n 个元素 |
| `skip(n)` | 跳过前 n 个元素 |

### 2. 常用终结操作

```java
List<Integer> nums = Arrays.asList(1, 2, 3, 4, 5);

nums.stream().forEach(System.out::println);            // 遍历每个元素
long count = nums.stream().count();                     // 计数 → 5
int sum = nums.stream().reduce(0, Integer::sum);        // 归约求和 → 15
boolean hasThree = nums.stream().anyMatch(n -> n == 3); // 有一个匹配就 true
boolean allPositive = nums.stream().allMatch(n -> n > 0); // 全部匹配才 true
List<Integer> list = nums.stream().collect(Collectors.toList()); // 收集成 List
```

| 操作 | 作用 |
| --- | --- |
| `forEach(Consumer)` | 对每个元素执行操作 |
| `count()` | 返回元素个数 |
| `reduce(初值, 累加器)` | 把元素归约成单一结果（求和、求积等） |
| `anyMatch` / `allMatch` / `noneMatch` | 匹配判断 |
| `collect(Collector)` | 收集成集合或其他结构 |
| `findFirst()` / `findAny()` | 找一个元素 |

---

## 三、惰性求值：为什么要有终结操作

==中间操作是"lazy（惰性）"的——只声明，不执行==。只有遇到终结操作时，整条流水线才会真正从头到尾跑一遍。

```java
List<String> result = list.stream()
        .filter(s -> {
            System.out.println("过滤：" + s);   // 这行什么时候打印？
            return s.length() > 3;
        })
        .map(s -> {
            System.out.println("转换：" + s);
            return s.toUpperCase();
        })
        .collect(Collectors.toList());   // 只有到这里，上面才真正执行
```

> [!note] 惰性求值的好处
> 1. **效率**：可以"短路"，比如 `limit(3)` 找够 3 个就停，不用处理全部数据。
> 2. **可优化**：JVM 能把多个中间操作融合成一次遍历（融合 filter + map），减少遍历次数。
> ==所以只写中间操作、不写终结操作，等于什么都没干——编译通过但不会执行==。

---

## 四、collect 与 Collectors 工具类

`collect` 是最强大的终结操作，`Collectors` 提供了大量现成的收集器。

```java
import java.util.stream.Collectors;

List<String> names = Arrays.asList("Tom", "Jerry", "Alice", "Bob");

// 1. 收集成 List / Set
List<String> list = names.stream().collect(Collectors.toList());
Set<String> set = names.stream().collect(Collectors.toSet());

// 2. 收集成 Map（key=名字，value=长度）
Map<String, Integer> map = names.stream()
        .collect(Collectors.toMap(s -> s, String::length));

// 3. 分组：按长度分组
Map<Integer, List<String>> byLength = names.stream()
        .collect(Collectors.groupingBy(String::length));

// 4. 分区：按条件分成两组（true / false）
Map<Boolean, List<String>> partitioned = names.stream()
        .collect(Collectors.partitioningBy(s -> s.length() > 3));

// 5. 拼接字符串
String joined = names.stream().collect(Collectors.joining(", "));
// "Tom, Jerry, Alice, Bob"
```

> [!tip] Java 16+ 的简化
> Java 16 起可以直接用 `stream.toList()`、`stream.toMap()`，比 `collect(Collectors.toList())` 更简洁。老项目用 collect 即可。

---

## 五、并行流

把 `.stream()` 换成 `.parallelStream()`，Stream 会自动把数据分成多段、用多线程并行处理：

```java
long count = nums.parallelStream()
        .filter(n -> n % 2 == 0)
        .count();
```

> [!warning] 并行流不是万能加速
> 并行流底层用 [[线程池]]（ForkJoinPool），==有线程切换和合并数据的开销==。数据量小、操作很轻时，并行流可能比串行还慢。==只有数据量大、每个元素处理耗时时才考虑并行==。另外并行流要求操作无状态、无副作用，否则结果可能出错。

---

## 六、Stream 只能消费一次的坑

==一个 Stream 对象用过一次（执行过终结操作）后，就"关闭"了，不能再用==。

```java
Stream<String> stream = names.stream();

stream.count();                        // 第一次消费 → 4
// stream.count();                     // 第二次会抛 IllegalStateException：stream has already been operated upon or closed
```

想多次使用，就要每次重新创建流：

```java
// 错误：复用同一个流
Stream<String> s = list.stream();
s.forEach(System.out::println);
s.count();   // 报错！

// 正确：用的时候现建
list.stream().forEach(System.out::println);
long c = list.stream().count();
```

> [!warning] 为什么不能复用
> Stream 是"一次性"的管道，终结操作执行后，源数据已经被"流过"了，流内部状态被消耗掉。==把它理解成"流水线跑完就拆了"，想再跑得重新搭一条==。

---

## 小结

> [!abstract] 一句话回顾
> **Stream 是对集合数据进行流水线处理的工具，它本身不存数据、不改源集合；操作分中间操作（filter/map/sorted/distinct/limit，可链式、惰性）和终结操作（forEach/collect/reduce/count/anyMatch，触发实际计算）；中间操作惰性求值，只有遇到终结操作才真正执行；`collect` 配合 `Collectors` 能收集成 List/Map、分组、分区、拼接；并行流用多线程处理但要防开销和副作用；Stream 只能消费一次，用完要重新创建。**

Stream 里的 lambda 参数来自 [[函数式接口]]，写法见 [[Lambda表达式]]，`String::length` 这类简写见 [[方法引用]]，它处理的数据通常来自 [[集合总览]]。

---

## 关联笔记

- [[函数式接口]] —— Stream 操作接收的接口类型
- [[Lambda表达式]] —— Stream 中大量使用的写法
- [[方法引用]] —— `System.out::println` 这类简写
- [[集合总览]] —— Stream 的数据来源
