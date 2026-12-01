# Setter：受控地写入对象状态

> 关联笔记：[[private私有]]、[[public公开]]、[[this关键字]]、[[方法]]、[[Getter读]]

## 一句话解释

==setter 是专门用来「写」字段的公开方法==，它接住外界传来的新值，==在真正赋值前做检查、加工或联动==，是封装里「写」这一侧的守门人。名字一般写作 `setXxx()`。如果说 getter 是「只读窗口」，==setter 就是「带安检的入口」==——值能不能进、怎么进，由类自己说了算。

```java
private int age;              // 字段藏起来

public void setAge(int age) { // setter：受控写入
    if (age >= 0 && age <= 150) {
        this.age = age;       // 通过检查才赋值
    }
}
```

---

## 一、setter 的命名与基本写法

==规则：`set` + 首字母大写的字段名，无返回值（`void`），接收一个与字段类型相同的参数==。

```java
private String name;              -> public void setName(String name)
private int age;                  -> public void setAge(int age)
private boolean active;           -> public void setActive(boolean active)
```

注意几点：

- ==`set` 后首字母大写==：`setName` 不是 `setname`。
- ==参数名常与字段同名==，用 `this.字段` 区分（见 [[this关键字]]）。
- ==返回值通常是 `void`==；想要链式调用时返回 `this`（见第四节）。

```java
public void setName(String name) {
    this.name = name;    // this.name 是字段，name 是参数
}
```

---

## 二、为什么需要 setter，而不是 public 字段

「直接 `public` 字段赋值」看起来更省事，但 setter 提供的是==三个 public 字段永远给不了的能力==。

### 1. 校验：挡住非法值

```java
public void setAge(int age) {
    if (age < 0 || age > 150) {
        throw new IllegalArgumentException("年龄非法：" + age);
    }
    this.age = age;
}
```

字段一旦 `public`，`stu.age = -1` 谁也拦不住。setter 把校验集中在==唯一入口==。

### 2. 联动：赋值时同步更新其他状态

```java
public void setScore(int score) {
    this.score = score;
    // 分数一变，等级跟着变——这种联动只有 setter 能做
    this.level = score >= 90 ? "A" : score >= 60 ? "B" : "C";
}
```

### 3. 掌控时机：知道「值被改了」

==setter 被调用的那一刻，类有机会做日志、通知、缓存失效等副作用==：

```java
public void setPassword(String password) {
    this.passwordHash = hash(password);   // 存哈希而不是明文
    this.passwordChangedAt = System.currentTimeMillis();
}
```

> [!note] setter 是「 setter 」，不是「赋值器」
> 它表面上是赋值，实质上是==一个带业务语义的操作==。好的 setter 应该读起来像一句话：`setScore(95)` 意味着「把分数设为 95 并同步等级」。

---

## 三、setter  vs  public 字段 对照

| 维度      | `public` 字段          | setter                    |
| ------- | ------------------- | ------------------------- |
| 校验非法值  | ==做不到==             | 可以做                      |
| 联动其他字段 | 做不到                 | 可以做                      |
| 后期改动   | 影响所有调用方            | ==只改类内部==               |
| 只读控制   | 做不到（能写就能读）        | 不提供 setter 即只读           |
| 使用成本   | 简单，直接 `=`           | 多写几个字母                    |

==多写几个字母，换来的是对整个类状态的控制权==，这笔交易几乎总是划算的。

---

## 四、链式调用：return this

普通 setter 返回 `void`。如果想让多个 setter 连着写，可以让它==返回当前对象 `this`==：

```java
public class User {
    private String name;
    private int age;
    private String email;

    public User setName(String name) {
        this.name = name;
        return this;              // 返回当前对象
    }

    public User setAge(int age) {
        this.age = age;
        return this;
    }

    public User setEmail(String email) {
        this.email = email;
        return this;
    }
}
```

调用时就能串成一条链：

```java
User user = new User()
        .setName("小明")
        .setAge(18)
        .setEmail("ming@example.com");
```

==每次 `setXxx()` 返回的还是那个对象本身，所以可以接着调下一个方法==。这种模式常见于「Builder 风格」的配置代码。

> [!warning] 链式 setter 的争议
> JavaBean 规范里 setter 应当是 `void`，一些框架（如某些序列化工具）==依赖标准的 `void setXxx` 签名==，返回 `this` 可能导致识别异常。所以==链式 setter 更适合自己写的配置类/Builder，实体类（POJO）仍推荐标准 `void`==。

---

## 五、何时该省略 setter（不可变对象）

==不是所有字段都该有 setter==。如果一个对象创建后就不该被改变，就==不要提供 setter==——这正是「不可变对象」的核心。

```java
public final class Person {
    private final String name;    // final：引用不可再指向别处
    private final int birthYear;

    public Person(String name, int birthYear) {
        this.name = name;
        this.birthYear = birthYear;
    }

    public String getName() { return name; }      // 只有 getter
    public int getBirthYear() { return birthYear; }
    // 没有任何 setter——创建后就无法修改
}
```

不可变对象的好处：

1. ==线程安全==：状态不会被改，天然无需加锁。
2. ==可安全共享==：随便传给谁都不用担心被改坏。
3. ==无副作用==：作为 Map 的 key、缓存的键都稳定可靠。

> [!tip] 判断要不要 setter
> 问自己：「这个字段在对象生命周期里真的需要被改吗？」==如果不需要，就别提供 setter==。少一个入口，就少一份被误用的可能。像 `id`、`createdAt`（创建时间）这类字段通常就该是只读的。

---

## 六、常见误区

| 误区                        | 正确认知                          |
| ------------------------- | ----------------------------- |
| 每个字段都必须配 setter         | 不该被改的字段（如 id）不提供 setter       |
| setter 就是简单 `this.x = x` | 可以在里面校验、联动、加工                 |
| 链式 setter 到处都能用           | 实体类推荐标准 `void`，链式用于配置/Builder |
| setter 里赋值就完事             | 校验失败时要决定「抛异常」还是「拒绝赋值」      |

关于「校验失败怎么办」这个更深入的话题，见 [[在Setter里面做数据检验]]。

---

## 小结

> ==setter 是字段的「带安检写入口」==：命名 `setXxx()`（`this.` 区分同名字段），比 `public` 字段多出校验、联动、掌控时机三大能力。想要链式调用就 `return this`（但实体类慎用）。==最关键的一条：不该被改的字段，干脆别写 setter==——不可变对象天然更安全。

---

## 关联笔记

- [[private私有]] —— setter 存在的前提：字段被私有化
- [[public公开]] —— setter 用 public 暴露写入入口
- [[this关键字]] —— `this.字段` 区分字段与同名参数
- [[方法]] —— setter 本质是一个普通方法
- [[Getter读]] —— 封装的另一半，负责受控读取
