"""Extract selected files from the pinned Spoon archive; never execute its code."""

import hashlib
import lzma
from pathlib import Path
import struct
import sys

ROOT = Path(__file__).resolve().parent
INSTALLER_SHA256 = "0311903a337821df13c85b73c32ede3dcc3a4699eaa3db058e0c5ada10660064"


def read_payloads(archive):
    if hashlib.sha256(archive).hexdigest() != INSTALLER_SHA256:
        raise ValueError("Installer SHA256 mismatch")
    # Spoon footer: checksum, stub metadata, file-table offset, entry count, magic.
    _, _, table, count, magic1, magic2 = struct.unpack_from("<6I", archive, len(archive) - 24)
    if (count, magic1, magic2) != (17, 0x03345283, 0x0EFFF343):
        raise ValueError("Unexpected Spoon footer")
    cursor = table
    entries = {}
    for _ in range(count):
        offset, packed, size, _, name_size = struct.unpack_from("<4IB", archive, cursor)
        cursor += 17
        name = archive[cursor:cursor + name_size].rstrip(b"\0").decode("ascii")
        cursor += name_size
        if offset + packed > table or not 0 < size < 4 * 1024 * 1024:
            raise ValueError("Invalid payload bounds")
        decoder = lzma.LZMADecompressor(format=lzma.FORMAT_ALONE)
        data = decoder.decompress(archive[offset:offset + packed], max_length=size + 1)
        if len(data) != size:
            raise ValueError(f"Payload length mismatch: {name}")
        if name in entries:
            raise ValueError("Duplicate archive entry")
        entries[name] = data
    if cursor != len(archive) - 24:
        raise ValueError("Unexpected file table length")
    return entries


def main():
    entries = read_payloads((ROOT / "upstream/OpenDHCPServerInstaller64bitV2.01.exe").read_bytes())
    if "--list" in sys.argv:
        for name, data in entries.items():
            print(f"{name}: {len(data)} bytes, SHA256 {hashlib.sha256(data).hexdigest()}")
        print(entries["Setup.dat"].decode("cp1252"))
        return
    selected = {
        "96266125 - OpenDHCPServer.exe": "engine/OpenDHCPServer.exe",
        "Setup.lic": "LICENSE.txt",
        "96266468 - README.txt": "upstream/README.txt",
        "96266968 - OpenDHCPServer.ini": "upstream/OpenDHCPServer.ini",
        "96267328 - OpenDHCPServerManual.pdf": "upstream/OpenDHCPServerManual.pdf",
        "96267781 - libgcc_s_seh-1.dll": "engine/libgcc_s_seh-1.dll",
        "96267906 - libstdc++-6.dll": "engine/libstdc++-6.dll",
        "96269203 - libwinpthread-1.dll": "engine/libwinpthread-1.dll",
    }
    for name, destination in selected.items():
        target = ROOT / destination
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(entries[name])
        print(f"Extracted {destination} ({len(entries[name])} bytes)")


if __name__ == "__main__":
    main()
