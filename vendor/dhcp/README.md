# Open DHCP Server 2.01, Windows x64

Unmodified upstream engine, Windows build 1062, acquired 2026-12-08. No custom
DHCP implementation or patched binary. **Not sufficient by itself for a strict
"no responses to unknown MACs" requirement:** it can send those clients NAKs.
Do not enable it until the parent controller resolves that requirement.

## Contents and Verification

- `engine/`: only `OpenDHCPServer.exe` and its three required AMD64 DLLs;
  1,795,738 bytes total. No live INI, leases, or install helpers are staged here.
- `LICENSE.txt`: verbatim GPLv2 text from the installer; source grants v2 or later.
- `licenses/`: verbatim GCC, MinGW-w64 and winpthreads notices, including the
  GCC Runtime Library Exception. Keep these with redistributed binaries.
- `source/`: the two unmodified files in upstream's V2.01 Windows source ZIP.
- `upstream/`: original archives, original sample INI, README, manual, and
  compiler build information. The sample INI is NOT an integration default.
- `kit-*.ini.template`: wrapper inputs, never runnable defaults. The wrapper
  must render and validate all tokens before placing `OpenDHCPServer.ini`.
- `provenance.json`: exact versions, URLs, byte counts and SHA256 pins.

From the repository root, using Python 3.11+ and PowerShell:

```powershell
./scripts/prepare-dhcp-engine.ps1 -VerifyOnly
./scripts/prepare-dhcp-engine.ps1
```

Default preparation is offline, verifies archives before extraction, restores
selected installer payloads and DHCP source, then verifies all pinned files,
AMD64 PE imports, source identity and rejection of a corrupted installer. It
never runs an upstream executable or touches SCM, firewall, adapters or IPs.
`-Python` selects an existing interpreter. `-DownloadMissing` is explicit opt-in
to HTTPS downloads of missing, pinned archives; mismatches (including HTML
mirror responses) are rejected, not silently accepted or re-pinned. It does not
repair missing runtime license files: restore those from this vendor package.

The acquisition used existing electron-builder 7za only to inspect MinGW
archives. DHCP's Spoon installer is decoded by `extract-upstream.py` with Python
stdlib LZMA and an exact archive hash, bounded file-table entries and output
sizes. No extractor dependency or global installation is required. This is
packaging code, not a DHCP engine. The Spoon footer/file table and LZMA streams
were inspected; [spoondec](https://github.com/Bioruebe/spoondec) corroborates the
format. No spoondec code or executable is redistributed here.

## Provenance

Official project: <https://sourceforge.net/projects/dhcpserver/>. Its
[regular release directory](https://sourceforge.net/projects/dhcpserver/files/Open%20DHCP%20Server%20%28Regular%29/)
lists V2.01 as the stable release, dated 2025-05-07. Do not use a mutable
`latest/download` URL, the Linux 1.84 release, or the unrelated dhcpserver.de.

| Upstream archive | SHA256 |
| --- | --- |
| OpenDHCPServerInstaller64bitV2.01.exe | `0311903a337821df13c85b73c32ede3dcc3a4699eaa3db058e0c5ada10660064` |
| OpenDHCPServerSourceV2.01.zip | `7bd0bad8e08b1b75f75286c6f4b0f786fd6e407242d1de603e1d5225d0724389` |
| src-8.1.0-release-rt_v6-rev0.tar.7z | `edceeb13b3de254c559132e7951968611dad77b83b2e801037c9d20b40cd60ca` |
| x86_64-8.1.0-release-posix-seh-rt_v6-rev0.7z | `853970527b5de4a55ec8ca4d3fd732c00ae1c69974cc930c82604396d43e79f8` |

SourceForge publishes the first two hashes on their download pages. The last
two are locally observed pins from official HTTPS downloads, not claimed
publisher signatures. The DHCP executable is unsigned (Authenticode NotSigned).
Hashes establish the approved bytes, not a security audit or malware guarantee.

The executable contains `Open DHCP Server Version 2.01 Windows Build 1062` and
`GCC: (x86_64-posix-seh-rev0, Built by MinGW-W64 project) 8.1.0`. Its required
`libgcc_s_seh-1.dll`, `libstdc++-6.dll` and transitive `libwinpthread-1.dll` match
the official MinGW binary archive byte for byte. PE import inspection found
only these and Windows system DLLs, no delay imports. The installer's unrelated
32-bit `mingwm10.dll`, installer/uninstaller helpers and shortcuts are excluded
from `engine/`. `upstream/toolchain-reference/` is acquisition-only evidence;
do not copy it, the full toolchain binary archive, or the installer into the
installed runtime.

## Controller Contract

Findings below are from the pinned Windows source, not assumptions based on
Linux flags or outdated examples. Paths/line numbers refer to `source/`.

### Service and Paths

- Internal SCM name: **`OpenDHCPServer`**; stock display name: `Open DHCP Server`
  (`OpenDHCPServer.cpp:47`). SCM can give the owned service display name
  `ERGoSIGHT Kit DHCP` without patching its internal name.
- No arguments dispatches to SCM. `-i` installs **AUTO_START as LocalSystem and
  immediately starts** the service (`installService`, line 476). Its raw image
  path is not quoted. Do not use it for controlled installation. The parent
  should register a quoted absolute path through SCM with its intended startup
  policy/account, only after writing protected configuration and guards.
- `-u` stops and deletes that fixed service name. `-v` stops any service with
  that name and runs the engine in foreground, not a version query. Neither is
  ownership-aware. Do not use either before owned-path conflict checks.
- There are no Windows alternate INI/log/state path switches or safe version
  flag. In particular `-i <file>` INSTALLS, it does not select a config. README
  references to `-l` do not match this source's Windows argument dispatch.
- Keep the filename `OpenDHCPServer.exe`. `GetModuleFileName` derives sibling
  `OpenDHCPServer.ini`, binary `OpenDHCPServer.state`, `.htm`, `.url`, `.tmp`,
  and optional `.png`; logs go in `log/OpenDHCPServerYYYYMMDD.log` (lines
  4506-4519). Working directory cannot redirect them. `.htm` can be written even
  with HTTP disabled. Create the `log` subdirectory; logs have no retention cap.
- Proposed `%ProgramData%/ERGoSIGHT/kit-network/engine` fits this layout. ACL the
  EXE, all DLLs, config, state, directories and service against unprivileged
  replacement, junction/path substitution and config edits. The service account
  needs write access to state/log/status files, not user write access to code.
  Source uses ANSI/MAX_PATH APIs; use a short, representable absolute path.
- Conflict-detect the internal name, canonical owned executable path, running
  processes and UDP 67 before any install/start/stop/delete. Fail rather than
  adopting or stopping another OpenDHCPServer installation. Named process
  events also limit instances; this is not a safely renameable multi-kit engine.

### Binding and Options

`[LISTEN_ON]` takes bare IPv4 addresses, one per line, not adapter names, GUIDs,
`IP=...`, CIDR or hostnames. Use exactly the kit NIC's configured static IPv4.
The engine selects only adapters with `DhcpEnabled == false` and binds UDP 67
to the selected address (`init`, `getInterfaces`, lines 4637, 4720, 5141).

**Missing, empty or all-invalid LISTEN_ON falls back to all static interfaces.**
A valid specified address that is absent does not fall back. Bad entries only
warn and are ignored. An unrendered template token is therefore NOT fail-closed.
The wrapper must reject absent/empty/invalid/extra listen entries and verify the
address belongs uniquely to the selected, connected physical NIC. No wildcard,
loopback, DHCP-assigned address, VPN/Wi-Fi/virtual adapter or ambiguous address
mapping. Engine binds an IP, not a persistent NIC identity. Firewall rules must
also scope program, interface and UDP ports; do not add a global UDP-67 allow.
No port 53 or DNS service is needed despite generic upstream README advice.

To disable the HTTP lease UI, use exactly:

```ini
[HTTP_INTERFACE]
HTTPServer=0.0.0.0
```

This is a source-confirmed disable-by-invalid-address convention: `isIP()`
rejects INADDR_ANY and clears `httpConn.loaded`, so no TCP socket is created
(lines 3955, 4756-4827). It logs an expected invalid-address warning. Omitting
the section/key ENABLES localhost:6789. `HTTPServer=127.0.0.1:0` also disables
via an invalid-port check; there is no `HTTPServer=no` boolean setting. Do not
confuse 0.0.0.0 here with a wildcard bind. Verify no TCP listener in a lab before
shipping; this convention has not been runtime-tested here.

Omit `Router` / numeric option `3` and `DomainServer` / numeric option `6` from
GLOBAL_OPTIONS, every RANGE_SET and every static client. `addOptions()` defaults
server ID, lease and subnet mask, not Router/DNS (lines 1879-2013); the old
default-Router code is commented out. Generate only approved options. Do not
inherit upstream sample config. Also omit routes (33/121/249), domain/search
options, PXE and replication settings unless explicitly designed/approved.

### Paired MACs Only: Limitations

Preferred smallest configuration: no `[RANGE_SET]` or `DHCPRange` entries;
global subnet mask and finite lease time, with one reservation per paired Pi:

```ini
[aa:bb:cc:dd:ee:ff]
IP=192.168.50.10
```

The wrapper chooses the actual subnet and unique reserved addresses, excluding
host/network/broadcast addresses. An unknown DISCOVER has no static match and
no dynamic pool, so gets no OFFER. Static reservations bypass range filters and
range subnet checks (`resad`/`chkaddr`, lines 1267, 1495); validate ALL reservations
against pairing and the kit subnet. State is a binary, build-dependent database,
not JSON/text; preserve only trusted state and reconcile it when pairing changes.

If dynamic leases are needed, use exact six-byte start=end ranges on **every**
RANGE_SET, with no unfiltered fallback range or unrelated static client:

```ini
[RANGE_SET]
DHCPRange=192.168.50.10-192.168.50.20
FilterMacRange=aa:bb:cc:dd:ee:ff-aa:bb:cc:dd:ee:ff
FilterMacRange=aa:bb:cc:dd:ee:01-aa:bb:cc:dd:ee:01
```

`checkRange()` requires a matching MAC-filtered range for an unknown dynamic
client (line 1174). Multiple exact MAC filters are alternatives (OR); class and
subnet filters add separate selection conditions, not authentication. Documented
capacity is 32 per type per RANGE_SET, but conservatively cap at 31: the loader
uses `i <= MAX_RANGE_FILTERS`, which can inspect index 32 on an additional insert
after a full array (line 3272). Invalid filters are ignored and an entirely
invalid list becomes an unrestricted range. Reject bad/empty lists before start.
No OUI-prefix allowlists, shortened MACs or vendor-class-only pairing.

**Neither approach means "no packets to unknown MACs".** `sdmess()`'s
DHCPREQUEST branches (lines 1706-1758) choose NAK when there is no valid lease,
including an unknown MAC with no server identifier, or a server identifier
matching this interface. A request naming another server is ignored. The filter
is an allocation filter, not a top-level receive allowlist. MAC/chaddr fields
are spoofable; they do not authenticate a Pi or validate the Ethernet source.

If strict silence is mandatory, a verified pre-engine packet guard must drop
unknown clients before this process receives packets, or stock V2.01 is not a
suitable engine. Ordinary Windows Firewall source-IP rules cannot represent
initial DHCP clients (often 0.0.0.0) or validate DHCP chaddr pairing. Do not claim
the templates satisfy strict silence. No binary/source patch is supplied here.

### Unplug/Replug and Security Guards

- `detectChange()` waits on synchronous `NotifyAddrChange`, delays one second,
  marks networking unready, waits for active work, closes connections and
  enumerates/binds again (lines 5099-5138). Failed binds back off with
  `10000 * 2^failureCount` milliseconds; this can be long, not a bounded recovery
  SLA. A disconnected interface may retain its static address; link removal
  alone is not guaranteed to trigger an address-change notification.
- If a valid selected IP disappears, the engine waits rather than intentionally
  switching to another configured static IP. Reappearance can rebind it, but an
  IP moving to another adapter also meets its selection rule. The controller
  must monitor selected NIC identity/link/address and stop on mismatch/unplug;
  only restart after identity/config/guards are revalidated. Do not use automatic
  service recovery to bypass those checks. Service RUNNING is not DHCP readiness.
- Global config, ranges, filters and reservations are loaded at initialization,
  not hot-reloaded on a file change. Stop, atomically render/validate protected
  config, and restart to apply pairing/subnet changes. Preserve appropriate state.
- No untrusted-network deployment: native C++ packet parsing in `gdmess()` uses
  client lengths without comprehensive packet-bound checks (lines 5384-5460).
  This is a static hardening concern, not a claimed exploit or full security
  audit. Exact MAC allocation filters do not protect that parsing path. Isolate
  the kit segment, restrict ingress/relays and use least privilege; do not expose
  a privileged DHCP service to general office/public networks.

## Distribution and Source

See `SOURCE-NOTICE.md`. Keep the engine runtime separate from source/provenance
archives. The engine is small; the complete compiler/runtime source evidence
is intentionally not. `src-8.1.0-release-rt_v6-rev0.tar.7z` is 145,527,862 bytes,
over ordinary GitHub Git-file limits: publish as a real source release artifact
or suitable large-file storage, with actual retained bytes and equal recipient
access, never replace it with only an upstream hyperlink.

Verified here: official hash pins, payload/source identity, unsigned AMD64 PE
metadata, DLL dependency closure, matching toolchain DLLs, source-archive CRC and
contents, and static integration behavior. Not tested: executing the engine,
actual Windows service operation, wire behavior, firewall enforcement, DHCP
clients or physical unplug/replug. Those require an isolated acceptance lab.
