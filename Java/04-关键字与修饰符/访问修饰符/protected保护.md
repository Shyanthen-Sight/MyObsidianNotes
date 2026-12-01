# protected 保护

> 关联笔记：[[protected关键字]]、[[访问修饰符有哪些]]、[[java中的权限修饰符]]、[[public公开]]、[[private私有]]、[[default默认]]、[[继承]]

## 一句话解释

==`protected` 是"给子类开的绿色通道"==——==被它修饰的成员，同包的类都能访问，不同包的子类也能访问==。

它介于 `public` 和 `private` 之间：==既不让无关的外部代码随便碰，又给继承它的子类留了使用的余地==。这个"专门照顾子类"的特性，让 `protected` 成为继承体系里最常用的修饰符。四种修饰符的整体对比见 [[访问修饰符有哪些]]，关键字本身的更多用法见 [[protected关键字]]。

---

## 一、可见范围

| 访问位置 | 是否可访问 |
| -------- | --------- |
| 同一个类中 | 可以 |
| 同一个包中其他类 | 可以 |
| 不同包的子类 | ==可以== |
| 不同包的非子类 | 不可以 |

和 [[default默认]] 相比，`protected` 只多了一格——==不同包的子类可以访问==；和 [[public公开]] 相比，它少了一格——不同包的无关类访问不了。

> [!note] 名字里的"保护"
> "保护"的含义是：==这个成员是给"自己人"（同包）和"后代"（子类）用的==，防止被包外的无关代码随意触碰。它体现了继承关系中"父类愿意把一部分内部交给子类打理"的设计意图。

---

## 二、代码演示：同包随意，跨包看子类

### 1. 同包内：和默认一样宽松

```java
// 文件：com/animal/Animal.java
package com.animal;

public class Animal {
    protected String name = "动物";

    protected void eat() {
        System.out.println("吃东西");
    }
}
```

同包的其他类可以直接访问：

```java
package com.animal;

public class Test {
    public static void main(String[] args) {
        Animal a = new Animal();
        System.out.println(a.name);      // 合法：同包
        a.eat();                         // 合法：同包
    }
}
```

### 2. 跨包的子类：可以访问

```java
// 文件：com/zoo/Dog.java
package com.zoo;

import com.animal.Animal;

public class Dog extends Animal {
    public void demo() {
        System.out.println(name);        // 合法：跨包子类访问 protected 字段
        eat();                           // 合法：跨包子类访问 protected 方法
    }
}
```

==这就是 protected 存在的意义==：即使 `Animal` 和 `Dog` 不在同一个包，`Dog` 作为子类依然能用到父类的受保护成员。

### 3. 跨包的非子类：不能访问

```java
package com.zoo;

import com.animal.Animal;

public class Stranger {
    public static void main(String[] args) {
        Animal a = new Animal();
        // System.out.println(a.name);   // 编译错误：不同包且非子类
        // a.eat();                      // 编译错误
    }
}
```

---

## 三、易错点：跨包子类访问的隐藏规则

这是 `protected` 最容易踩的坑，必须单独拎出来讲。

跨包子类访问 `protected` 成员时，==只能通过"子类类型或其子类型"的引用来访问，不能通过"父类类型"的引用==。

```java
package com.zoo;

import com.animal.Animal;

public class Dog extends Animal {
    public void demo() {
        System.out.println(name);        // 合法
        this.eat();                      // 合法：通过 this（子类类型）

        Dog d = new Dog();
        d.eat();                         // 合法：引用类型是 Dog（子类）

        // Animal a = new Animal();
        // a.eat();                      // 编译错误！
        // 原因：a 的引用类型是 Animal（父类），且在另一个包
    }
}
```

为什么会这样？==规则的本意是防止子类借着"继承"的名义，去随意摆弄别的父类对象==。如果允许 `Animal a` 调用，那么子类就能操作任何 `Animal` 实例的受保护成员，等于绕过了包边界。`this` 或子类类型的引用则限定了"只能操作自己家族的对象"。

> [!warning] 记忆口诀
> 跨包子类访问 protected：=="通过自己（子类）可以，通过父类引用不行"==。同包则没有这个限制，怎么写都行。

---

## 四、典型使用场景

### 1. 给子类留的"半成品"字段

父类把核心数据设为 `protected`，让子类能直接使用：

```java
public abstract class Shape {
    protected String color;              // 子类可以直接用
    protected double area;

    public abstract double calculateArea();
}

public class Circle extends Shape {
    public Circle(String color) {
        this.color = color;              // 子类访问 protected 字段
    }

    @Override
    public double calculateArea() {
        return area;
    }
}
```

### 2. 模板方法中的钩子

父类中定义算法骨架，把某些步骤声明为 `protected` 供子类覆写或调用：

```java
public abstract class HttpServlet {
    protected void doGet() { }           // 交给子类实现
    protected void doPost() { }          // 交给子类实现

    public final void service() {        // 固定流程，不对外暴露细节
        doGet();
        doPost();
    }
}
```

==`protected` 保证这些方法只对子类开放，外部调用者碰不到==。

### 3. 继承案例中的字段

在 [[继承]] 的员工案例里，父类字段用 `protected` 修饰，就是为了让子类直接访问：

```java
public class Employee {
    protected String name;
    protected double baseSalary;         // 子类可直接读写
}
```

---

## 五、常见误区

### 1. protected 修饰类吗

==`protected` 不能修饰顶层类==，只能修饰成员（字段、方法、构造方法）和内部类。顶层类只能用 `public` 或默认（不写）。

```java
protected class Foo { }                  // 错误：顶层类不能用 protected
```

### 2. protected 与 private 的选择

| 需求 | 该用什么 |
| ---- | ------- |
| 只想自己类用 | `private` |
| 想让子类也能用 | `protected` |
| 想让同包任何类用 | 默认 或 `protected` |
| 想让所有人用 | `public` |

==优先用 `private`，只有确实需要子类访问时才升级为 `protected`==，避免暴露过多内部。

### 3. 与其他修饰符对比

| 修饰符 | 同类 | 同包 | 不同包子类 | 不同包无关类 |
| ------ | ---- | ---- | --------- | ---------- |
| `public` | 是 | 是 | 是 | 是 |
| `protected` | 是 | 是 | ==是（有限制）== | 否 |
| 默认 | 是 | 是 | 否 | 否 |
| `private` | 是 | 否 | 否 | 否 |

完整的权限矩阵见 [[java中的权限修饰符]]。

---

## 六、小结

> [!abstract] 核心要点
> 1. `protected` = ==同包任意类 + 跨包子类==可访问，跨包无关类不可访问。
> 2. 它是继承体系里的常用修饰符，体现"父类把部分内部交给子类打理"。
> 3. **最大易错点**：跨包子类只能通过==子类类型/this==访问，不能通过父类引用访问。
> 4. 典型场景：==给子类留的字段、模板方法的钩子、父类共享数据==。
> 5. 不能修饰顶层类；能用 `private` 时就别轻易放宽到 `protected`。
