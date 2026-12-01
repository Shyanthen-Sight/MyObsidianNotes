# throws 与 throw

> 关联笔记：[[异常体系]]、[[try-catch-finally]]、[[自定义异常]]、[[重写]]

## 一句话解释

==`throw` 和 `throws` 只差一个字母，作用却完全不同==：==`throw` 是"亲手抛出一个异常对象"，`throws` 是"声明这个方法可能会抛出某些异常"==。

简单记：一个是==动词，真的干这事==；一个是==声明，提前打招呼==。理解它们的分工，是掌握异常传递机制的关键。异常的捕获见 [[try-catch-finally]]，分类见 [[异常体系]]。

---

## 一、核心区别一览

| 维度 | `throw` | `throws` |
| ---- | ------- | -------- |
| 作用 | ==抛出一个异常对象== | ==声明方法可能抛出的异常类型== |
| 位置 | 在==方法体内部== | 在==方法签名（参数列表后）== |
| 后面跟的东西 | ==一个异常对象==（`new XxxException()`） | ==异常类名==（可多个，逗号隔开） |
| 数量 | 一次只能抛一个对象 | 可以声明多个类型 |
| 是否真的执行 | 是，执行到就抛 | 否，只是声明，不抛 |
| 是否强制 | 抛受检异常时方法必须声明 | 声明本身是契约的一部分 |

---

## 二、throw：抛出对象

### 1. 基本语法

```java
throw new 异常类("错误信息");
```

==`throw` 后面跟的是用 `new` 创建出来的异常对象==，而不能是类名。

```java
public void checkAge(int age) {
    if (age < 0) {
        throw new IllegalArgumentException("年龄不能为负数：" + age);
    }
}
```

### 2. 执行效果

`throw` 一旦执行，==当前方法立即终止==，剩下的代码不再执行，异常沿调用栈向上寻找处理它的 `catch`：

```java
public void test() {
    System.out.println("前面");
    throw new RuntimeException("出错了");
    // System.out.println("这行永远到不了");   // 编译错误：不可达代码
}
```

### 3. 抛出的可以是受检或非受检异常

```java
// 抛非受检异常：编译器不管
throw new RuntimeException("运行时异常");

// 抛受检异常：本方法必须用 throws 声明，或用 try-catch 处理
throw new IOException("IO 异常");
```

> [!warning] throw 后面不能跟别的类型
> `throw` 只能抛出 `Throwable` 及其子类的对象。写 `throw "错误";` 或 `throw 123;` 都会编译报错。

---

## 三、throws：声明类型

### 1. 基本语法

```java
修饰符 返回值类型 方法名(参数列表) throws 异常类1, 异常类2 {
    // 方法体
}
```

`throws` 写在==方法签名上、参数列表之后==，可以声明多个异常类型。

```java
public void readFile(String path) throws IOException, ClassNotFoundException {
    // 方法体里可能抛出这两种异常
}
```

### 2. 声明的含义

`throws` 是一种==契约声明==：它告诉调用者"调用本方法可能会碰到这些异常，你要做好准备"。它==本身不会抛出任何东西==，只是把责任传递给调用方。

```java
public void read() throws IOException {
    FileInputStream fis = new FileInputStream("a.txt");   // 可能抛 IOException
}
```

调用这个方法时，编译器会强制你处理：

```java
public void caller() {
    try {
        read();                            // 必须处理，因为 read 声明了 IOException
    } catch (IOException e) {
        e.printStackTrace();
    }
}
```

或者继续用 `throws` 往上抛。

### 3. 什么时候用 throws

- 方法内部抛出了受检异常，但==本方法不知道怎么处理==，就向上声明；
- 作为 API 设计时，==明确告知调用者可能的失败情况==；
- 形成"throws 链"，把异常层层上抛到能处理它的那一层。

---

## 四、throws 链：异常的向上传递

异常会沿着方法调用栈逐层向上抛，直到被某个 `catch` 捕获：

```java
public class ChainDemo {
    // 最底层：真正抛异常的地方
    public static void readFile() throws IOException {
        throw new IOException("文件读取失败");
    }

    // 中间层：不处理，继续往上声明
    public static void loadData() throws IOException {
        readFile();
    }

    // 更上层：还是不处理
    public static void init() throws IOException {
        loadData();
    }

    // 最外层：最终处理
    public static void main(String[] args) {
        try {
            init();
        } catch (IOException e) {
            System.out.println("最终处理：" + e.getMessage());
        }
    }
}
```

调用链是 `main → init → loadData → readFile`，异常则沿相反方向 `readFile → loadData → init → main` 一路向上，==每一层要么 `catch` 处理，要么 `throws` 继续声明==。

> [!note] main 方法也能 throws
> `main` 方法同样可以声明 `throws Exception`，把异常交给 JVM 处理，此时异常会直接打印堆栈并终止程序：
> ```java
> public static void main(String[] args) throws Exception {
>     readFile();
> }
> ```

---

## 五、重写方法时 throws 的限制

这是继承体系中容易踩的坑，也是 [[重写]] 的重要规则之一。

==子类重写父类方法时，声明抛出的异常不能比父类更宽泛==。

### 1. 合法的情况

```java
class Parent {
    public void test() throws IOException { }    // 父类声明 IOException
}

class Child extends Parent {
    @Override
    public void test() throws FileNotFoundException { }  // 合法：子类声明的是父类的子类
}
```

`FileNotFoundException` 是 `IOException` 的子类，范围==更窄==，所以合法。

也可以==完全不声明==：

```java
class Child extends Parent {
    @Override
    public void test() { }                       // 合法：比父类更严格
}
```

### 2. 非法的情况

```java
class Parent {
    public void test() throws IOException { }
}

class Child extends Parent {
    @Override
    public void test() throws Exception { }      // 编译错误！Exception 比 IOException 更宽
}
```

### 3. 为什么要这样限制

假设允许子类抛更宽泛的异常，那么==通过父类引用调用子类对象时==：

```java
Parent p = new Child();
try {
    p.test();                                   // 编译时按父类声明，只需处理 IOException
} catch (IOException e) {
    // ...
}
```

可运行时 `Child.test()` 却可能抛出 `Exception`（父类声明里没有），调用者根本没准备处理，==多态的契约就被打破了==。所以 Java 强制子类==不能扩大异常范围==。

> [!warning] 非受检异常不受此限制
> 重写时抛出的 `RuntimeException` 及其子类不受这个约束，因为编译器本来就不强制处理它们：
> ```java
> @Override
> public void test() throws NullPointerException { }   // 合法，NPE 是非受检
> ```

---

## 六、throw 与 throws 的配合

两者经常一起出现：方法内部用 `throw` 抛出，方法签名用 `throws` 声明。

```java
public void withdraw(double amount) throws InsufficientBalanceException {
    if (amount > balance) {
        throw new InsufficientBalanceException("余额不足");   // throw 抛对象
    }
    balance -= amount;
}
```

- ==`throw new ...`==：在方法体内真正制造并抛出一个异常对象；
- ==`throws ...`==：在方法签名上声明本方法可能抛出这种异常（受检异常时必须声明）。

自定义异常的完整实践见 [[自定义异常]]。

---

## 七、小结

> [!abstract] 核心要点
> 1. `throw` ==在方法体内抛出一个异常对象==；`throws` ==在方法签名上声明可能抛出的异常类型==。
> 2. `throw` 后面跟 `new` 出来的对象，`throws` 后面跟类名（可多个）。
> 3. 受检异常抛出后，本方法必须用 `throws` 声明或 `try-catch` 处理；异常会沿调用栈形成 throws 链向上传递。
> 4. **重写限制**：子类方法抛出的异常==不能比父类更宽泛==（非受检异常除外），否则破坏多态契约。
> 5. 两者常配合：`throw` 负责抛，`throws` 负责声明，捕获处理见 [[try-catch-finally]]。
