# Third-Party Software and Corresponding Source

Open DHCP Server 2.01, Windows build 1062
Copyright (C) 2005 Achal Dhir, achaldhir@gmail.com
Official project: https://sourceforge.net/projects/dhcpserver/

The upstream Windows source grants GNU General Public License version 2 or,
at your option, any later version (GPL-2.0-or-later). The program is supplied
WITHOUT ANY WARRANTY, including MERCHANTABILITY or FITNESS FOR A PARTICULAR
PURPOSE. The complete license text extracted from the upstream installer is in
`LICENSE.txt`. Preserve the source copyright/license headers and this notice.
Upstream README says its guidance is also covered by the GNU public license;
the original manual/config/README are retained without edits.

## Source Actually Supplied

`upstream/OpenDHCPServerSourceV2.01.zip` is the original, pinned upstream Windows
V2.01 source bundle, and `source/OpenDHCPServer.cpp` and `.h` are its complete
unmodified contents. This is not a link-only source offer. The embedded binary
version and the published source release identify the same V2.01 build; a
bit-for-bit rebuild of OpenDHCPServer.exe was not performed or claimed.

The upstream manual supplies this Windows build command (not executed here):

```text
g++ -o OpenDHCPServer.exe OpenDHCPServer.cpp -lwsock32 -liphlpapi -lws2_32
```

Run it from the source directory in a matching x86_64 MinGW environment, keeping
the header adjacent. Depending on linker defaults, Windows service APIs may
also require `-ladvapi32`. Upstream publishes no dedicated build/install script
in the DHCP source ZIP. Integration uses the stock binary rather than a local
rebuild. `extract-upstream.py`, `verify-package.py`, the preparation PowerShell
script and `README.md` document/control this package's extraction and layout;
include them with the source distribution as packaging instructions.

## Runtime Libraries

The required, unmodified runtime DLLs are also extracted from the DHCP
installer, not replaced from an arbitrary system PATH:

- `libgcc_s_seh-1.dll` and `libstdc++-6.dll`: GCC 8.1.0, GPLv3 with GCC Runtime
  Library Exception 3.1 (and component notices). Full supplied license files
  are in `licenses/gcc/`, including `COPYING3` and `COPYING.RUNTIME`.
- `libwinpthread-1.dll`: MinGW-w64 winpthreads, with the MIT-style and Lockless
  redistribution terms reproduced verbatim in `licenses/winpthreads/COPYING`.
- MinGW-w64 CRT/header notices, disclaimers and component terms are retained in
  `licenses/mingw-w64/`; do not discard them merely because CRT code is linked
  into an executable rather than a standalone DLL.

All three DLL hashes match the official MinGW-W64 x86_64 GCC 8.1.0
posix/seh rt_v6 rev0 binary release. The exact official source archive
`upstream/src-8.1.0-release-rt_v6-rev0.tar.7z` is physically supplied, not merely
referenced. It contains the patched GCC 8.1.0 tree (including libgcc and
libstdc++), MinGW-w64 tree (including winpthreads), configure/Makefile inputs,
patch logs and other toolchain sources. `upstream/mingw-build-info.txt` supplies
the matching original build/configuration flags. All source archive license
and copyright notices remain inside the original archive.

The original toolchain binary archive and `upstream/toolchain-reference/` are
acquisition evidence, NOT additional installed application dependencies. Do
not redistribute those binaries as part of the app's runtime. Do not ship
`mingwm10.dll`, `InstallService.exe`, `RemoveService.exe` or the upstream installer
as runnable app helpers. Only the four selected files in `engine/` are needed.

## Release Obligations

Use accompanying-source distribution, not a promise that upstream will stay
online. Every binary release containing this engine must include or make
available to its recipients the actual corresponding source archives above,
this notice, all retained licenses and the build/packaging instructions. A
recommended offline layout is the four runtime files plus notices/licenses,
with a sibling source bundle carrying both original source archives and this
packaging directory's instructions. Online binary downloads need equivalent,
clearly identified access to the actual pinned source bytes from the distributor;
do not substitute only a SourceForge link or an unfulfilled written offer.

Keep source recipients' GPL rights intact. Do not add a proprietary EULA that
restricts copying/modifying/reverse-engineering this GPL component. If modifying
it later, retain notices, identify changes/dates, license the derivative as
required and supply its actual corresponding source/build/install material.
The GCC runtime exception is not a waiver of all obligations when distributing
the runtime DLLs themselves. Preserve their licenses and supplied source too.

Separate-process packaging is intended, not linking the engine into the parent
application. Merely placing independent software side by side does not by
itself settle whether a particular integration is a derivative work; review the
final distribution, communication design and license terms before release.
This notice describes the package, not a legal compliance certification.

SHA256s, original HTTPS download URLs and acquisition date are recorded in
`provenance.json`. No source offer in this file depends solely on those URLs.
