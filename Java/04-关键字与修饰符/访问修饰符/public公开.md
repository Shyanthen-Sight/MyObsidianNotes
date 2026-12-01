# public 公开

> 关联笔记：[[访问修饰符有哪些]]、[[java中的权限修饰符]]、[[private私有]]、[[protected保护]]、[[default默认]]、[[封装的意义与作用]]

## 一句话解释

==`public` 是访问权限最宽松的修饰符==，==被它修饰的类、字段或方法，可以被任何地方的代码访问==——不管是同一个类、同一个包、不同包，还是子类，统统畅通无阻。

如果把类比作一个房间，`public` 就是==一扇没有锁、也没有门卫的大门==，谁都能进来。它是 Java 四种访问修饰符里限制最少的一个，也是对外暴露功能时最常用的选择。四种修饰符的整体对比见 [[访问修饰符有哪些]]。

---

## 一、可见范围

`public` 的核心特点是=="完全公开，没有边界"==：

| 访问位置 | 是否可访问 |
| -------- | --------- |
| 同一个类中 | 可以 |
| 同一个包中其他类 | 可以 |
| 不同包的子类 | 可以 |
| 不同包的非子类 | 可以 |

可以看到，四个格子里全是"可以"。这正是它与其他三个修饰符最大的区别——==只有 `public` 能做到跨包、跨无关类访问==。

> [!note] "包"是什么
> 包（package）是 Java 用来组织类的文件夹机制。判断两个类是否"同包"，看它们 `package` 声明是否一致。跨包访问必须靠 `import` 引入。

---

## 二、代码演示：谁能访问

### 1. 公开的类

```java
// 文件：com/demo/Phone.java
package com.demo;

public class Phone {
    public String brand = "华为";        // 公开字段

    public void call() {                 // 公开方法
        System.out.println("打电话");
    }
}
```

另一个包里的类可以正常导入并使用它：

```java
// 文件：com/test/Test.java
package com.test;

import com.demo.Phone;                   // 跨包导入

public class Test {
    public static void main(String[] args) {
        Phone p = new Phone();           // 可以 new
        System.out.println(p.brand);     // 可以访问公开字段
        p.call();                        // 可以调用公开方法
    }
}
```

==类、字段、方法三处都是 `public`，所以跨包访问全部成立==。

### 2. 不写 public 会怎样

如果 `Phone` 类不加 `public`，改成默认（不写），那么 `com.test` 包里的类==连 import 都做不到==，编译直接报错。这就是 `public` 类的独特价值——==它是类对外可见的前提==。

> [!warning] 一个源文件只能有一个 public 类
> Java 规定：一个 `.java` 源文件里最多只能有一个 `public` 类，而且==文件名必须与这个 public 类的类名完全一致==。想在一个文件里放多个类，其他类只能写成默认访问权限。

---

## 三、典型使用场景

### 1. 对外提供的 API

类的公共方法、对外暴露的服务接口，几乎都是 `public`。调用方需要它们来使用这个类：

```java
public class Calculator {
    public int add(int a, int b) {       // 给外部调用的功能
        return a + b;
    }

    private int check(int x) {           // 内部校验，不对外
        return x;
    }
}
```

==需要被外部调用的功能用 `public`，内部实现细节用 `private`==，这正是 [[封装的意义与作用]] 的核心做法。

### 2. 接口中的方法

接口里的方法默认就是 `public abstract`，写不写都是公开的：

```java
public interface Runnable {
    void run();                          // 等价于 public abstract void run();
}
```

### 3. 程序入口

`main` 方法必须是 `public`，否则 JVM 找不到它：

```java
public static void main(String[] args) { }
```

==JVM 在类外部调用 `main`，所以必须用最宽松的访问权限==。

---

## 四、常见误区

### 1. public 不等于"最好"

新手容易图省事把所有成员都写成 `public`，但这==破坏了封装==：外部代码可以随意修改内部状态，类再也无法保证数据的合法性。

```java
public class User {
    public int age;                      // 危险：外部可以设成 -100
}
```

正确做法是==字段 `private`，通过 [[Getter读]] / [[Setter写]] 受控地暴露==：

```java
public class User {
    private int age;

    public void setAge(int age) {
        if (age >= 0) {                  // 在 setter 里做校验
            this.age = age;
        }
    }

    public int getAge() {
        return age;
    }
}
```

### 2. 权限要"按需最小"

设计原则：==成员能用更严格的修饰符，就不要用 `public`==。先用 `private`，确实需要子类访问再放宽到 `protected`，确实需要跨包访问再考虑 `public`。

### 3. 与其他修饰符对比

| 修饰符 | 同类 | 同包 | 不同包子类 | 不同包无关类 |
| ------ | ---- | ---- | --------- | ---------- |
| `public` | 是 | 是 | 是 | ==是== |
| `protected` | 是 | 是 | 是 | 否 |
| 默认 | 是 | 是 | 否 | 否 |
| `private` | 是 | 否 | 否 | 否 |

可以看到，`public` 是唯一一个在"不同包无关类"一列也为"是"的修饰符。`protected` 的细节见 [[protected保护]]，`private` 见 [[private私有]]，默认见 [[default默认]]，整体梳理见 [[java中的权限修饰符]]。

---

## 五、小结

> [!abstract] 核心要点
> 1. `public` 是==最宽松==的访问修饰符，任何位置都能访问。
> 2. ==类、字段、方法==都可以用 `public`，跨包访问公开类是靠它实现的。
> 3. 典型场景：==对外 API、接口方法、`main` 入口==。
> 4. 误区：不要滥用 `public` 破坏封装，遵循=="按需最小权限"==，字段优先 `private`。
> 5. 一个源文件==最多一个 public 类==，且文件名必须与之完全一致。
