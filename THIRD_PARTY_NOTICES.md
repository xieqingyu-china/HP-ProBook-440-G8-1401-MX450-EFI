# 第三方组件说明

本仓库分发 OpenCore EFI 与第三方二进制内核扩展。仓库原创的文档、配置整理和脱敏修改
采用 [GNU General Public License v3.0](LICENSE)。该许可证不覆盖上游组件。

## 视觉标志

合作图右侧使用 HP Inc. 当前官方标志，源文件为
[`docs/assets/hp-logo-2025.svg`](docs/assets/hp-logo-2025.svg)，取自
[Wikimedia Commons: HP logo 2025](https://commons.wikimedia.org/wiki/File:HP_logo_2025.svg)。
该标志由简单几何形状与文字构成，在来源页按公共领域版权标签提供；HP 名称与标志仍受
商标权及其他权利约束。本仓库仅用于说明所测试设备，不表示 HP 对本项目背书或存在官方合作。

## EFI 内核扩展

| 组件 | 版本 | 上游项目 |
| --- | ---: | --- |
| Lilu | 1.7.3 | https://github.com/acidanthera/Lilu |
| AMFIPass | 1.4.1 | https://github.com/dortania/OpenCore-Legacy-Patcher |
| AppleALC | 随 EFI 提供 | https://github.com/acidanthera/AppleALC |
| BlueToolFixup | 2.7.3 | https://github.com/acidanthera/BrcmPatchRAM |
| BrightnessKeys | 1.0.4 | https://github.com/acidanthera/BrightnessKeys |
| ECEnabler | 1.0.6 | https://github.com/1Revenger1/ECEnabler |
| IntelBluetoothFirmware / IntelBTPatcher | 2.5.0 | https://github.com/OpenIntelWireless/IntelBluetoothFirmware |
| NVMeFix | 1.1.4 | https://github.com/acidanthera/NVMeFix |
| RealtekRTL8111 | 2.4.2 | https://github.com/Mieze/RealtekRTL8111 |
| RestrictEvents | 1.1.7 | https://github.com/acidanthera/RestrictEvents |
| Sinetek-rtsx | 9.0.0 | https://github.com/sinetek/sinetek-rtsx |
| VirtualSMC + SMC plugins | 1.3.9 | https://github.com/acidanthera/VirtualSMC |
| USBToolBox / UTBDefault | 1.2.0 / 1.0 | https://github.com/USBToolBox/kext |
| VoodooI2C / VoodooI2CHID | 2.9.1 / 1.0 | https://github.com/VoodooI2C/VoodooI2C |
| VoodooPS2Controller | 2.3.8 | https://github.com/acidanthera/VoodooPS2 |
| WhateverXe | 0.8.3 | https://github.com/b00t0x/WhateverXe |
| XHCI-unsupported | 0.9.2 | 黑苹果社区维护的 USB 注入组件 |
| AirportItlwm | 2.4.0 | https://github.com/OpenIntelWireless/itlwm |

## OpenCore

`OpenCore.efi`、OpenCanopy、OpenRuntime、ResetNvramEntry 等来自
[Acidanthera OpenCorePkg](https://github.com/acidanthera/OpenCorePkg)，遵循其上游许可证。
`HfsPlus.efi` 不属于 Acidanthera 的开源组件；如分发政策不允许再分发，请停止使用并从
公开包中移除。

## NullMoth NVIDIA

下列组件由 [NullMoth NVIDIA for macOS](https://github.com/nullmoth/nvidia-macos-driver)
提供，并安装在 macOS 系统卷，不包含在本 EFI 中：

```text
NVRM.kext
NVAccel.kext
NVRMFB.kext
NVRMAGDC.kext
```

本仓库只记录它们的实测存在状态，不提供其二进制或安装脚本。请遵守 NullMoth 项目及
NVIDIA 固件组件的上游许可证。
