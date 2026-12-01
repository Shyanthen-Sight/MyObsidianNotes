# Java Set

> 关联笔记：[[集合总览]]、[[List]]、[[Map]]、[[继承]]、[[接口]]

## 一句话解释

**==Set 是"元素不可重复"的集合==，它像一个装了==自动查重器==的箱子——每个元素进来前都先问一句"里面已经有了吗"。它更接近数学上的"集合"概念：无序、不重复。**

---

## 一、Set 的核心契约：不重复

```java
Set<String> set = new HashSet<>();
set.add("Java");
set.add("Java");
System.out.println(set);        // [Java]，第二个 add 悄悄失败了

set.add("Python");
System.out.println(set.size()); // 2
```

`add()` 的返回值就是查重结果：==已存在返回 `false`（没加进去），不存在返回 `true`==：

```java
boolean ok = set.add("Java");   // 返回 false，这次没加成功
```

---

## 二、不重复的本质：hashCode + equals

HashSet 判断"两个元素是否相同"==不是用 `==`，也不是先 `equals`，而是两步流水线==：

1. 先用 ==`hashCode()`== 算出元素该放进哪个"格子"，快速缩小范围。
2. 同一个格子里再用 ==`equals()`== 逐个比对，确认是不是真的同一个元素。

所以==自定义对象想正确去重，必须同时重写 `equals` 和 `hashCode`==。

> [!warning] 为什么重写 equals 必须重写 hashCode
> 约定是：==equals 相等的两个对象，hashCode 必须相等==。只重写 `equals` 不重写 `hashCode`，就会出现"两个业务上相等的对象，hashCode 却不同"——它们会被哈希表扔进不同格子，`equals` 根本没机会被调用，==去重直接失效==：

```java
class Student {
    String name;
    Student(String name) { this.name = name; }

    @Override
    public boolean equals(Object o) {          // 只重写了 equals
        if (!(o instanceof Student)) return false;
        return this.name.equals(((Student) o).name);
    }
    // hashCode 没重写：用的还是 Object 的（每个对象一个"地址值"）
}

Set<Student> set = new HashSet<>();
set.add(new Student("张三"));
set.add(new Student("张三"));       // equals 相等但 hashCode 不同
System.out.println(set.size());     // 2！去重失败
```

补上 `@Override public int hashCode() { return name.hashCode(); }` 后，结果才变成 1。

---

## 三、HashSet：哈希表，快但无序

HashSet 底层就是 [[Map]] 里 HashMap 的简化版（只用了 key）。数据按哈希值"散着放"，所以：

- ==增删查都是 O(1) 量级，速度最快==。
- ==遍历顺序完全不可预测==，且可能随扩容变化。

```java
Set<String> set = new HashSet<>();
set.add("banana");
set.add("apple");
set.add("cherry");
System.out.println(set);    // [banana, apple, cherry] —— 与插入顺序无关
```

> [!tip] 什么时候用 HashSet
> 只要"去重 + 快速判断存在"是核心需求、不关心顺序，就用它。典型的 `contains()` 判断场景（黑名单、已见过的 id）性能最好。

---

## 四、LinkedHashSet：在哈希表上多串一条链

LinkedHashSet = ==哈希表 + 双向链表==：哈希表负责快速存取，链表负责==把元素的插入顺序串起来==。

```java
Set<String> set = new LinkedHashSet<>();
set.add("banana");
set.add("apple");
set.add("cherry");
System.out.println(set);    // [banana, apple, cherry] —— 保持插入顺序
```

代价是每个元素多维护两个指针，性能略逊于 HashSet，但换来了==可预测的遍历顺序==。

---

## 五、TreeSet：自动排序

TreeSet 底层是==红黑树==，元素放进去就==按大小排好序==。排序依据有两种：

### 1. Comparable：元素自己会排（自然排序）

```java
class Student implements Comparable<Student> {
    int score;
    Student(int score) { this.score = score; }

    @Override
    public int compareTo(Student o) {
        return this.score - o.score;   // 正数表示"我大"，负数表示"我小"
    }
}

Set<Student> set = new TreeSet<>();
set.add(new Student(80));
set.add(new Student(60));
// 遍历时自动按分数从小到大
```

> [!warning] compareTo 与 equals 要一致
> TreeSet 判断"重复"==只看 `compareTo` 是否返回 0==，不看 equals。若 `compareTo` 认为相等而 equals 认为不等，元素会被当成重复丢掉。

### 2. Comparator：外部给排序规则

```java
Set<String> set = new TreeSet<>((a, b) -> b.length() - a.length());  // 按长度降序
```

---

## 六、三个实现类横向对比

| 维度 | HashSet | LinkedHashSet | TreeSet |
| --- | --- | --- | --- |
| 底层 | 哈希表 | 哈希表 + 链表 | 红黑树 |
| 重复性 | 不重复 | 不重复 | 不重复 |
| 顺序 | ==无序== | ==插入顺序== | ==排序顺序== |
| add/contains | O(1) | O(1) | O(log n) |
| null | 允许一个 | 允许一个 | ==不允许==（要比较大小） |
| 去重依据 | hashCode + equals | hashCode + equals | compareTo/compare |

---

## 七、去重实战

```java
// 需求：从一个可能重复的名单里得到去重且有序的名单
List<String> raw = List.of("张三", "李四", "张三", "王五", "李四");

Set<String> dedup = new LinkedHashSet<>(raw);   // 用 LinkedHashSet 保住顺序
System.out.println(dedup);                      // [张三, 李四, 王五]

// 或：去重后转回 List
List<String> result = new ArrayList<>(dedup);
```

> [!note] 常见技巧
> ==`new HashSet<>(原集合)` 是最快的去重手段==——把原集合整个倒进 Set，重复元素自动被挡掉，再按需转回 List。

---

## 小结

> [!abstract] 本篇要点
> 1. Set 的灵魂：==不重复==；`add` 返回 false 表示已存在。
> 2. 去重的判断流水线：==先 hashCode 定格子，再 equals 确认==。
> 3. ==重写 equals 必须重写 hashCode==，否则哈希容器去重失效。
> 4. HashSet 无序最快；LinkedHashSet 保插入序；TreeSet 自动排序（Comparable/Comparator），判重只看 compareTo。
> 5. 快速去重套路：`new HashSet<>(原集合)`。

---

## 关联笔记

- [[集合总览]] —— Set 在集合谱系中的位置
- [[List]] —— 有序可重复的另一面
- [[Map]] —— HashSet 底层其实就是 HashMap 的 key
- [[继承]] —— 重写 equals/hashCode 是方法重写的典型应用
- [[接口]] —— Comparable、Comparator 都是接口
