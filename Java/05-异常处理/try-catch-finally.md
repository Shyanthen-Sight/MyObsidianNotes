# try-catch-finally

> 关联笔记：[[异常体系]]、[[throws与throw]]、[[自定义异常]]

## 一句话解释

==`try-catch-finally` 是 Java 捕获并处理异常的标准结构==：==`try` 里放可能出错的代码，`catch` 里写出错后怎么办，`finally` 里放无论成败都要执行的收尾工作==。

它是你面对受检异常时最常用的武器。理解它的==执行流程==和几个反直觉的坑（尤其 `finally` 与 `return` 的博弈），是写出可靠代码的关键。异常的分类见 [[异常体系]]，声明抛出见 [[throws与throw]]。

---

## 一、基本语法与执行流程

```java
try {
    // 可能抛出异常的代码
} catch (异常类型 变量名) {
    // 捕获到该异常后的处理
} finally {
    // 无论是否异常，都会执行
}
```

三段各自的职责：

| 块 | 作用 | 是否必须 |
| -- | ---- | ------- |
| `try` | 包裹可能出错的代码 | 必须，不能单独存在 |
| `catch` | 捕获并处理特定异常 | 可有 0 个到多个 |
| `finally` | 收尾清理，必定执行 | 可省略 |

### 执行流程

1. 先执行 `try` 里的代码；
2. 如果==没有异常==：跳过所有 `catch`，执行 `finally`；
3. 如果==抛出异常==：立即跳出 `try`，寻找匹配的 `catch`；
4. 找到匹配的 `catch` 执行处理，然后执行 `finally`；
5. 没有匹配的 `catch`，异常继续向外抛，但 `finally` ==依然会先执行==。

```java
public class Demo {
    public static void main(String[] args) {
        try {
            int a = 10 / 0;               // 抛出 ArithmeticException
            System.out.println("这行不会执行");
        } catch (ArithmeticException e) {
            System.out.println("捕获到除零异常");
        } finally {
            System.out.println("finally 必定执行");
        }
        System.out.println("程序继续往下走");
    }
}
```

输出：
```
捕获到除零异常
finally 必定执行
程序继续往下走
```

> [!note] catch 之后程序不会中断
> 异常被 `catch` 处理后，程序会==从整个 try-catch 结构之后继续往下执行==，不会像未捕获那样终止。这正是"处理"的意义。

---

## 二、多重 catch：子类在前，父类在后

一个 `try` 可以配多个 `catch`，但不写顺序会踩大坑：

```java
try {
    // 可能抛出多种异常的代码
} catch (Exception e) {                    // 错误示范：父类放前面
    // ...
} catch (NullPointerException e) {
    // 编译错误：这个 catch 永远到不了
}
```

==编译器直接报错==，因为 `Exception` 是所有异常的父类，它把所有异常都"吃掉"了，后面的子类 `catch` 永远匹配不到，成了死代码。

正确写法是==子类在前，父类在后==：

```java
try {
    String s = null;
    System.out.println(s.length());        // NullPointerException
} catch (NullPointerException e) {         // 具体异常在前
    System.out.println("空指针：" + e.getMessage());
} catch (RuntimeException e) {             // 较宽泛的在后
    System.out.println("运行时异常：" + e.getMessage());
} catch (Exception e) {                    // 最宽泛的放最后
    System.out.println("其他异常");
}
```

> [!warning] 从 Java 7 起可以合并 catch
> 如果多个异常的处理逻辑完全相同，可以用 `|` 合并，让代码更简洁：
> ```java
> } catch (IOException | SQLException e) {
>     System.out.println("IO 或数据库出错：" + e.getMessage());
> }
> ```
> 注意：用 `|` 并列的类型之间==不能有父子继承关系==。

---

## 三、finally：一定会执行吗

`finally` 的语义是==无论 try 中是正常结束还是异常结束，它都会执行==。这使它成为释放资源的理想位置。

```java
FileInputStream fis = null;
try {
    fis = new FileInputStream("a.txt");
    // 读文件...
} catch (IOException e) {
    e.printStackTrace();
} finally {
    if (fis != null) {
        try {
            fis.close();                   // 关流操作放 finally，保证执行
        } catch (IOException e) {
            e.printStackTrace();
        }
    }
}
```

无论读文件成功还是失败，`close()` 都会被调用，避免资源泄漏。

### 唯一的例外：System.exit

==如果 `try` 或 `catch` 中调用了 `System.exit(0)`，`finally` 不会执行==，因为 JVM 直接退出了：

```java
try {
    System.out.println("try");
    System.exit(0);                        // JVM 直接终止
} finally {
    System.out.println("这行不会打印");
}
```

> [!tip] 还有几种 finally 不执行的情况
> - JVM 崩溃或操作系统强制终止进程；
> - `try` 所在线程被暴力 `stop()`（已废弃）；
> - 执行 `finally` 之前机器断电。
> 但这些都属于极端情况，日常编码只需记住 `System.exit` 这个主要例外。

---

## 四、finally 与 return 的博弈（重点大坑）

这是 `finally` 最反直觉、也最容易被面试官追问的地方。

### 1. finally 会覆盖 try/catch 中的 return

先看一个惊人的例子：

```java
public static int test() {
    try {
        return 1;                          // 先把返回值 1 存起来
    } finally {
        return 2;                          // finally 的 return 直接覆盖，最终返回 2
    }
}
// 调用 test() 得到的是 2，不是 1！
```

==`finally` 里的 `return` 会"吞掉" `try` 里的返回结果==，最终返回 `finally` 中的值。

### 2. 为什么这么设计

执行流程是这样的：

1. `try` 遇到 `return 1`，==先把 1 保存到一个临时位置==，并不立即返回；
2. 转去执行 `finally`；
3. `finally` 里又遇到 `return 2`，==用 2 覆盖了临时位置==；
4. 方法最终返回 2。

### 3. 不改返回值，但改引用指向的内容

如果 `finally` 只修改变量本身，而不 `return`，情况又不一样：

```java
public static int test() {
    int x = 1;
    try {
        return x;                          // 已存下 x 的值 1
    } finally {
        x = 2;                             // 改了 x，但存下的仍是 1
    }
}
// 返回 1
```

==基本类型时，改变变量不影响已保存的返回值==。但换成一个对象：

```java
public static StringBuilder test() {
    StringBuilder sb = new StringBuilder("a");
    try {
        return sb;                         // 存下的是引用
    } finally {
        sb.append("b");                    // 通过引用改了对象内容
    }
}
// 返回 "ab"
```

因为==存下的是引用，引用指向的对象被修改了==，所以结果受影响。

> [!warning] 铁律：禁止在 finally 里写 return
> `finally` 里绝不能出现 `return`、`break`、`continue` 这类改变控制流的语句。它们会：
> - ==吞掉 try/catch 中的正常返回值==；
> - ==吞掉原本要抛出的异常==（异常被 finally 的 return 覆盖，永远传不出去）。
> `finally` 只应做清理工作，不做控制流跳转。

---

## 五、try-with-resources：更优雅的资源管理

传统的 `finally` 关流代码冗长且容易漏写。Java 7 引入了 `try-with-resources`，==自动关闭实现了 `AutoCloseable` 接口的资源==。

传统写法：

```java
FileInputStream fis = null;
try {
    fis = new FileInputStream("a.txt");
    fis.read();
} catch (IOException e) {
    e.printStackTrace();
} finally {
    if (fis != null) {
        try { fis.close(); } catch (IOException e) { }
    }
}
```

用 try-with-resources 改写：

```java
try (FileInputStream fis = new FileInputStream("a.txt")) {
    fis.read();                            // 用完自动关闭，无需 finally
} catch (IOException e) {
    e.printStackTrace();
}
```

==`try` 后面括号里声明的资源，无论正常结束还是异常，都会被自动关闭==。原理是编译器帮你生成了 `finally` 中的 `close()` 调用。

要点：

1. 资源类型必须实现 `AutoCloseable` 或 `Closeable` 接口；
2. 可以同时声明多个资源，用分号隔开，==关闭顺序与声明顺序相反==；
3. 如果 `close()` 自身抛异常，会被==抑制（suppressed）==并附加到主异常上，可用 `e.getSuppressed()` 查看。

```java
try (FileInputStream in = new FileInputStream("in.txt");
     FileOutputStream out = new FileOutputStream("out.txt")) {
    // 两个资源都会自动关闭，out 先关，in 后关
}
```

---

## 六、嵌套 try

异常处理有时需要嵌套，内外层各管各的异常：

```java
try {
    try {
        int a = 10 / 0;
    } catch (ArithmeticException e) {
        System.out.println("内层处理除零：" + e.getMessage());
    }
    // 内层处理完，外层继续执行
    String s = null;
    s.length();
} catch (NullPointerException e) {
    System.out.println("外层处理空指针：" + e.getMessage());
} finally {
    System.out.println("外层 finally");
}
```

执行逻辑：内层异常被内层 `catch` 消化，不会传到外层；外层异常则由外层处理。==异常总是先找最近的匹配 catch==，找不到才逐层向外抛。

> [!note] 嵌套要克制
> 过深的嵌套会让代码难以阅读。能用 try-with-resources 替代的，就别手写嵌套的 `finally` 关流。

---

## 七、小结

> [!abstract] 核心要点
> 1. `try` 放可能出错的代码，`catch` 处理异常，`finally` 做必定执行的收尾。
> 2. 多重 `catch` 必须==子类在前、父类在后==，否则编译报错。
> 3. `finally` 一定执行，==唯一常见例外是 `System.exit()`==。
> 4. **最大坑**：`finally` 里的 `return` 会==吞掉 try/catch 的返回值和异常==，严禁使用。
> 5. 管理资源优先用==try-with-resources==，自动关闭，代码更简洁安全。
> 6. 嵌套 try 中异常先找最近的 catch；异常分类详见 [[异常体系]]。
