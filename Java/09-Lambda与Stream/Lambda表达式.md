# Java Lambda 表达式

> 关联笔记：[[函数式接口]]、[[方法引用]]、[[Stream]]、[[接口]]

## 一句话解释

**==Lambda 表达式就是"一段可以传递的代码"，本质上是匿名内部类的简写==，==它让你不用再写一整套"new 接口 + 重写方法"的样板代码，一行就能把一个行为传给方法==。**

---

## 一、Lambda 是什么

Lambda 是 Java 8 引入的语法， official 名字叫"匿名函数"——==没有名字、可以直接当值传递的一小段函数==。

它专门用来实现**函数式接口**（见 [[函数式接口]]）：

```java
// 传统写法：匿名内部类
Runnable r1 = new Runnable() {
    @Override
    public void run() {
        System.out.println("干活");
    }
};

// Lambda 写法：一行搞定
Runnable r2 = () -> System.out.println("干活");
```

两段代码效果完全一样，==Lambda 把"new 接口 {} + 方法声明"这些固定套路全省了，只留下真正的业务逻辑==。

Lambda 的语法结构：

```java
(参数列表) -> { 方法体 }
          ↑
      箭头操作符，读作"走向/产生"
```

- 左边是**参数列表**（对应抽象方法的参数）。
- 右边是**方法体**（原来方法里的代码）。
- `->` 把参数和实现分开。

---

## 二、三种语法形态

### 1. 无参数：`() -> { ... }`

```java
Runnable r = () -> {
    System.out.println("第一行");
    System.out.println("第二行");
};
r.run();
```

参数为空时，括号 `()` 不能省。

### 2. 单参数：`x -> { ... }`

```java
Consumer<String> c = name -> System.out.println("你好，" + name);
c.accept("张三");   // 你好，张三
```

==只有一个参数时，小括号可以省略==。方法体只有一条语句时，大括号也可以省略。

### 3. 多参数：`(a, b) -> { ... }`

```java
BiFunction<Integer, Integer, Integer> add = (a, b) -> a + b;
System.out.println(add.apply(3, 5));   // 8
```

==多个参数时，小括号必须写==。

四种写法对照表：

| 场景 | 写法 | 括号能否省略 |
| --- | --- | --- |
| 无参数 | `() -> 语句` | 括号必须写 |
| 单参数（省略类型） | `x -> 语句` | 可省 |
| 单参数（写类型） | `(String x) -> 语句` | 写了类型就得写括号 |
| 多参数 | `(a, b) -> 语句` | 必须写 |

> [!tip] 参数类型可以推断
> 编译器能根据函数式接口推断出参数类型，所以通常不用写类型：写 `(String s) -> ...` 可以，简写成 `s -> ...` 更常见。==类型推断是 Lambda 简洁的关键==。

### 方法体的简写

```java
// 完整写法：大括号 + return
Function<Integer, Integer> f1 = x -> { return x * 2; };

// 简写：只有一条 return 语句时，可省略大括号和 return
Function<Integer, Integer> f2 = x -> x * 2;
```

---

## 三、与匿名内部类的对比

Lambda 看起来像匿名内部类，但有本质区别：

```java
// 匿名内部类
class Demo {
    int x = 10;

    void test() {
        Runnable r = new Runnable() {
            @Override
            public void run() {
                System.out.println(this.x);   // this 指向匿名内部类对象
                System.out.println(this.getClass());  // Demo$1
            }
        };
    }
}

// Lambda
class Demo {
    int x = 10;

    void test() {
        Runnable r = () -> {
            System.out.println(this.x);        // this 指向外部类 Demo 对象！
            System.out.println(this.getClass());  // Demo
        };
    }
}
```

| 对比维度 | 匿名内部类 | Lambda |
| --- | --- | --- |
| `this` 含义 | ==指向匿名内部类自己== | ==指向外部类的对象== |
| 能实现的类型 | 类或接口 | ==只能是函数式接口== |
| 生成方式 | 编译后生成单独的 class 文件 | 用 `invokedynamic` 动态生成，更高效 |
| 代码量 | 啰嗦 | 简洁 |
| 局部变量访问 | 要求 final 或 effectively final | ==同样要求 effectively final== |

> [!warning] this 的区别是重点
> Lambda 里没有自己的 `this`，它内部的 `this` 就是**外围方法所属的对象**。这带来一个实际好处：在 Lambda 里可以直接访问外部对象的字段和方法，不像匿名内部类要用 `外部类名.this`。==但也意味着 Lambda 不能"屏蔽"外部同名变量==。

> [!note] 接口限制
> Lambda 只能用来实现**函数式接口**（只有一个抽象方法的接口）。匿名内部类则可以实现任何接口、甚至继承类。

---

## 四、变量捕获：effectively final

Lambda 可以捕获外部局部变量，但这个变量必须是 final 或"事实上的 final"（effectively final）：

```java
public class Demo {
    public static void main(String[] args) {
        int n = 10;   // 没写 final，但从没改过 → effectively final

        Runnable r = () -> System.out.println(n);   // 合法
        r.run();

        // n = 20;   // 一旦这里改了 n，上面 Lambda 就编译报错
    }
}
```

> [!warning] 为什么要 effectively final
> Lambda 可能在**另一个线程**、**晚得多的时间点**才执行。如果允许它捕获一个会变的局部变量，那么执行时读到的是旧值还是新值？语义会很混乱。==Java 干脆规定：被捕获的局部变量不许改，从根上避免这个歧义==。
> 想"修改"的话，可以用数组或原子类绕过（如 `int[] arr = {10}`，改 `arr[0]`），因为捕获的是引用、引用本身没变。

成员变量（字段）不受这个限制，因为字段存在堆上的对象里，访问的是对象的最新状态：

```java
class Demo {
    int field = 10;   // 字段可以随便改

    void test() {
        Runnable r = () -> System.out.println(field);   // 合法
        field = 20;
    }
}
```

---

## 五、什么时候该用 Lambda

适合的场景：

1. **集合遍历 / 处理**：配合 `Stream` API（见 [[Stream]]），代码非常清爽。
   ```java
   list.stream().filter(s -> s.length() > 3).forEach(System.out::println);
   ```
2. **事件监听 / 回调**：UI 按钮点击、异步回调，本来就是传一段"要执行的逻辑"。
3. **替代简单的一次性匿名内部类**：如创建线程 `new Thread(() -> ...)`。

不太适合的场景：

- ==逻辑复杂、几十行的代码块==：塞进 Lambda 反而难读，不如写成普通方法（再用 [[方法引用]] 引用它）。
- ==需要多次复用、有名字的业务逻辑==：用普通方法更清晰。

> [!tip] 一个判断标准
> 如果这段代码"一眼能看完、只此一处、核心就是那几行逻辑"，用 Lambda；如果"又长又要复用还要单独测试"，写成方法。

---

## 小结

> [!abstract] 一句话回顾
> **Lambda 是匿名内部类的简写，用来实现函数式接口；语法是 `(参数) -> { 方法体 }`，无参要写 `()`、单参可省括号、多参必须写括号；它与匿名内部类的关键区别是 `this` 的含义不同（Lambda 指向外部对象）且只能实现函数式接口；捕获的局部变量必须是 effectively final；适合简短的一次性逻辑、集合处理和回调。**

 Lambda 的目标类型来自 [[函数式接口]]，还能进一步简写成 [[方法引用]]，最典型的大规模应用是 [[Stream]]。

---

## 关联笔记

- [[函数式接口]] —— Lambda 的目标类型
- [[方法引用]] —— Lambda 的进一步简写形式
- [[Stream]] —— Lambda 的典型应用场景
- [[接口]] —— 接口与匿名内部类基础
