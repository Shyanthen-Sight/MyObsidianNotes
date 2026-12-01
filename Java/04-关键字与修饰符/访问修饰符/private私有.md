# private 私有

> 关联笔记：[[访问修饰符有哪些]]、[[java中的权限修饰符]]、[[public公开]]、[[protected保护]]、[[default默认]]、[[封装的意义与作用]]、[[Getter读]]、[[Setter写]]

## 一句话解释

==`private` 是访问权限最严格的修饰符==，==被它修饰的成员只能在"当前类内部"访问，出了这个类谁也看不到==。

如果把类比作一个带锁的保险箱，`private` 就是==只有你自己有钥匙==。它是实现 [[封装的意义与作用]] 的基石：把内部数据藏起来，只留受控的入口，外部就无法随意篡改对象的状态。四种修饰符的整体对比见 [[访问修饰符有哪些]]。

---

## 一、可见范围

`private` 的核心特点是=="仅限本类，出了类门就失效"==：

| 访问位置 | 是否可访问 |
| -------- | --------- |
| 同一个类中 | 可以 |
| 同一个包中其他类 | 不可以 |
| 不同包的子类 | 不可以 |
| 不同包的非子类 | 不可以 |

==只有第一行是"可以"==。即使是同一个包里的"邻居"，或者继承自它的子类，都无法直接访问 `private` 成员。

> [!note] private 的严格是"故意的"
> 这种看似不近人情的限制，正是封装需要的：把数据锁死在类内部，类就能完全掌控数据怎么被读写，从而保证数据永远合法。

---

## 二、代码演示：谁能访问、谁不能

### 1. 本类内部可以访问

```java
public class BankAccount {
    private double balance = 1000;       // 私有字段

    public void show() {
        System.out.println(balance);     // 同一个类里访问，合法
    }
}
```

### 2. 同包的其他类不能访问

```java
// 与 BankAccount 在同一个包
public class Test {
    public static void main(String[] args) {
        BankAccount account = new BankAccount();
        // System.out.println(account.balance);  // 编译错误：private 成员不可见
        account.show();                          // 通过公开方法间接查看
    }
}
```

==哪怕在同一个包里，private 成员依然不可见==。

### 3. 子类也不能直接访问

```java
public class VIPAccount extends BankAccount {
    public void test() {
        // System.out.println(balance);  // 编译错误：子类也访问不到
    }
}
```

> [!warning] 子类"继承"了 private 字段吗
> 严格来说，`private` 字段==不会被子类继承==，它只属于父类对象内部。子类对象里虽然包含这部分内存，但==没有任何直接访问的权限==，只能通过父类提供的 `public` / `protected` 方法间接操作。

---

## 三、典型使用场景

### 1. 封装字段（最常见）

把字段设为 `private`，通过 [[Getter读]] / [[Setter写]] 控制读写：

```java
public class User {
    private String name;
    private int age;

    public String getName() {
        return name;
    }

    public void setAge(int age) {
        if (age >= 0 && age <= 150) {    // 在 setter 里做合法性校验
            this.age = age;
        }
    }
}
```

外部代码==不能直接写 `user.age = -100`==，只能走 `setAge()`，合法性由类自己把关。

### 2. 隐藏内部实现细节

把辅助方法藏起来，只暴露必要的功能：

```java
public class OrderService {
    public void placeOrder() {           // 对外公开的业务入口
        checkStock();
        deductStock();
        System.out.println("下单成功");
    }

    private void checkStock() { }        // 内部步骤，不对外
    private void deductStock() { }       // 内部步骤，不对外
}
```

==外部只需要调用 `placeOrder()`，内部流程可以随意重构而不影响调用方==。

### 3. 私有构造方法

构造方法设为 `private`，可以禁止外部 `new`，用于工具类或单例模式：

```java
public final class MathUtil {
    private MathUtil() { }               // 禁止实例化

    public static int max(int a, int b) {
        return a > b ? a : b;
    }
}
```

---

## 四、常见误区

### 1. private 方法不能被重写

==父类的 `private` 方法对子类不可见==，子类里写一个同名方法只是"New 方法"，不是重写，也不产生多态效果：

```java
class Parent {
    private void test() { }
}

class Child extends Parent {
    void test() { }                      // 这是新方法，不是重写
}
```

给子类的 `test()` 加 `@Override` 会直接编译报错。重写的详细规则见 [[重写]]。

### 2. private 与内部类

`private` 成员对外部类不可见，但==同一个顶层类里的内部类可以访问外部类的 private 成员==——因为它们本质上同属一个类：

```java
public class Outer {
    private String secret = "hello";

    class Inner {
        void show() {
            System.out.println(secret);  // 合法：内部类能访问外部类 private
        }
    }
}
```

### 3. 与其他修饰符对比

| 修饰符 | 同类 | 同包 | 不同包子类 | 不同包无关类 |
| ------ | ---- | ---- | --------- | ---------- |
| `public` | 是 | 是 | 是 | 是 |
| `protected` | 是 | 是 | 是 | 否 |
| 默认 | 是 | 是 | 否 | 否 |
| `private` | ==是== | ==否== | ==否== | ==否== |

`private` 是限制最严格的。想放宽到"子类也能访问"用 [[protected保护]]，想放宽到"同包可见"用 [[default默认]]，完全公开用 [[public公开]]。

---

## 五、小结

> [!abstract] 核心要点
> 1. `private` 是==最严格==的修饰符，只能在当前类内部访问。
> 2. 它是 [[封装的意义与作用]] 的基石：字段私有化，通过 [[Getter读]] / [[Setter写]] 受控暴露。
> 3. 典型场景：==封装字段、隐藏内部方法、私有构造方法（工具类/单例）==。
> 4. 误区：==private 方法不能被重写==；private 字段不被子类继承，只能间接访问。
> 5. 设计原则：==成员默认用 private，需要时再逐步放宽==，不要一开始就 public。
