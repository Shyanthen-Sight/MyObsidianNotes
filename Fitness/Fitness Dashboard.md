---
type: fitness-dashboard
note: 这是示例假数据仪表盘。装好 FitKit + Dataview 后，用设置里的 "Sync and repair everything" 可重新生成真实版本。
---

# Fitness Dashboard（示例数据 · 2026-12-12 ~ 12-18）

> 本页为手动生成的示例，用于预览 FitKit 数据长什么样。真正启用后由插件自动重建。

## 本周训练概览

| 日期 | 主题 | 动作数 | 备注 |
| --- | --- | --- | --- |
| 2026-12-12 | Push Day | 3 | 卧推起手 50kg |
| 2026-12-13 | Easy Run | 2 | 30 分钟慢跑 + 平板 |
| 2026-12-15 | Upper Balanced | 3 | 卧推加重到 52.5kg |
| 2026-12-16 | Interval Bike | 1 | Tabata 8 组 |
| 2026-12-18 | Push + Squat | 3 | 卧推 55kg 新 PB |

- 训练天数：**5 / 7**（12-14、12-17 休息）
- 本周动作：卧推、推举、俯卧撑、引体向上、杠铃划船、深蹲、跑步、平板支撑、室内单车

## 卧推进步曲线（PB 55kg）

```dataview
TABLE WITHOUT ID
  file.link AS 训练,
  L.weight AS 重量kg,
  L.reps AS 次数
FROM "Fitness/Workouts"
FLATTEN file.lists AS L
WHERE contains(string(L.exercise), "Bench Press") AND L.weight
SORT file.name ASC
```

## 最近训练（Dataview 自动查询）

```dataview
TABLE date AS 日期, name AS 主题, length(file.outlinks) AS 链接数
FROM "Fitness/Workouts"
WHERE type = "workout"
SORT date DESC
LIMIT 10
```

## 动作清单

```dataview
LIST
FROM "Fitness/Exercises"
WHERE type = "exercise"
SORT file.name ASC
```

## 下次计划（next 字段）

```dataview
TABLE WITHOUT ID
  file.link AS 训练,
  exercise AS 动作,
  next AS 计划
FROM "Fitness/Workouts"
FLATTEN file.lists AS item
WHERE item.next
SORT file.name DESC
```
