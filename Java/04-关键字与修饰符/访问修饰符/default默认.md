# default 默认（包私有）

> 关联笔记：[[访问修饰符有哪些]]、[[java中的权限修饰符]]、[[public公开]]、[[private私有]]、[[protected保护]]、[[继承]]

## 一句话解释

==default 访问权限指的是"什么都不写"时的访问级别==，==被它修饰的成员只对同一个包内的类可见，出了包谁也访问不到==。

这里有个非常重要的概念要先厘清：==`default` 不是关键字==，你不能写出 `default int x;` 这样的代码（那是 switch 语句里的保留字）。所谓"默认权限"，就是==把修饰符的位置空着不写==。它也被称为"包私有（package-private）"或"包访问权限"。四种修饰符的整体对比见 [[访问修饰符有哪些]]。

---

## 一、可见范围

| 访问位置 | 是否可访问 |
| -------- | --------- |
| 同一个类中 | 可以 |
| 同一个包中其他类 | 可以 |
| 不同包的子类 | 不可以 |
| 不同包的非子类 | 不可以 |

==只有同包这一条通道==。它比 `protected` 更严格——连跨包子类都进不来；比 `private` 宽松——同包的邻居可以访问。

> [!warning] default 不是关键字
> 与其它三个修饰符不同，默认权限==没有任何关键字==，靠"不写"来表达：
> ```java
> class Foo {            // 不写 public，就是默认权限
>     int x;             // 不写任何修饰符，默认权限
>     void method() { }  // 同上
> }
> ```
> 千万不要写成 `default int x;`，那样编译会报错（`default` 在 Java 里是 switch 的保留字）。

---

## 二、代码演示：同包可以，跨包不行

### 1. 同包内可以访问

```java
// 文件：com/utils/Helper.java
package com.utils;

class Helper {                            // 默认权限的类
    static int add(int a, int b) {        // 默认权限的方法
        return a + b;
    }
}
```

同包的另一个类可以直接使用：

```java
package com.utils;

public class Demo {
    public static void main(String[] args) {
        Helper h = new Helper();
        System.out.println(Helper.add(1, 2));   // 合法：同包
    }
}
```

### 2. 跨包不能访问

```java
// 文件：com/test/Test.java
package com.test;

import com.utils.Helper;                   // 编译错误：Helper 不是 public，无法导入

public class Test {
    public static void main(String[] args) {
        // Helper h = new Helper();       // 即使能导入也访问不到
    }
}
```

==默认权限的类对包外完全不可见==，`import` 这一步就过不去。

### 3. 跨包子类也不行

```java
// 假设 Helper 能被跨包继承（实际需先解决可见性问题）
package com.test;

public class Sub extends Helper {          // 跨包继承默认类会失败
    void demo() {
        // add(1, 2);                     // 默认成员跨包子类不可见
    }
}
```

这正是默认权限与 `protected` 的关键差别：==`protected` 给跨包子类开了门，默认权限没有==。

---

## 三、典型使用场景

### 1. 包内工具类

有些类只服务于当前包，不打算对外暴露，用默认权限最合适：

```java
package com.service.impl;

class PasswordEncoder {                    // 只在 service.impl 包内使用
    static String encode(String raw) {
        return "加密后的" + raw;
    }
}
```

==外部包根本看不到它，减少了对外的 API 面积==。

### 2. 同包协作的辅助方法

一个包里多个类协同工作时，有些方法只在包内流转：

```java
package com.order;

public class OrderService {
    void validate(Order order) { }         // 只给同包的 OrderManager 调用
}
```

### 3. 测试方法（同一包下）

很多测试框架允许把测试类放在被测类的同一个包里，从而访问默认权限的成员：

```java
package com.demo;

class DemoTest {                            // 与 Demo 同包
    void testInternal() {
        Demo d = new Demo();
        d.internalMethod();                // 默认权限方法，同包可测
    }
}
```

---

## 四、常见误区

### 1. 默认权限 vs protected

| 维度 | 默认（不写） | `protected` |
| ---- | ---------- | ----------- |
| 同包其他类 | 可以 | 可以 |
| 跨包子类 | ==不可以== | ==可以== |
| 跨包无关类 | 不可以 | 不可以 |
| 是否有关键字 | ==没有== | 有 |

判断标准很简单：==想让跨包子类也能访问，用 protected；只想包内可见，就什么都不写==。

### 2. 类成员的默认权限 vs 接口成员的默认权限

这是很容易混淆的一点：

```java
public class Foo {
    int x;                                 // 类里：默认（包私有）权限
}

public interface Bar {
    int VALUE = 1;                         // 接口里：默认就是 public static final
    void method();                         // 接口里：默认就是 public abstract
}
```

==接口里的成员哪怕不写修饰符，也是 `public`==，这和类里的默认权限完全不同。

### 3. 与其他修饰符对比

| 修饰符 | 同类 | 同包 | 不同包子类 | 不同包无关类 |
| ------ | ---- | ---- | --------- | ---------- |
| `public` | 是 | 是 | 是 | 是 |
| `protected` | 是 | 是 | 是 | 否 |
| 默认（不写） | 是 | ==是== | ==否== | 否 |
| `private` | 是 | 否 | 否 | 否 |

默认权限处在中间位置。想更严格用 [[private私有]]，想放宽到跨包子类用 [[protected保护]]，完全公开用 [[public公开]]，整体梳理见 [[java中的权限修饰符]]。

---

## 五、小结

> [!abstract] 核心要点
> 1. 默认权限 = ==什么都不写==，`default` 不是访问修饰符的关键字。
> 2. 可见范围 = ==只有同包==，跨包子类和无关类都访问不到。
> 3. 典型场景：==包内工具类、包内辅助方法、同包测试==。
> 4. 与 `protected` 的差别：==跨包子类能否访问==是唯一分界。
> 5. 注意接口成员不写修饰符时是 `public`，与类的默认权限不同。
