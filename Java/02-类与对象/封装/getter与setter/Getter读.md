# Getter：受控地读取对象状态

> 关联笔记：[[private私有]]、[[public公开]]、[[方法]]、[[成员变量]]、[[Setter写]]

## 一句话解释

==getter 是专门用来「读」字段的公开方法==。字段被 `private` 藏起来之后，外界想看它的值，就得通过 getter 这个窗口。==它只返回值、不改动对象==，是封装里「读」这一侧的守门人。名字一般写作 `getXxx()`；==如果是 boolean 类型，习惯写成 `isXxx()`==。

```java
private String name;          // 字段藏起来

public String getName() {     // getter：对外开窗
    return name;              // 只读，不改
}
```

---

## 一、为什么读取也要走方法

既然只是「看一下值」，为什么不把字段设为 `public` 让大家直接读？因为走方法能带来三个直接读字段给不了的好处。

1. ==保持封装==：字段仍是 `private`，内部实现可随时更换。
2. ==可做计算 / 加工==：返回的不一定是字段原值，可以加工后再给。
3. ==可做只读控制==：某些字段只给看不给改，不提供 setter 即可。

```java
public class User {
    private String firstName;
    private String lastName;

    // 返回的不是某个字段，而是加工后的结果
    public String getFullName() {
        return firstName + " " + lastName;
    }
}
```

> [!note] getter 不一定要「一对一」
> 一个字段可以没有 getter（纯内部用），也可以有多个基于它计算出的 getter（如 `getAge()` 由 `birthDate` 算出）。==getter 表达的是「外界能读到什么信息」，不是「字段长什么样」==。

---

## 二、命名规范：getXxx 与 isXxx

getter 的命名是 JavaBean 的约定，工具（如 Jackson、Spring）会按这个约定自动识别属性。

### 1. getXxx：普通类型

==规则：`get` + 首字母大写的字段名==。

```java
private String name;    -> public String getName()
private int age;        -> public int getAge()
private double balance; -> public double getBalance()
```

注意是 `getName` 不是 `getname`，==`get` 后面的首字母必须大写==。

### 2. isXxx：boolean 专属

==对于 `boolean` 字段，推荐用 `is` 代替 `get`==，读起来更像一句英语陈述。

```java
private boolean active;      -> public boolean isActive()
private boolean vip;         -> public boolean isVip()
private boolean deleted;     -> public boolean isDeleted()
```

对比一下语感：

```java
if (user.isVip()) { ... }       // 读起来：如果用户是VIP
if (user.getVip()) { ... }      // 能运行，但语感生硬
```

| 字段类型    | 推荐前缀     | 示例                  |
| ------- | -------- | ------------------- |
| 普通引用/数值 | `get`    | `getName()`、`getAge()` |
| `boolean` | `is`     | `isActive()`          |
| 包装类 Boolean | `get`（建议） | `getActive()`         |

> [!warning] Boolean 包装类慎用 is
> `boolean`（基本类型）用 `isXxx` 没问题，但 `Boolean`（包装类）用 `isXxx` 时，某些序列化框架（如老版本 Jackson）识别会出问题，==统一用 `getXxx` 更稳妥==。

---

## 三、只读访问：getter 的本质

==getter 的核心契约是「不改变对象状态」==。它读的是当前值，不该在里面偷偷改字段、也不该产生副作用。

```java
public int getCount() {
    count++;              // 错误示范：读操作却改了状态
    return count;
}
```

这样的 getter 是「陷阱」：调用方以为只是读一下，结果对象被改了，==极难排查==。

> [!tip] 判断标准
> 一个方法如果名字以 `get`/`is` 开头，就==应该让人放心地随便调==——多次调用结果一致、没有任何副作用。这是调用方的基本预期。

---

## 四、返回引用的风险：可变对象逃逸

这是 getter 最容易被忽视、也最危险的一个坑。看下面的例子：

```java
import java.util.ArrayList;
import java.util.List;

public class Student {
    private List<String> courses = new ArrayList<>();

    public List<String> getCourses() {
        return courses;        // 危险！把内部对象的引用直接交出去了
    }
}
```

调用方拿到引用后可以为所欲为：

```java
Student stu = new Student();
stu.getCourses().add("玩游戏");      // 绕过所有规则，直接改内部数据
stu.getCourses().clear();            // 内部状态被清空，类自己都不知道
```

==这就是「可变对象逃逸」==：把内部可变对象的引用返回出去，等于把门拆了，封装形同虚设。

### 解决方案：返回副本（防御性拷贝）

```java
public List<String> getCourses() {
    return new ArrayList<>(courses);   // 返回一个新列表（副本）
}
```

这样调用方改的是副本，==动不到真正的内部数据==。

对于数组也一样：

```java
private int[] scores;

public int[] getScores() {
    return scores.clone();             // 返回数组的副本
}
```

| 返回方式         | 安全性      | 说明                          |
| ------------ | -------- | --------------------------- |
| 直接返回内部引用    | ==危险==   | 调用方可随意修改内部状态               |
| 返回副本 / clone | ==安全==   | 调用方拿到的是拷贝，改不到原件           |
| 返回不可变视图     | 安全       | 如 `Collections.unmodifiableList` |
| 字段本身不可变     | 安全       | 如 `String`、`Integer`，无此问题   |

> [!note] 为什么 String 不用返回副本
> `String`、`Integer` 等是==不可变对象（immutable）==，本身就没法被改，返回它们的引用完全安全。这个坑只针对 `List`、`Map`、数组、`Date` 这类==可变对象==。

---

## 五、getter 里适合做什么

除了「直接返回字段」，getter 里还可以放这些合理逻辑：

```java
public class Order {
    private double total;
    private double discount;

    // ① 加工计算
    public double getFinalPrice() {
        return total - discount;
    }

    // ② 懒加载：第一次读时才创建
    private List<Item> items;
    public List<Item> getItems() {
        if (items == null) {
            items = loadFromDb();      // 用到时才查库
        }
        return new ArrayList<>(items); // 顺便做防御性拷贝
    }

    // ③ 统一格式
    public String getFormattedTotal() {
        return String.format("%.2f 元", total);
    }
}
```

> [!warning] 别在 getter 里做太重的事
> getter 会被框架、日志、调试器频繁调用。如果在里面查数据库、发网络请求，==性能会悄悄恶化==。重操作应该放到明确命名的方法（如 `loadItems()`）里。

---

## 六、常见误区对照

| 误区                    | 正确做法                             |
| --------------------- | -------------------------------- |
| `getname()` 小写开头         | `getName()`，get 后首字母大写              |
| boolean 用 `getVip()`      | 优先 `isVip()`                      |
| getter 里偷偷改字段           | getter 只读，不改状态                     |
| 直接返回 List / 数组的引用      | 返回副本或不可变视图                        |
| 每个字段都无脑配 getter       | 只暴露外界真正需要的信息                     |

---

## 小结

> ==getter 是字段的「只读窗口」==：普通类型用 `getXxx()`，boolean 用 `isXxx()`；它只返回信息、不改变状态。最大的坑是==返回可变对象引用导致「逃逸」==，记得返回副本。与之配对的是负责「写」的 [[Setter写]]，两者一起构成封装的完整出入口。

---

## 关联笔记

- [[private私有]] —— getter 存在的前提：字段被私有化
- [[public公开]] —— getter 用 public 暴露给外界
- [[方法]] —— getter 本质就是一个普通方法
- [[成员变量]] —— getter 读取的对象
- [[Setter写]] —— 封装的另一半，负责受控写入
