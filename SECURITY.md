# Security and privacy

This repository contains bootloader software and binary kernel extensions, not ordinary
application source code.

- Test the EFI from removable media first.
- Keep a known-good recovery path.
- Generate your own SMBIOS values before booting the public `config.plist`.
- Do not submit credentials, serial numbers, UUIDs, MAC addresses or network details.
- Treat prebuilt kernel extensions as privileged software and verify their upstream sources.

Security reports should describe the affected file and version without including personal
or machine-identifying information.
