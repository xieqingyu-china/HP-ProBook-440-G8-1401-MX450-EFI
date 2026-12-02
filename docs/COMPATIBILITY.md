# 兼容性与限制

## 机型边界

本 EFI 针对 HP ProBook 440 G8、i5-1135G7、Iris Xe `8086:9A49`、MX450
`10DE:1F97` 的实机组合整理。即便同为 440 G8，不同批次也可能使用不同 BIOS、
屏幕、触控板、无线网卡或存储控制器。

## GPU 支持矩阵

| 能力 | 状态 | 说明 |
| --- | :---: | --- |
| 识别 MX450 PCI 设备 | 通过 | `10DE:1F97` 出现在 1401 系统清单中 |
| 加载 NullMoth kext | 通过 | `NVRM / NVAccel / NVRMFB / NVRMAGDC` |
| 发布 NVIDIA 显示头 | 失败 | `nvrm-display = heads 0x0` |
| 枚举 NVIDIA Metal 设备 | 失败 | 1401：`loaded, no NVIDIA Metal device yet` |
| 内屏由 MX450 输出 | 失败 | 内屏连接 Iris Xe |
| HDMI 由 MX450 输出 | 未成立 | 外屏无画面；现有证据不支持该接口归 MX450 |
| `nvfbigpu=1` 代理显示 | 失败 | 未建立可用帧缓冲 |
| `nmhybrid=1` 混合输出 | 失败 | 已观察到内核崩溃 |
| Intel Iris Xe 显示输出 | 部分可用 | WhateverXe 0.8.3 已加载，1920 × 1080 |
| Intel Xe 完整图形包 | 未确认 | 性能报告认为图形包仍在安装 / 待重启验证 |

## 为什么“kext 已加载”不等于“显卡可用”

macOS 显示链路至少需要三件事同时成立：

```text
PCI 设备被驱动匹配
        ↓
帧缓冲发布可用的显示头
        ↓
加速器向 WindowServer 提供 Metal 设备
```

当前机器卡在第二步。没有显示头时，`NVRMFB` 无法把可扫描输出交给系统，
`NVAccel` 也得不到可用的 NVIDIA 图形设备。四个 kext 显示为 loaded，只能说明
第一阶段成功。

## 无 MUX 笔记本的限制

内屏固定在核显上时，不能通过修改 OpenCore 配置把显示线路切给 MX450。可选路径只有：

1. 使用确实连接 MX450 的外接视频口；
2. 由 NVIDIA 渲染，再把画面复制到核显帧缓冲；
3. BIOS 提供真正可切换的 MUX 并切到独显模式。

本机的现有测试没有证明 HDMI 归 MX450；`nmhybrid` 实验又触发内核崩溃。

## 推荐测试顺序

1. 保持当前稳定配置，升级到最新 NullMoth 3.1；
2. 只启用一个实验图形开关，每次重启只改变一个变量；
3. 先检查 1401 是否出现 NVIDIA Metal，再检查内屏、HDMI；
4. 失败时通过 `1401: Start once without NVIDIA driver` 回退；
5. 使用 1401 的 **Send logs** 保存驱动、内核和崩溃证据。

不要在同一个启动配置里同时启用 `nvfbigpu`、`nmhybrid` 和多个未验证参数。

## 尚未验证

- 其他 BIOS 版本是否改变显示线路或 GPU 初始化；
- Type-C / DisplayPort Alt Mode 是否连接到 MX450；
- 睡眠、唤醒、合盖与外接屏热插拔；
- 电池模式下 GPU 电源状态；
- 触控板完整手势；
- 蓝牙长期稳定性；
- 完整 Intel Xe 图形包安装后的 HDMI 输出；
- `nmhybrid` 的延迟启动修复或其他版本兼容性。
