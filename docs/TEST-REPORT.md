# HP ProBook 440 G8 实机测试报告

采集日期：2026-12-02  
系统：macOS 15.8.3（`24H241`）  
设备：HP ProBook 440 G8 Notebook PC  
图形栈：NullMoth 3.0；1401 3.0

## 1. 测试结论

这台机器可以启动 macOS，Iris Xe 负责内屏输出，NullMoth 的四个系统侧扩展能够加载。
但 MX450 没有发布显示头，macOS 也没有获得可用的 NVIDIA Metal 设备。

```text
OpenCore              通过
Intel Iris Xe 内屏    通过
NullMoth kext 加载    通过
NVIDIA 显示头         失败（heads 0x0）
NVIDIA Metal          失败
HDMI 外接显示         失败
nmhybrid 混合输出     失败（内核崩溃）
```

因此不能把当前状态描述为“MX450 加速已正常工作”，也不能用该状态下的系统流畅度代表
MX450 的图形性能。

## 2. 硬件识别

| 组件 | 识别结果 |
| --- | --- |
| 主板 / 机型 | HP ProBook 440 G8 Notebook PC，Tiger Lake-LP |
| BIOS | UEFI，`T70 Ver. 01.25.01` |
| CPU | Intel Core i5-1135G7，Tiger Lake-UP3，4 核 |
| 核显 | Intel Iris Xe Graphics，`8086:9A49` |
| 独显 | NVIDIA GeForce MX450 2 GB，`10DE:1F97` |
| NVIDIA 路径 | `\_SB.PC00.PEG0.PEGP` |
| 内屏 | `LGD064E`，连接 Intel Iris Xe，1920 × 1080 |
| 无线 | Intel Wi-Fi 6 AX201，`8086:A0F0` |
| 有线 | Realtek PCIe GbE，`10EC:8168` |
| 蓝牙 | Intel Bluetooth，`8087:0026` |
| 音频 | Intel Smart Sound + Realtek `10EC:0236` |
| 指纹 | ELAN WBF Fingerprint Sensor，`04F3:0C5E`，未启用 |

## 3. 启动实验时间线

| 阶段 | Boot-Args 变化 | 结果 |
| --- | --- | --- |
| 基线 | `nvfb=1 nvaccel=1 nvfbheads=4` | 可启动，NullMoth 模块加载，没有 Metal |
| 代理面板 | 增加 `nvfbigpu=1` | 仍无 Metal，MX450 显示头为 `0x0` |
| 完整混合模式 | 增加 `nmhybrid=1` | 发生内核崩溃 |
| 回退启动 | `nmhybrid=1 -nvoff` | 可恢复进入系统 |
| 当前稳定状态 | 仅保留 `nvfbigpu=1`，移除 `nmhybrid` | 系统稳定，但 NVIDIA Metal 仍不可用 |

当前 `config.plist` 保留 `nvfbigpu=1`、`gfxrst=4` 和 `-nvrmnoflip`，但不再包含
`nmhybrid` 或 `-nvoff`。

## 4. 性能采样

以下数据来自 2026-12-02 的单次实机会话。它们用于描述系统可见子系统，不是标准化跑分。

| 项目 | 采样值 | 说明 |
| --- | ---: | --- |
| 系统负载 1 / 5 / 15 分钟 | 4.35 / 10.3 / 14.8 | 性能报告采样时刻 |
| 内存空闲 | 74% | 8 GB，Swap 0 MB |
| 内存连续吞吐 | 32.9 GB/s | 一次读写测试 |
| CPU 温度 | 68°C | 采样时刻，非持续满载温度 |
| SSD 顺序读取 | 1457 MB/s | 1 GB 文件测试 |
| SSD 顺序写入 | 953 MB/s | 1 GB 文件测试 |
| Wi-Fi 平均延迟 | 17.6 ms | 3 次 ping，0% 丢包 |
| 电池循环 | 375 次 | 系统标记“建议维修” |
| 满充容量 | 2895 mAh | 电池已明显老化 |
| MX450 FPS / GPU 跑分 | 未测 | 没有 NVIDIA Metal 设备，无法得到有效结果 |

存储型号在两份现有报告中不一致：

- Windows 扫描：`CL1-3D256-Q11 NVMe SSD M.2`；
- macOS 性能报告：`Intel SSDPEKNW512G8H`。

因此在确认实物盘之前，本仓库不把 SSD 型号列为已验证结论。

## 5. 稳定性

现有报告记录：

- 14:47 左右一次内核崩溃，时间与 `nmhybrid=1` 实验重叠；
- 多次 `shutdown_stall`，说明驱动卸载或关机阶段的 GPU 状态切换仍需观察；
- 回退到当前配置后，报告记录的一段 36 分钟运行没有新增崩溃。

这些记录不足以证明长期稳定，也不能排除后续休眠唤醒或高负载下的问题。

## 6. 可复现检查

在 macOS 中执行：

```bash
sw_vers
system_profiler SPHardwareDataType
system_profiler SPDisplaysDataType
sysctl -n machdep.cpu.brand_string
sysctl vm.loadavg
vm_stat
kmutil showloaded | grep -i nullmoth
```

判断原则：

1. 四个 NullMoth kext 加载，只能证明驱动代码已进入系统；
2. 必须同时看到 NVIDIA Metal 设备，才能认为图形加速路径成立；
3. 内屏或外屏是否由 NVIDIA 输出，需要单独检查显示头和实际点亮结果；
4. HDMI 测试必须在关机前接好线并冷启动，避免把热插拔失败误判成完全无输出。

## 7. 报告修正

现有性能报告同时写了“MX450 负责渲染”和“Metal 未启用”，两者不能同时成立。
结合 1401 状态、`heads 0x0` 与系统显示报告，本仓库采用后者：

> NullMoth 4 个 kext 已加载；MX450 没有发布可用显示头；macOS 没有 NVIDIA Metal
> 设备；HDMI 未出画面。

原始报告保留在 `docs/reports/`，仅做了主机名、IP 和 MAC 地址脱敏。其推测性结论应
以本报告和配置事实为准。

## 8. 数据文件

- `docs/reports/hardware-original.html`：脱敏后的硬件诊断报告；
- `docs/reports/performance-original.html`：脱敏后的性能报告；
- `docs/reports/system-profile.json`：1401 生成的硬件与 EFI 清单；
- `docs/assets/measured-metrics.svg`：性能采样可视化；
- `docs/assets/boot-timeline.svg`：驱动实验流程。
