<p align="center">
  <img src="./docs/assets/hp-probook-440g8-studio-collaboration.png" alt="谢清宇工作室与 HP ProBook 440 G8 的 1401 / NullMoth MX450 实机适配展示图" width="100%">
</p>

<h1 align="center">HP ProBook 440 G8 · 1401 / NullMoth MX450 EFI</h1>

<p align="center">
  谢清宇工作室 · 黑苹果实机适配与可复核测试记录
</p>

<p align="center">
  <img alt="macOS 15.8.3" src="https://img.shields.io/badge/macOS-15.8.3-111827?style=for-the-badge&logo=apple&logoColor=white">
  <img alt="OpenCore" src="https://img.shields.io/badge/OpenCore-DBG--109-2563eb?style=for-the-badge">
  <img alt="1401" src="https://img.shields.io/badge/1401-3.0-0ea5e9?style=for-the-badge">
  <img alt="MX450" src="https://img.shields.io/badge/NVIDIA-MX450%2010DE%3A1F97-f59e0b?style=for-the-badge">
  <img alt="GPL 3.0" src="https://img.shields.io/badge/License-GPL--3.0-22c55e?style=for-the-badge">
</p>

> [!IMPORTANT]
> 这不是通用 EFI，也不是“MX450 已完整可用”的成功包。当前实机结果是：
> **macOS 可以启动，内屏由 Intel Iris Xe 输出，NullMoth 四个 kext 可以加载；
> 但 MX450 没有发布显示头，Metal 不可用，HDMI 外屏也不亮。**
> `nmhybrid=1` 已实测触发内核崩溃，因此配置中已移除。

## 项目速览

| 项目 | 当前状态 |
| --- | --- |
| 适配机型 | HP ProBook 440 G8 Notebook PC |
| 处理器 | Intel Core i5-1135G7，Tiger Lake-UP3 |
| 核显 | Intel Iris Xe，`8086:9A49` |
| 独显 | NVIDIA GeForce MX450 2 GB，`10DE:1F97` |
| 内存 | 8 GB DDR4 |
| 系统 | macOS Sequoia 15.8.3 / `24H241` |
| 引导 | OpenCore `DBG-109-2026-11-08` |
| 图形栈 | NullMoth 3.0 + 随 EFI 提供的 WhateverXe 0.8.3 |
| EFI 状态 | 可启动；公开版已脱敏，使用前必须生成自己的 SMBIOS |
| NVIDIA Metal | **不可用**：`loaded, no NVIDIA Metal device yet` |
| 显示输出 | 内屏 1920 × 1080；HDMI 实测无画面 |
| 混合输出 | `nmhybrid=1` 触发内核崩溃，已回退 |
| 验证日期 | 2026-12-02 |

本项目与 HP、NVIDIA、NullMoth Systems 均无隶属或官方合作关系。

<p align="center">
  <img src="./docs/assets/system-topology.svg" alt="ProBook 440 G8 显卡与显示拓扑" width="100%">
</p>

## 先说结论

这台机器属于典型的 **无 MUX、内屏接核显** 笔记本：

```text
内置屏幕 ── Intel Iris Xe（8086:9A49）
HDMI     ── 当前实测也未由 MX450 输出
MX450    ── 驱动模块已加载，但没有显示头，没有活跃 Metal 设备
```

EFI 中已经存在 `nvfb=1 nvaccel=1 nvfbheads=4 nvfbigpu=1`，但没有生成可用的
NVIDIA 代理显示头。Continuation 报告中的 `nvrm-display = heads 0x0` 与 1401 的
“loaded, no NVIDIA Metal device yet”一致。

因此，本仓库保留的是一份**可启动、可继续研究、但 NVIDIA 图形仍不完整**的真实样本，
不是可直接获得 MX450 加速桌面的成品。

## 已核验与未完成

<p align="center">
  <img src="./docs/assets/status-matrix.svg" alt="ProBook 440 G8 macOS 功能状态矩阵" width="100%">
</p>

| 模块 | 状态 | 证据 / 说明 |
| --- | :---: | --- |
| OpenCore 启动 | 可用 | 多份 OpenCore 启动日志成功交接给 `boot.efi` |
| Intel 内屏输出 | 可用 | 1920 × 1080，内屏 `LGD064E` 连接 Iris Xe |
| NullMoth 模块加载 | 可用 | `NVRM`、`NVAccel`、`NVRMFB`、`NVRMAGDC` 均加载 |
| NVIDIA Metal | 不可用 | 1401 报告无 NVIDIA Metal 设备；`heads 0x0` |
| HDMI 外屏 | 不可用 | 接显示器冷启动仍无画面 |
| 混合显卡模式 | 不稳定 | `nmhybrid=1` 触发内核崩溃，已移除 |
| Intel Xe 图形包 | 部分 | WhateverXe kext 可加载，图形包完整性仍需复核 |
| Wi-Fi | 可用 | Intel AX201 `8086:A0F0`，AirportItlwm 2.4.0 |
| 蓝牙 | 可用 | Intel 蓝牙控制器可识别 |
| 音频 | 基本可用 | AppleALC 注入，内置输入 / 输出可识别 |
| 键盘 / 基础输入 | 可用 | PS/2 与 I2C HID 驱动均已配置 |
| 触控板完整手势 | 未充分验证 | 能识别 I2C HID，手势和唤醒行为仍需复测 |
| 指纹 | 不可用 | ELAN 指纹传感器在 1401 扫描中处于禁用项 |
| 睡眠 / 唤醒 | 未充分验证 | 现有报告没有逐项通过记录 |

## EFI 组成

仓库内的 `EFI` 来自实机启动 U 盘，保留了 OpenCore、ACPI、内核扩展、驱动、
主题、工具和当前实验配置。以下四个 NullMoth 系统侧组件**不属于 EFI**：

```text
NVRM.kext
NVAccel.kext
NVRMFB.kext
NVRMAGDC.kext
```

它们由 1401 Mac 应用安装到 macOS 系统卷。只复制本仓库的 EFI，不会自动得到相同的
NullMoth 驱动状态。

### 当前关键启动参数

```text
nvfb=1
nvaccel=1
nvfbheads=4
-nvkmsnosmooth
nvfbigpu=1
gfxrst=4
-nvrmnoflip
amfi_get_out_of_my_way=0x1
amfi=0x80
ipc_control_port_options=0
```

| 参数 | 作用 | 实测结论 |
| --- | --- | --- |
| `nvfb=1` / `nvaccel=1` | 启用 NVIDIA 帧缓冲与加速器 | 模块可加载 |
| `nvfbheads=4` | 声明 4 个显示头 | 未生成有效显示头 |
| `nvfbigpu=1` | 尝试用核显面板作为 NVIDIA 代理头 | 未达到可用 Metal 状态 |
| `gfxrst=4` | 与 WhateverGreen 共存的图形复位提示 | 保留在配置中 |
| `-nvrmnoflip` | 强制走稳定拷贝路径，避免零拷贝撕裂 | 保留在配置中 |
| `nmhybrid` | 完整混合输出实验 | 已移除；曾触发内核崩溃 |

### ACPI 与设备属性

- ACPI 中**没有** `SSDT-Disable_GPU_*`。
- NVIDIA PCI 路径为 `PciRoot(0x0)/Pci(0x6,0x0)/Pci(0x0,0x0)`。
- 该路径只设置了 `acpi-wake-type=1`，**没有** `disable-gpu`。
- 核显路径为 `PciRoot(0x0)/Pci(0x2,0x0)`。

所以“EFI 主动禁用 MX450”这一解释不成立。当前阻塞点是：NVIDIA 驱动已进入系统，
但没有建立能让 WindowServer 使用的显示与加速设备。

<p align="center">
  <img src="./docs/assets/boot-timeline.svg" alt="MX450 驱动启动与回退过程" width="100%">
</p>

## 测试数据

详细测试口径、原始报告和可复现说明见：

- [测试与实机报告](docs/TEST-REPORT.md)
- [兼容性与限制](docs/COMPATIBILITY.md)
- [工作室开源仓库视觉规范](docs/VISUAL-STYLE.md)
- [脱敏后的硬件原始报告](docs/reports/hardware-original.html)
- [脱敏后的性能原始报告](docs/reports/performance-original.html)
- [系统扫描 JSON](docs/reports/system-profile.json)

<p align="center">
  <img src="./docs/assets/measured-metrics.svg" alt="ProBook 440 G8 可见子系统测试指标" width="100%">
</p>

> [!NOTE]
> 图表中的 CPU、内存、SSD 和网络数据来自单次会话中的系统命令与轻量基准，
> 不是标准化跑分。**没有提供 MX450 的 FPS、游戏帧率或 GPU 渲染跑分**，
> 因为该机当前没有 NVIDIA Metal 设备，相关数字不能成立。

## 使用方式

### 1. 先备份

备份当前可启动 EFI、macOS 数据和恢复介质。不要把这一份 EFI 直接覆盖到唯一可启动
的配置上。

### 2. 生成自己的 SMBIOS

公开版的以下字段已经清空或替换为占位符：

```text
PlatformInfo > Generic > SystemSerialNumber
PlatformInfo > Generic > MLB
PlatformInfo > Generic > SystemUUID
PlatformInfo > Generic > ROM
```

当前机型标识保留为 `MacBookPro16,2`。使用 GenSMBIOS 生成自己的序列号、MLB、UUID，
并把 `ROM` 填为 6 字节网卡 MAC，保存后运行 `ocvalidate`。

### 3. 从 U 盘试启动

下载后先在仓库根目录核对 `SHA256SUMS.txt`；任何一个文件校验失败都应停止使用。

先使用 U 盘 EFI 验证启动。确认恢复入口可用后，再迁移到内置盘 EFI：

```text
EFI/
├── BOOT/
│   └── BOOTx64.efi
└── OC/
    ├── ACPI/
    ├── Drivers/
    ├── Kexts/
    ├── Resources/
    ├── Tools/
    ├── OpenCore.efi
    └── config.plist
```

### 4. 安装 NullMoth 系统侧驱动

使用对应版本的 1401 Mac 应用安装 NullMoth，而不是把 `NVRM` 等 kext 手动塞进 EFI。
安装后检查：

```bash
kmutil showloaded | grep -i nullmoth
system_profiler SPDisplaysDataType
```

目标不是只看 kext 是否加载，而是同时在 1401 状态页确认存在 NVIDIA Metal 设备。

## 已知限制

1. **内屏不由 MX450 驱动。** 内屏和目前测试到的 HDMI 都没有归 MX450 管理。
2. **`nvfbigpu=1` 未成功建立代理显示头。** 当前仍是 `heads 0x0`。
3. **`nmhybrid=1` 不稳定。** 已观察到内核崩溃，不应作为默认配置。
4. **WhateverXe 与混合模式存在竞争条件。** 需要完整图形包并逐项验证，不能把
   “kext 已加载”视为外屏已可用。
5. **存储型号两份报告不一致。** 系统扫描记录 `CL1-3D256-Q11`，性能报告写
   `SSDPEKNW512G8H`；因此本文不把 SSD 型号当作已验证事实。
6. **单次性能数据波动明显。** CPU 温度和负载在不同采集时间有差异，图表只反映采样时刻。

## 恢复入口

EFI 中已保留：

| 启动项 | 用途 |
| --- | --- |
| `1401: Start once without NVIDIA driver` | 仅本次跳过 NVIDIA 驱动 |
| `1401: Remove NVIDIA driver` | 下一次启动移除驱动并恢复安装前设置 |

若启用实验图形功能后黑屏或冻结，先在 OpenCore 菜单使用恢复入口，不要继续重复实验参数。

## 数据来源与边界

配置事实来自 U 盘中的 `EFI/OC/config.plist` 和 `NullMoth/system-profile.json`；
系统状态来自 2026-12-02 的实机报告。上游支持边界参考：

- [1401](https://github.com/nullmoth/1401)
- [NullMoth NVIDIA 驱动](https://github.com/nullmoth/nvidia-macos-driver)
- [显卡支持表](https://github.com/nullmoth/nvidia-macos-driver/blob/main/docs/CARD-SUPPORT.md)
- [混合显卡说明](https://github.com/nullmoth/nvidia-macos-driver/blob/main/docs/HYBRID-LAPTOPS.md)

## 隐私脱敏

公开版已清除或替换：

- 主机名、局域网 IP、有线与蓝牙 MAC；
- SMBIOS 序列号、MLB、硬件 UUID 和 ROM；
- U 盘中的个人目录、回收站、Spotlight 与卷元数据；
- 原始 OpenCore 启动日志和自动备份配置。

提交问题时不要上传未脱敏的 EFI、ioreg、系统报告或 Wi-Fi 配置。

## 许可证与署名

仓库原创的文档、配置整理、机型适配和视觉资产采用
[GNU General Public License v3.0](LICENSE)。OpenCore 与各内核扩展遵循各自上游许可证，
见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。

机型适配、测试记录、文档与视觉资产由 **谢清宇工作室** 整理。项目成果经过谢清宇与
AI 助手持续讨论、逐轮实测和反复修订形成。

## 免责声明

黑苹果配置存在无法启动、数据丢失、系统不稳定和硬件兼容性风险。请先备份并保留可恢复
的启动介质。作者不保证本配置适用于其他 ProBook 440 G8，也不对使用造成的直接或间接
损失承担责任。
