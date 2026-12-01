# Java File 类

> 关联笔记：[[字节流]]、[[字符流]]、[[异常体系]]、[[String]]

## 一句话解释

**==File 类是"文件/目录路径"的抽象==，它代表的是==一条路径，而不是文件里的内容==。用 File 可以查文件存不存在、多大、什么时候改的、能不能删，但==不能读写文件内容==——读写要靠流（见 [[字节流]]）。**

```java
File f = new File("D:/test/hello.txt");   // 这行代码不会创建文件！只是把路径包成对象
```

---

## 一、File 是路径的抽象，不是内容

`new File("...")` 只是在内存里==创建了一个"路径对象"==，磁盘上一个字节都不会变。它更像一张"地址条"，指向（可能存在的）文件或目录：

- 指向一个文件 → `isFile()` 返回 true。
- 指向一个目录 → `isDirectory()` 返回 true。
- 路径根本不存在 → 都返回 false，也不会报错。

```java
File f = new File("D:/not_exist.txt");
System.out.println(f.exists());     // false，不异常，就这么安静
```

> [!note] 文件还是目录，由磁盘决定
> ==同一个 File 对象代表什么，取决于这条路径在磁盘上到底是文件还是文件夹==，而不是你写代码时的意图。

---

## 二、常用方法速查

```java
File f = new File("D:/test/hello.txt");

// 判断类
f.exists();            // 路径是否存在
f.isFile();            // 是文件吗
f.isDirectory();       // 是目录吗
f.canRead(); f.canWrite();  // 权限

// 信息类
f.getName();           // 文件名：hello.txt
f.getAbsolutePath();   // 绝对路径
f.length();            // 字节数（目录没有意义）
f.lastModified();      // 最后修改时间（毫秒时间戳）

// 操作类
f.createNewFile();     // 创建空文件（父目录不存在会 IOException）
f.mkdir();             // 创建单级目录
f.mkdirs();            // 创建多级目录（推荐用这个）
f.delete();            // 删除文件或==空目录==
f.renameTo(new File("..."));  // 重命名/移动
```

> [!warning] delete 删不掉非空目录
> ==`delete()` 只能删文件或空目录==，目录里还有内容时返回 false 且不会报错。删整棵目录树要自己写递归（见第五节）。

目录列出方法：

```java
File dir = new File("D:/test");
String[] names = dir.list();       // 返回文件名数组
File[] files = dir.listFiles();    // 返回 File 对象数组（更常用）
```

---

## 三、相对路径 vs 绝对路径

```java
File abs = new File("D:/test/hello.txt");     // 绝对路径：从盘符开始
File rel = new File("hello.txt");             // 相对路径：相对于"当前工作目录"
```

- ==绝对路径==：完整、无歧义，但代码换台电脑就失效。
- ==相对路径==：`hello.txt` 的起点是==运行程序时所在的工作目录==（IDEA 里默认是项目根目录）。

```java
System.out.println(new File("hello.txt").getAbsolutePath());
// 打印出来就知道当前工作目录到底是哪
```

> [!tip] 项目内资源用相对路径
> 代码里引用项目文件时推荐==相对路径或基于类路径的资源==，这样项目移动、换电脑都不受影响。绝对路径只适合配置文件等外部输入。

---

## 四、路径分隔符

Windows 用 `\`，Linux/Mac 用 `/`。==在 Java 字符串里 `\` 要写成 `\\`==（转义），所以==推荐统一用正斜杠 `/`==——Windows 的 Java 也认它：

```java
new File("D:\\test\\a.txt");   // 合法，但容易写错
new File("D:/test/a.txt");     // 推荐，跨平台安全
File.separator                 // 或用常量，自动适配系统
```

---

## 五、递归遍历目录实战

`listFiles()` 只列一层，想遍历整棵目录树就得==递归==：

```java
public static void listAll(File dir, int level) {
    File[] files = dir.listFiles();
    if (files == null) return;              // 目录不可访问时 listFiles 可能返回 null

    for (File f : files) {
        for (int i = 0; i < level; i++) System.out.print("  ");  // 缩进表示层级
        System.out.println(f.getName());

        if (f.isDirectory()) {
            listAll(f, level + 1);          // 是目录就递归下钻
        }
    }
}

public static void main(String[] args) {
    listAll(new File("D:/test"), 0);
}
```

递归思路：==先处理当前层，遇到目录就把"下一层"交给同一个方法==。删除目录树也是同样套路——先把每个子项删掉，最后 `delete()` 自己。

---

## 六、File 的局限：只能看，不能读写

File 提供的都是==元数据操作==（存在、大小、删除……）。想读写文件内容，File 无能为力：

- 读内容 → `FileInputStream` / `FileReader`（见 [[字节流]]、[[字符流]]）。
- 写内容 → `FileOutputStream` / `FileWriter`。

这就是为什么 IO 流自成一章：==File 负责"找到文件"，流负责"搬运数据"==，两者配合使用。

---

## 小结

> [!abstract] 本篇要点
> 1. ==File 是路径的抽象，不是内容==；`new File()` 不会创建任何磁盘文件。
> 2. 高频方法：`exists / isFile / isDirectory / createNewFile / mkdirs / delete / listFiles`。
> 3. ==`delete()` 删不了非空目录==，删整棵树要递归。
> 4. 推荐==相对路径 + 正斜杠 `/`==，跨平台且不易写错。
> 5. File 只能"管理"文件，==读写内容必须交给流==。

---

## 关联笔记

- [[字节流]] —— 用 File 定位文件后读写二进制内容
- [[字符流]] —— 读写文本内容
- [[异常体系]] —— createNewFile 等方法抛出的 IOException
- [[String]] —— 路径本质是字符串
