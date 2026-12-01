# Java 机考复习提纲（12月2日线上机房考试）

> 生成依据：学习通《Java程序设计》12 份作业全卷 + Obsidian Java 笔记交叉分析
> ⚠️ **最高优先级：`07-异常与断言` 作业还没做（截止 12-06），这是最新章节，明天考试大概率重点考！** 见第 3 节完整预演。

---

## 0. 出题风格分析（陈艺老师）

| 维度 | 规律 |
|---|---|
| 题型 | 单选 + 填空 + 判断 + 简答/编程题 |
| 概念题套路 | **抠字眼**：Java 8/9 版本分界、修饰符细节、"必须/可以/只能"绝对化表述 |
| 填空题套路 | 考关键字（`implements`/`extends`/`super`/`throw`/`throws`）和隐式修饰符（`public static final`） |
| 编程题评分 | 按得分点给分：①程序结构正确 ②使用指定 API/类 ③逻辑正确 ④输出一致 ⑤自主编写（见批语） |
| 编程题套路 | **类图 → 多类继承/接口实现 → 主类输出指定文本**；接口+抽象类+回调大综合 |
| 章节分布 | 类与对象 → 子类与继承 → 接口 → 异常与断言（最新） |

---

## 1. ⭐⭐⭐ 异常与断言（作业10 完整预演，25 题）

### 1.1 异常体系（必考）

```
Object
 └── Throwable
      ├── Error          ← 严重错误，不捕获（OutOfMemoryError）
      └── Exception
           ├── RuntimeException（非受检/运行时异常）
           │    ├── NullPointerException、ArithmeticException
           │    ├── ArrayIndexOutOfBoundsException
           │    ├── IllegalArgumentException、NumberFormatException
           │    └── ClassCastException
           └── 其他受检异常（编译器强制 try-catch 或 throws）
                ├── IOException、FileNotFoundException
                └── ClassNotFoundException ← 注意：是受检异常，不是 RuntimeException！
```

- **顶级根类是 `Throwable`**（不是 Object、不是 Exception）⭐
- 受检异常（必检）：`IOException`；非受检：`NullPointerException` 及一切 RuntimeException
- **`ClassNotFoundException` 不属于 RuntimeException**（典型陷阱选项）

### 1.2 try-catch-finally 五条铁律

1. finally **通常都会执行**——即使 try/catch 里有 `return`，finally 也在 return 前执行
2. **`System.exit(0)` 会跳过 finally**（唯一例外，判断/单选高频）
3. 多个 catch：**子类异常在前，父类异常在后**（否则编译错误）
4. `try` 后可以**只有 finally 没有 catch**（try-finally 合法）
5. 一个 try 可以跟多个 catch

### 1.3 throw vs throws（填空必考）

| 关键字 | 位置 | 作用 |
|---|---|---|
| `throws` | **方法签名**上 | 声明方法**可能抛出**的异常类型（可多个，逗号隔开） |
| `throw` | **方法体内** | 手动抛出一个**具体的异常对象** |

- 重写规则：子类重写方法声明的异常范围**不能大于**父类方法（判断：对）
- 自定义异常：继承 `Exception`（受检）或 `RuntimeException`（非受检），用 **`super`** 调用父类构造器

### 1.4 断言 assert（必考 3~4 分）

```java
assert 条件;                      // 简单形式
assert 条件 : "错误信息";          // 带详细信息形式（正确语法就是冒号）⭐
```

- **默认禁用**，需 JVM 参数 `-ea`（enableassertions）显式启用
- 条件为 false 时抛出 **`AssertionError`**（是 Error 的子类，不是 Exception）
- 使用规范：适合检查**内部不变量**；**不应该**用于校验 public 方法参数（用异常）；表达式**不应有副作用**（如 i++）

### 1.5 作业10 判断题预答（共5道）

| 题目 | 答案 |
|---|---|
| Error 和 Exception 都是 Throwable 子类，程序通常应捕获 Error | **错**（Error 不捕获） |
| try 中有 return，finally 不会执行 | **错**（会执行，先于 return） |
| 一个 try 可以跟多个 catch | **对** |
| 重写时子类声明的异常范围不能大于父类 | **对** |
| try 后必须跟 catch，不能只有 try-finally | **错** |

### 1.6 作业10 四道编程题模板（背熟！）

**① divide 除零处理：**
```java
public static int divide(int a, int b) {
    try {
        return a / b;
    } catch (ArithmeticException e) {
        System.out.println("错误：除数不能为0！");
        return 0;
    } finally {
        System.out.println("计算过程结束，资源已清理。");
    }
}
```

**② 自定义异常（考试最爱套路）：**
```java
class InvalidAgeException extends Exception {           // 继承 Exception
    public InvalidAgeException(String message) { super(message); }
}
public static void setAge(int age) throws InvalidAgeException {
    if (age < 0 || age > 150) {
        throw new InvalidAgeException("年龄不合法，必须在0-150之间");  // throw 具体对象
    }
}
// main 里 try-catch 捕获打印 e.getMessage()
```

**③ 多 catch 按子类→父类顺序：**
```java
public static void readFile(String filePath) throws FileNotFoundException, IOException {
    // 方法内模拟 throw new FileNotFoundException(...) / throw new IOException(...)
}
// main: catch (FileNotFoundException e) {…} catch (IOException e) {…}  ← 子类在前
```

**④ 阶乘 + 断言：**
```java
public static long factorial(int n) {
    assert n >= 0 : "n 必须是非负整数，当前传入值为: " + n;
    long r = 1;
    for (int i = 2; i <= n; i++) r *= i;
    return r;
}
// 运行需 java -ea Main 才能看到断言生效
```

---

## 2. ⭐⭐⭐ 接口（作业02 全部细节 + 作业11 大综合）

### 2.1 接口核心规则（选择/判断速答）

| 考点 | 结论 |
|---|---|
| 接口正确声明 | `interface A { void print(); }` —— 抽象方法**不能带方法体**、不能省返回类型 |
| 字段（常量） | 隐式 **`public static final`**，**必须在声明时赋初值**（不能在静态块赋值）❗ |
| 接口中能声明变量吗 | **不能声明实例变量**，只有常量（判断：×） |
| Java 8 新增 | `default` 方法、`static` 方法（都带方法体） |
| Java 9 新增 | `private` 方法（必须有方法体，只能被**本接口内部**调用） |
| "Java 8 后接口能定义非抽象且不加 default 的方法" | **错**（static 方法可以，但说法上不加修饰符的非抽象方法不行——按作业标准答案为 ×） |
| 只声明常量不定义方法 | **可以** |
| 类实现接口 | 用 `implements`，**可以实现多个接口** |
| 接口继承接口 | 用 `extends`，可多继承 |
| 接口能实例化吗 | 不能（但可有接口引用指向实现类对象） |
| 非抽象类实现接口 | **必须重写全部方法**（抽象类可以只实现部分）❗高频 |
| 两个接口有相同签名方法 | **编译错误/实现类必须重写以消除冲突** |
| 接口方法默认修饰符 | `public abstract`（Java 8 前） |

### 2.2 接口设计题模板（作业11 原型：Calculator）

```java
public interface Calculator {
    static int add(int a, int b) { return a + b; }          // 静态方法：接口名.调用
    default int subtract(int a, int b) { return a - b; }    // 默认方法：对象.调用
    private boolean check(int a, int b) { return a >= 0 && b >= 0; }  // Java 9+
    int calculate(int a, int b);                            // 抽象方法：实现类必须重写
}
class MyCalculator implements Calculator {
    @Override public int calculate(int a, int b) { return a * b; }
}
// 调用：Calculator.add(3,5) ｜ mc.subtract(10,4) ｜ mc.calculate(3,5)
```

### 2.3 大综合题套路（支付系统：接口+抽象类+回调+Lambda）

必背四件套：
1. **抽象类模板方法**：`public final boolean templatePay(...)` 固定流程，内部调用 `protected abstract boolean doPay(...)` 让子类填变化点
2. **接口回调**：`PayCallback callback` 的 `onSuccess/onFailure`
3. **匿名内部类 / Lambda**：`new PayCallback(){...}` 或 `(orderId, amount) -> {...}`（接口只有一个抽象方法才能用 Lambda）
4. **静态字段计数**：`protected static int totalCount = 0;` 成功后 `totalCount++`，用 `类名.getTotalCount()` 读

---

## 3. ⭐⭐ 继承与多态（作业03/04/06 判断题全集）

### 3.1 继承判断题速答（作业06 原题）

| 题目 | 答案 |
|---|---|
| 子类继承父类的构造方法 | **错**（构造方法不被继承，只能 super 调用）❗ |
| 使用被隐藏的成员需要 super | 对 |
| 子类构造没写 super，编译器默认有 super() | 对（默认调父类无参构造） |
| 子类继承的方法操作的成员变量一定是继承/隐藏的 | **错** |
| 所有构造方法都是 private → 类不能有子类 | 对 |
| 重写不可把实例方法↔类方法互换 | 对 |
| 子类可以有多个超类 | **错**（类单继承！） |
| 重写/新增的方法能直接操作被隐藏的成员变量 | **错**（要用 super.） |
| 一个超类可以有多个派生类 | 对 |

### 3.2 final 与 abstract（作业04 判断题全集）

| 题目 | 答案 |
|---|---|
| 可以用 final 修饰构造方法 | **错**（构造方法不能被任何修饰） |
| final 和 abstract 同时修饰同一方法 | **错**（矛盾：一个禁改一个必须改） |
| abstract 类中只可以有 abstract 方法 | **错**（可以有普通方法/字段/构造方法） |
| 允许 static 修饰 abstract 方法 | **错** |
| abstract 类可以有非 abstract 方法，但该方法不可以用 final 修饰 | **错**（可以有 final 方法——只要不与 abstract 冲突）❗注意审题 |

- final 类不能被继承；final 方法不能被重写；final 变量不能改值
- 抽象类**不能实例化**，但可以有构造方法（供子类 super 调用）

### 3.3 多态与转型

- **上转型对象**：`父类变量 = new 子类对象()` —— 可以调用**重写的方法**（动态绑定）、继承的成员、隐藏/新增的成员**不能**直接访问
- **下转型**：必须强制 `(子类)父类引用`，安全检查用 `instanceof`
- `instanceof`：判断对象是否属于某类或其子类
- 开闭原则：对扩展开放，对修改关闭 —— 加 `setBottom()` 或静态工厂 `getInstance()`

### 3.4 继承编程题模板（必考：类图→代码）

```java
class People {                                   // 父类：private 字段 + 构造 + get/set
    private String name, gender;
    public People(String name, String gender) {  // 有参构造
        this.name = name; this.gender = gender;
    }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    // ...gender 同理
}
class Student extends People {                   // 子类：super(...) 调父类构造
    private String studentID;
    public Student(String name, String gender, String studentID) {
        super(name, gender);                     // 必须第一行！
        this.studentID = studentID;
    }
    // studentID 的 get/set
}
```

评分点：①private 字段 ②get/set 齐全 ③super 调用父类构造 ④主类输出与示例**一字不差**

---

## 4. ⭐⭐ 类与对象（作业05/07/08/09）

### 4.1 构造方法三坑（判断高频）

1. 构造方法**作用是对象初始化**，不是"给成员变量赋值"（判：错）
2. 构造方法**不能加 `class`、不能加 void/返回类型**（加了就是普通方法）
3. 构造方法**不能被 final/static 修饰**；名字与类名相同、无返回类型

### 4.2 static 三句话

- 静态成员属于**类**，非静态属于**对象**
- **静态上下文只能直接访问静态成员**；实例方法什么都能访问
- static 方法不能访问实例变量 → `non-static variable ... cannot be referenced from a static context`
- 经典应用：**统计对象个数**（作业05原题）：
```java
class Student {
    private String name;
    private static int count = 0;          // 静态字段
    public Student(String name) { this.name = name; count++; }
    public static int getCount() { return count; }   // 静态方法
}
```

### 4.3 封装与组合

- private 字段 → **必须**提供 get/set（setter 里做数据校验）
- 组合（has-a）：一个类把另一个类当字段（如 Address 在 Student 里；PC 组装 CPU/HardDisk；SIM 在手机里）
- **对象的引用和实体**：`s2 = s1` 是引用复制（同一实体）；`s1 = null` 只是断开引用，对象靠 JVM 垃圾回收

### 4.4 UML 箭头（综合题画图）

- 继承：空心三角实线 `△——`（People ← Student）
- 实现：空心三角虚线（Class ⇢ Interface）
- 组合/关联：实线箭头（Student → Address）

---

## 5. ⭐⭐ 字符串与正则（作业00）

### 5.1 String 高频 API（填空）

| 操作 | 写法 |
|---|---|
| String → char[] | `"abc".toCharArray()` |
| char[] → String | `new String(arr)` 或 `String.copyValueOf(arr)` |
| 取字符 | `s.charAt(0)`（返回 char，拼字符串要 `+""`） |
| 截取 | `s.substring(6, 10)`（含头不含尾） |
| 解析整数 | `Integer.parseInt("123")` |
| public static void main 输出格式 | `System.out.printf("%.2f%n", x)` |

### 5.2 正则（作业00 三道编程题全是正则！）

```java
// 方式一：String.matches
id.matches("^\\d{6}(19|20)\\d{2}...$");
// 方式二：Pattern + Matcher（老师要求的评分点！）
Pattern p = Pattern.compile("\\d+\\.\\d+|\\d+");
Matcher m = p.matcher(content);
while (m.find()) System.out.println(m.group());
```

- **提取数值**：`\\d+\\.\\d+|\\d+`（先浮点后整数，顺序不能反）
- **身份证校验**：长度18、前6地区、年19/20、月01-12、日01-31、末尾数字或X
- **split**：`line.split("，")` 按中文逗号分字段，`field.startsWith("订单金额：")` 判前缀
- ⚠️ 批语教训：用 `String.matches` 功能对但**不用 Pattern/Matcher 会被扣分**（老师评分点明确要求）

---

## 6. 高频易错点速查（考前最后过一遍）

| # | 易错点 | 结论 |
|---|---|---|
| 1 | 成员变量 vs 局部变量 | 成员有默认值(0/0.0/false/null)；局部**必须先赋值** |
| 2 | 构造方法加 void | 变普通方法，new 时永远调不到 |
| 3 | 静态方法访问实例变量 | 编译错：先 new 对象 |
| 4 | 成员内部类在 main 里 new | 错！要 `new Outer().new Inner()` 或改 static 内部类 |
| 5 | 局部内部类加 public | 错！不允许访问修饰符 |
| 6 | 一个 .java 文件多个类 | 可以，但 **public 顶级类最多一个**且文件名必须与它同名 |
| 7 | 接口字段在静态块赋值 | 错！声明时必须赋初值 |
| 8 | 抽象类必须含抽象方法 | 错！可以没有 |
| 9 | final+abstract 同修饰方法 | 错！矛盾 |
| 10 | 构造方法被继承 | 错！只能 super 调用 |
| 11 | 类单继承、接口多实现 | 类 extends 一个；implements 多个接口 |
| 12 | catch 顺序 | 子类在前父类在后 |
| 13 | finally 执行时机 | return 前执行；System.exit 跳过 |
| 14 | assert 默认状态 | 默认禁用，`-ea` 启用，失败抛 AssertionError |
| 15 | ClassNotFoundException | 受检异常（不是 RuntimeException） |

---

## 7. 编程题万能答题模板（按老师评分点对齐）

```java
// 1. 结构分：public class 类名 + public static void main(String[] args)
// 2. API 分：题目要求什么就用什么（Pattern/Matcher、抽象类、接口回调）
// 3. 逻辑分：核心算法正确
// 4. 输出分：System.out.println("XXX：" + ...) 与示例一字不差（全角冒号也要一致！）
// 5. 代码块提交：多类时按 ######类名源码######### 分段标注
package q1;                    // 有 package 要求时别漏

public class Application {     // 主类名按题目要求（App/Application/Test）
    public static void main(String[] args) {
        // 按输出示例顺序逐行 println
    }
}
```

**抽象+接口大题套路**（动物模拟器/几何图形/支付系统同源）：
```
抽象类(abstract) 声明 abstract 方法
   ↑ extends
具体子类1/2/3 @Override 实现抽象方法
主类: 父类引用 = new 子类对象()  →  引用.方法()   ← 动态绑定
接口(default/static/private 方法) + implements 实现类
```

---

## 8. 考前 10 分钟速记清单

1. Throwable → Error / Exception；RuntimeException 非受检
2. throws 声明在签名、throw 抛对象在体内；自定义异常继承 Exception + super(message)
3. finally 一定执行（exit 除外）；catch 子类在前；try-finally 可以没 catch
4. assert 默认禁用（-ea）；失败抛 AssertionError；`assert 条件 : "信息"`
5. 接口字段 public static final 必须赋初值；Java 8 default/static、Java 9 private
6. 非抽象类实现接口必须重写全部方法；类单继承接口多实现
7. final 不能修饰构造方法；final≠abstract；抽象类可以有普通方法/构造方法
8. 构造方法不被继承；子类构造第一行 super(...)
9. 静态上下文不能直接访问实例成员；内部类 new 写法三种
10. Pattern.compile → matcher → find/group；正则先匹配浮点 `\\d+\\.\\d+|\\d+`

---

*来源：学习通 12 份作业（含未做的 07-异常与断言 25 题完整预答）× Obsidian Java 笔记（重点参考：OOP基础易错点详解、接口与抽象类的区别）*
