# 在 Setter 里做数据校验

> 关联笔记：[[Setter写]]、[[构造方法]]、[[方法]]、[[private私有]]

## 一句话解释

==数据校验放在 setter 里，就是在「值进入对象的唯一入口」设一道安检==。任何想写进字段的数据都得先过检查：合法才放行，==非法就抛异常或拒绝赋值==。这样对象从出生到销毁，内部数据始终是干净的。==更妙的是，让构造方法也调用同一个校验方法==，就能做到「一处规则，处处生效」，杜绝重复代码。

---

## 一、为什么校验放在 setter

字段被 `private` 藏起来后，==setter 是外界写入的唯一通道==（见 [[Setter写]]）。把校验放在这里，等于把守门人安排在唯一的门上：

- ==集中==：规则只写一次，不用在每个调用点重复判断。
- ==强制==：谁也绕不过去，因为没有别的路能改字段。
- ==及时==：错误在赋值那一刻就暴露，不会等到后面莫名其妙出错。

> [!note] 对比：如果不放在 setter
> 若校验散落在各个调用方（`if (age > 0) stu.setAge(age)`），一旦有人忘了判断，脏数据就溜进来了。==校验的责任必须属于对象自己，而不是它的使用者==。

---

## 二、基本校验写法

### 1. 数值范围校验

最常见的是年龄、分数、金额这类有合法区间的数值：

```java
public void setAge(int age) {
    if (age < 0 || age > 150) {                       // 检查区间
        throw new IllegalArgumentException(           // 不合法就抛异常
                "年龄必须在 0~150 之间，当前：" + age);
    }
    this.age = age;                                    // 合法才赋值
}
```

### 2. 字符串非空校验

对姓名、用户名这类不允许为空的字符串，用 `== null` 和 `isEmpty()` 双重检查：

```java
public void setName(String name) {
    if (name == null || name.trim().isEmpty()) {       // null 或空白都拦下
        throw new IllegalArgumentException("姓名不能为空");
    }
    this.name = name;
}
```

==用 `trim().isEmpty()` 而不是 `isEmpty()`==，可以把 `"   "`（纯空格）也拦住。

### 3. 多个条件组合

```java
public void setEmail(String email) {
    if (email == null || !email.contains("@")) {
        throw new IllegalArgumentException("邮箱格式不合法：" + email);
    }
    this.email = email;
}
```

---

## 三、抛出 IllegalArgumentException

校验失败时，Java 里最常用的是抛 `IllegalArgumentException`（==非法参数异常==）。它是==运行时异常（RuntimeException 的子类）==，不需要在方法签名上声明 `throws`。

```java
throw new IllegalArgumentException("具体的错误信息");
```

为什么要写清楚错误信息？

```java
// 差：信息模糊，排查困难
throw new IllegalArgumentException("参数错误");

// 好：说明是哪个字段、什么规则、实际传了什么
throw new IllegalArgumentException("年龄必须在 0~150 之间，当前：" + age);
```

> [!warning] 别用 return 静默失败
> 下面这种写法看似温柔，实则是坑：
> ```java
> public void setAge(int age) {
>     if (age < 0) return;   // 悄悄忽略，调用方以为设置成功了
>     this.age = age;
> }
> ```
> 调用方拿不到任何反馈，==还以为赋值成功==，问题被掩盖到更难查的地方。除非业务明确要求「忽略非法值」，否则应优先抛异常。

---

## 四、构造方法也要校验：避免重复代码

一个隐蔽的漏洞：==对象可以通过 setter 赋值，也可以通过构造方法初始化==。如果只校验 setter，构造方法这条路就能塞进脏数据。

```java
public class Student {
    private String name;
    private int age;

    // 构造方法直接赋值——绕过了 setter 的校验！
    public Student(String name, int age) {
        this.name = name;   // 没校验
        this.age = age;     // 没校验，可能塞进 -5
    }

    public void setAge(int age) { ...校验... }
}
```

### 正确做法一：构造方法调用 setter

```java
public Student(String name, int age) {
    setName(name);         // 走 setter，复用校验
    setAge(age);           // 走 setter，复用校验
}
```

==这样校验规则只有一份==，两条路都经过它。

### 正确做法二：抽出独立校验方法

如果不想在构造方法里调用可被重写的方法（见下方警告），可以把校验抽成 `private static` 方法：

```java
public class Student {
    private String name;
    private int age;

    public Student(String name, int age) {
        this.name = checkName(name);
        this.age = checkAge(age);
    }

    public void setName(String name) {
        this.name = checkName(name);
    }

    public void setAge(int age) {
        this.age = checkAge(age);
    }

    // 唯一的校验规则，两处共用
    private static int checkAge(int age) {
        if (age < 0 || age > 150) {
            throw new IllegalArgumentException("年龄非法：" + age);
        }
        return age;
    }

    private static String checkName(String name) {
        if (name == null || name.trim().isEmpty()) {
            throw new IllegalArgumentException("姓名不能为空");
        }
        return name;
    }
}
```

> [!warning] 为什么用 private static
> 构造方法里调用实例方法（包括 setter）时，==如果该方法被子类重写，可能调用到子类尚未初始化完成的版本==，导致诡异结果。用 `private static` 方法既不能被重写，又不依赖实例状态，最安全。

---

## 五、校验失败的两种策略

遇到非法数据，有两条路可走，要按场景选择：

| 策略           | 做法                          | 适用场景                    |
| ------------ | --------------------------- | ----------------------- |
| ==抛异常==       | `throw new IllegalArgumentException` | 数据必须合法，错了就该立即中止     |
| ==拒绝赋值（忽略）== | 直接 `return`，保留旧值             | 容错场景，非法输入可忽略、不影响大局 |

### 策略一：抛异常（推荐默认）

```java
public void setAge(int age) {
    if (age < 0 || age > 150) {
        throw new IllegalArgumentException("年龄非法：" + age);
    }
    this.age = age;
}
```

优点：==错误不会被吞掉==，调用方必须面对问题。适合核心业务数据。

### 策略二：拒绝赋值

```java
public void setAge(int age) {
    if (age < 0 || age > 150) {
        return;              // 非法就不改，保留原来的值
    }
    this.age = age;
}
```

优点：==不会因为一次非法输入就中断流程==。适合 UI 输入、配置项这类「错了就当没发生」的宽容场景。缺点是调用方无感知，需谨慎使用。

> [!tip] 还有第三条路：给出默认值
> 有些场景可以把非法值「修正」为合法默认值，如 `age = Math.max(0, age)`。但==这会让错误悄悄消失==，除非业务明确允许，否则不如抛异常清晰。

---

## 六、校验要点清单

1. ==先判断、后赋值==：检查通过才写字段。
2. ==错误信息要具体==：说清字段、规则、实际值。
3. ==null 与空串分开处理==：字符串先判 `null` 再判空。
4. ==构造方法也要校验==：通过调用 setter 或复用校验方法，杜绝绕过。
5. ==校验方法用 private static==：避免构造阶段调用可重写方法。
6. ==默认抛异常，慎用静默忽略==：让错误可见。

---

## 小结

> ==在 setter 里校验，就是把数据规则集中在唯一写入口==。用 `IllegalArgumentException` 明确报错，==错误信息要具体==。最关键的一点：==构造方法必须复用同一套校验==（调用 setter 或抽 `private static` 校验方法），否则脏数据会从后门溜进来。校验失败优先抛异常，静默忽略只适合容错场景。

---

## 关联笔记

- [[Setter写]] —— 校验所在的写入口方法
- [[构造方法]] —— 必须复用校验逻辑，避免绕过检查
- [[方法]] —— 校验方法本质上是普通方法
- [[private私有]] —— 校验方法用 private 隐藏实现细节
