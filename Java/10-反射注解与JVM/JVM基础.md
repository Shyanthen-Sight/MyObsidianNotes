# JVM 基础

> 关联笔记：[[反射]]、[[注解]]、[[异常体系]]

## 一句话解释

**==JVM（Java 虚拟机）是运行 Java 字节码的"虚拟计算机"，正是因为它，Java 才能"一次编写，到处运行"==；==它负责把 `.class` 文件加载进内存、分配内存、执行指令，并自动回收不再使用的对象==。**

---

## 一、JDK、JRE、JVM 的关系

这三个概念很容易搞混，用一张图看清它们的包含关系：

```mermaid
flowchart TD
    JDK["JDK（Java Development Kit）<br/>开发工具包，给开发者用"]
    JRE["JRE（Java Runtime Environment）<br/>运行环境，给运行程序用"]
    JVM["JVM（Java Virtual Machine）<br/>虚拟机，真正执行字节码"]

    JDK -->|包含| JRE
    JRE -->|包含| JVM
    JVM -->|加载执行| CLASS[".class 字节码文件"]
```

| 概念 | 全称 | 包含什么 | 面向谁 |
| --- | --- | --- | --- |
| JDK | Java Development Kit | ==JRE + 开发工具==（javac、jstack、jps 等） | 开发者 |
| JRE | Java Runtime Environment | ==JVM + 核心类库== | 运行程序的用户 |
| JVM | Java Virtual Machine | 类加载器、执行引擎、内存区、GC 等 | 真正干活的 |

> [!note] 一句话记忆
> ==JDK ⊃ JRE ⊃ JVM==。装了 JDK 就能开发也能运行；只装 JRE 只能运行不能开发；JVM 是运行的核心引擎。

---

## 二、从 .java 到运行：完整流程

一个 Java 程序从源码到跑起来，要经过编译、加载、执行三大阶段：

```mermaid
flowchart LR
    A["Hello.java<br/>源代码"] -->|javac 编译| B["Hello.class<br/>字节码"]
    B -->|类加载器加载| C["方法区<br/>类元信息"]
    C -->|执行引擎解释/编译| D["程序运行<br/>对象在堆、栈帧入栈"]
```

### 1. 编译阶段

`javac Hello.java` 把人类写的 `.java` 源码编译成 `.class` 字节码文件。==字节码不是机器码，它只认 JVM，不认具体操作系统==，这是跨平台的关键。

### 2. 类加载阶段

运行 `java Hello` 时，JVM 通过**类加载器（ClassLoader）**把 `.class` 加载进内存，经过加载 → 连接（验证、准备、解析）→ 初始化，把类的元信息放进方法区。

> [!note] 双亲委派（了解即可）
> 类加载器有层级结构，加载类时先委托给"父亲"加载，层层向上，父类加载不了自己才加载。==这样能保证 `java.lang.String` 这类核心类不会被用户同名类覆盖==，是沙箱安全的基础。[[反射]] 就建立在类加载之上。

### 3. 执行阶段

执行引擎把字节码翻译成底层机器指令执行。现代 JVM 用**解释执行 + JIT（即时编译）**混合模式：热点代码（反复执行的代码）会被 JIT 编译成本地机器码，速度接近 C++。

---

## 三、JVM 内存分区

JVM 把管理的内存划分成几个区域，各有各的用途：

```mermaid
flowchart TD
    JVM["JVM 内存（运行时数据区）"]
    JVM --> THREAD["线程私有"]
    JVM --> SHARED["线程共享"]

    THREAD --> PC["程序计数器<br/>记录当前执行到哪条指令"]
    THREAD --> STACK["虚拟机栈<br/>存栈帧：局部变量、操作数栈"]
    THREAD --> NATIVE["本地方法栈<br/>给 native 方法用"]

    SHARED --> HEAP["堆<br/>存对象实例和数组（GC 主战场）"]
    SHARED --> META["方法区 / 元空间<br/>存类元信息、常量池、静态变量"]
```

| 区域 | 线程私有/共享 | 存什么 | 会不会 OOM |
| --- | --- | --- | --- |
| 程序计数器 | ==私有== | 当前线程执行到哪条指令的地址 | 不会 |
| 虚拟机栈 | ==私有== | 栈帧：局部变量表、操作数栈、方法出口 | 会（StackOverflowError / OOM） |
| 本地方法栈 | ==私有== | native 方法调用 | 会 |
| 堆 | ==共享== | ==几乎所有对象实例和数组== | 会（OutOfMemoryError） |
| 方法区（元空间） | ==共享== | 类元信息、常量池、静态变量 | 会 |

> [!note] 栈帧与方法的调用
> 每调用一个方法，就会在虚拟机栈里压入一个**栈帧**，方法执行完弹出。栈帧里存着这个方法的局部变量、参数、返回地址。==方法层层调用，栈帧层层压入；调用链太深，栈就爆了==。

---

## 四、GC：垃圾回收一句话

**GC（Garbage Collection）**就是 JVM 自动找出"不再使用的对象"并回收其内存，程序员不用手动 `free`。

判断对象"死了"常用**可达性分析**：从一系列叫 GC Roots 的根对象出发，沿着引用链往下找，==凡是没有被任何引用链连到的对象，就是垃圾==。

### 分代回收思想

堆内存按对象"存活时间"分成几块，不同区域用不同的回收算法：

| 区域 | 存什么 | 特点 |
| --- | --- | --- |
| 新生代（Young） | 新创建的对象 | 大部分对象"朝生夕死"，回收频繁、速度快（Minor GC） |
| 老年代（Old） | 熬过多次回收还活着的对象 | 存活率高，回收不频繁（Major GC / Full GC） |

> [!tip] 分代的意义
> ==绝大多数对象活不过一次 GC==。把它们集中放在新生代，用高效的复制算法快速清理；少数长寿对象晋升到老年代，用别的算法。==分而治之，效率更高==。这也是各类垃圾回收器（Serial、Parallel、CMS、G1）优化的基础。

---

## 五、栈溢出 vs 堆溢出

两种最常见的内存错误，用代码直观感受：

### 1. 栈溢出（StackOverflowError）

==方法调用层级太深，栈帧把栈撑爆==，最常见的原因是无限递归：

```java
public class StackOverflowDemo {
    static void recursion() {
        recursion();   // 无限递归，栈帧不断压入
    }

    public static void main(String[] args) {
        recursion();   // Exception in thread "main" java.lang.StackOverflowError
    }
}
```

### 2. 堆溢出（OutOfMemoryError: Java heap space）

==创建了太多对象、又都被引用着无法回收，堆被撑满==：

```java
public class HeapOOMDemo {
    public static void main(String[] args) {
        List<byte[]> list = new ArrayList<>();
        while (true) {
            list.add(new byte[1024 * 1024]);   // 每次加 1MB，一直加到堆满
        }
        // 最终：java.lang.OutOfMemoryError: Java heap space
    }
}
```

| 对比 | StackOverflowError | OutOfMemoryError（堆） |
| --- | --- | --- |
| 发生区域 | 虚拟机栈 | 堆 |
| 典型原因 | 无限递归、调用链过深 | 对象太多/太大、内存泄漏 |
| 报错信息 | `StackOverflowError` | `Java heap space` |
| 解决方向 | 检查递归出口、减少调用层级 | 增大堆内存、排查内存泄漏、少创建对象 |

> [!warning] 两者都是 Error，不是 Exception
> 它们属于 `Error` 而非 [[异常体系]] 里的 Exception，一般不应该用 `try-catch` 去"捕获后继续运行"——==内存已经不正常了，强行继续往往更糟==，正确做法是排查代码根因。

---

## 六、跨平台原理

Java 的口号是"一次编写，到处运行（Write Once, Run Anywhere）"，靠的是==字节码 + 各个平台专属的 JVM==：

1. 源码编译成统一的 `.class` 字节码，==与平台无关==。
2. 不同操作系统（Windows、Linux、macOS）有各自实现的 JVM。
3. JVM 负责把字节码翻译成当前平台的机器指令并执行。

> [!note] 关键的"中间层"
> 字节码就像一种"通用语言"，JVM 是"翻译官"。==只要目标平台有对应的 JVM，同一份 `.class` 就能跑==。这正是 JVM 存在的最大意义，也是它名字里"虚拟"的由来。

---

## 小结

> [!abstract] 一句话回顾
> **JDK 包含 JRE、JRE 包含 JVM；源码经 javac 编译成字节码，再由 JVM 类加载、执行；JVM 内存分线程私有的程序计数器/虚拟机栈/本地方法栈，和线程共享的堆/方法区；GC 用可达性分析找垃圾、按分代思想分区域回收；栈溢出源于递归过深，堆溢出源于对象太多；跨平台靠"统一字节码 + 各平台 JVM"实现。**

JVM 的类加载与运行时元数据是 [[反射]] 的基础，注解的保留策略也与 JVM 息息相关，见 [[注解]]。

---

## 关联笔记

- [[反射]] —— 建立在类加载与 Class 对象之上
- [[注解]] —— 保留策略（SOURCE/CLASS/RUNTIME）与 JVM 相关
- [[异常体系]] —— Error 与 Exception 的区别
