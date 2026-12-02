# 参与与提交数据

欢迎补充 ProBook 440 G8 的可复现测试，但不要上传以下内容：

- 原始 SMBIOS 序列号、MLB、硬件 UUID 或 ROM；
- Wi-Fi / 蓝牙 MAC、局域网 IP、SSID 或密码；
- Apple ID、iCloud、Windows 授权信息；
- 完整未脱敏的 `ioreg`、系统诊断包或个人日志。

提交问题时应同时说明：

1. 具体机型、CPU、核显、独显及 PCI ID；
2. macOS 构建号、OpenCore 版本、NullMoth 版本；
3. 是否接外屏、接口类型及开机时是否已连接；
4. 使用的 boot-args 和实验开关；
5. 脱敏后的启动日志与 1401 状态截图。

只证明 `kext` 已加载不够；还需分别说明显示头、Metal 设备、外屏和稳定性状态。
