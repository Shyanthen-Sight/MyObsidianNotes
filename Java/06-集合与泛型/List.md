# Java List

> 关联笔记：[[集合总览]]、[[Set]]、[[迭代器]]、[[泛型]]、[[数组]]

## 一句话解释

**==List 是"有序、可重复"的集合==，元素==按插入顺序排列、每个元素都有下标==，就像一列排好号的队伍。它是 Collection 家族里用得最多的分支。**

---

## 一、List 的三大特性

```java
List<String> list = new ArrayList<>();
list.add("A");
list.add("B");
list.add("A");              // ① 可以重复添加相同元素

System.out.println(list.get(0));   // ② 有下标，按下标取
System.out.println(list.indexOf("A")); // ③ 顺序由插入顺序决定
```

| 特性 | 说明 | 与 [[Set]] 的区别 |
| --- | --- | --- |
| ==有序== | 存取顺序一致，有下标 | HashSet 无序 |
| ==可重复== | 相同元素可以出现多次 | Set 天然去重 |
| ==有索引== | `get(i)`、`set(i, x)` 按位置操作 | Set 只能遍历找 |

---

## 二、ArrayList vs LinkedList：底层决定性格

两个实现类功能几乎一样，差别全在==底层数据结构==上。

### 1. ArrayList：动态数组

内部维护一个 `Object[]` 数组。数组长度是定死的，"动态"体现在==装满时自动扩容 1.5 倍==：

```java
// ArrayList 扩容的简化逻辑（JDK 源码 grow() 方法）
int newCapacity = oldCapacity + (oldCapacity >> 1);  // 即 oldCapacity * 1.5
Object[] newArray = new Object[newCapacity];          // 换一个更大的数组
System.arraycopy(oldArray, 0, newArray, 0, size);     // 全部元素搬过去
```

由此推出它的性格：

- ==按索引访问 `get(i)` 极快==（直接算地址，O(1)）。
- ==中间插入/删除慢==：后面的所有元素都要整体搬移（O(n)）。
- 扩容本身也有代价：==分配新数组 + 拷贝全部元素==，所以能预估容量时最好指定初始大小。

### 2. LinkedList：双向链表

内部是==一个个节点（Node）串起来的双向链表==，每个节点记着前一个和后一个节点的地址：

- ==头尾插入/删除极快==（改几个指针就行，O(1)）。
- ==随机访问慢==：`get(5000)` 只能从链表头（或尾）一个个数过去（O(n)）。
- 额外实现了 `Deque` 接口，可以当队列、栈用。

### 3. 选型对比表

| 维度 | ArrayList | LinkedList |
| --- | --- | --- |
| 底层 | 动态数组（扩容 1.5 倍） | 双向链表 |
| `get(i)` | ==O(1) 极快== | O(n) 慢 |
| 尾部 add | 均摊 O(1) | O(1) |
| 中间插/删 | O(n) 搬移 | O(n) 查找（找到后改指针很快） |
| 额外内存 | 少（数组连续） | 多（每个节点两个指针） |
| 能否当队列/栈 | 不能 | ==能（实现了 Deque）== |

> [!tip] 实践结论
> ==绝大多数场景直接用 `ArrayList`==。日常增删基本发生在尾部（ArrayList 也很快），LinkedList 的优势只在头尾高频插删，或者当队列/栈使用时才体现。

---

## 三、常用 API

```java
List<String> list = new ArrayList<>();
list.add("B");                    // 尾部添加
list.add(0, "A");                 // 指定位置插入
list.get(0);                      // 取元素
list.set(1, "C");                 // 替换指定位置元素
list.remove(0);                   // 按下标删除
list.remove("C");                 // 按内容删除（只删第一个匹配的）
list.size();                      // 元素个数
list.contains("A");               // 是否包含
list.indexOf("A");                // 第一次出现的下标
list.isEmpty();                   // 是否为空
list.clear();                     // 清空
```

> [!warning] remove 的下标歧义
> `List<Integer> nums` 上调用 `remove(1)`，==删的是下标 1 的元素，不是数值 1==！想按值删要用 `remove(Integer.valueOf(1))`。这是重载匹配规则决定的：==方法重载时优先匹配精确类型（int 下标），不做自动装箱==。

---

## 四、三种遍历方式

```java
List<String> list = new ArrayList<>();
list.add("A"); list.add("B"); list.add("C");

// ① 普通 for（只有 List 这种有下标的才适合）
for (int i = 0; i < list.size(); i++) {
    System.out.println(list.get(i));
}

// ② 增强 for（本质是迭代器，见 [[迭代器]]）
for (String s : list) {
    System.out.println(s);
}

// ③ 迭代器（遍历中要删除元素时必须用它）
Iterator<String> it = list.iterator();
while (it.hasNext()) {
    System.out.println(it.next());
}
```

---

## 五、subList 视图的坑

`subList(from, to)` 返回的==不是副本，而是原 List 的一段"视图"==：

```java
List<Integer> list = new ArrayList<>();
for (int i = 1; i <= 5; i++) list.add(i);

List<Integer> sub = list.subList(1, 4);   // [2, 3, 4]
sub.set(0, 99);
System.out.println(list);   // [1, 99, 3, 4, 5] —— 原 List 被改了！
```

反过来，==视图生成后原 List 结构一变（增删元素），再用视图直接抛 `ConcurrentModificationException`==。

> [!warning] 三条纪律
> 1. 改视图就是改原 List，想拿独立副本就 `new ArrayList<>(list.subList(1, 4))`。
> 2. 拿了视图后不要再动原 List 的结构。
> 3. ==删一段元素==用 `list.subList(1, 4).clear();`，一次清掉原 List 中的这一段。

---

## 六、线程安全：一句话

==`ArrayList` 和 `LinkedList` 都不是线程安全的==，多线程同时读写可能出现数据丢失甚至异常。需要线程安全时用 `Collections.synchronizedList()` 包装，或用 `CopyOnWriteArrayList`（并发包下的写时复制列表）。这与 [[线程基础]] 中的共享可变状态问题同源，此处只留一句印象。

---

## 小结

> [!abstract] 本篇要点
> 1. List 三大特性：==有序、可重复、有下标==。
> 2. ArrayList 底层动态数组，==扩容 1.5 倍==，查快改慢；LinkedList 双向链表，头尾快、随机访问慢。
> 3. ==默认选 ArrayList==，头尾高频插删或当队列才考虑 LinkedList。
> 4. `remove(1)` 在 `List<Integer>` 上删的是==下标 1==，不是值 1。
> 5. `subList` 是视图不是副本，改视图等于改原 List。

---

## 关联笔记

- [[集合总览]] —— List 在整个集合谱系中的位置
- [[Set]] —— 对比学习：去重 vs 可重复
- [[迭代器]] —— 遍历中安全删除元素的正确姿势
- [[泛型]] —— `List<String>` 里尖括号的含义
- [[数组]] —— ArrayList 的底层地基
