"""Offline artifact and PE checks. Does not load or execute Windows payloads."""

import hashlib
import json
from pathlib import Path
import runpy
import struct
import zipfile

ROOT = Path(__file__).resolve().parent


def require(condition, message):
    if not condition:
        raise ValueError(message)


def pe_imports(data):
    pe = struct.unpack_from("<I", data, 60)[0]
    require(data[pe:pe + 4] == b"PE\0\0", "Not a PE file")
    machine, sections, _, _, _, optional_size, _ = struct.unpack_from("<HHIIIHH", data, pe + 4)
    base = pe + 24
    require(machine == 0x8664 and struct.unpack_from("<H", data, base)[0] == 0x20B, "Not AMD64 PE32+")
    headers = [struct.unpack_from("<8s6I2HI", data, base + optional_size + i * 40) for i in range(sections)]

    def offset(rva):
        return next(s[4] + rva - s[2] for s in headers if s[2] <= rva < s[2] + max(s[1], s[3]))

    imports_rva, _ = struct.unpack_from("<II", data, base + 112 + 8)
    cursor = offset(imports_rva)
    imports = set()
    while True:
        descriptor = struct.unpack_from("<5I", data, cursor)
        if not any(descriptor):
            break
        start = offset(descriptor[3])
        imports.add(data[start:data.index(b"\0", start)].decode("ascii").lower())
        cursor += 20
    # Data directory 13: no unchecked delay-loaded runtime dependencies.
    require(struct.unpack_from("<II", data, base + 112 + 13 * 8) == (0, 0), "Unexpected delay imports")
    return imports


def main():
    manifest = json.loads((ROOT / "provenance.json").read_text(encoding="utf-8"))
    for item in manifest["archives"] + manifest["files"]:
        with (ROOT / item["path"]).open("rb") as stream:
            digest = hashlib.file_digest(stream, "sha256").hexdigest()
        require(digest == item["sha256"], f"SHA256 mismatch: {item['path']}")

    extractor = runpy.run_path(str(ROOT / "extract-upstream.py"))
    installer = (ROOT / "upstream/OpenDHCPServerInstaller64bitV2.01.exe").read_bytes()
    payloads = extractor["read_payloads"](installer)
    for name in ("OpenDHCPServer.exe", "libgcc_s_seh-1.dll", "libstdc++-6.dll", "libwinpthread-1.dll"):
        expected = next(data for entry, data in payloads.items() if entry.endswith(" - " + name))
        require((ROOT / "engine" / name).read_bytes() == expected, f"Modified upstream payload: {name}")
    try:
        extractor["read_payloads"](installer[:-1] + bytes([installer[-1] ^ 1]))
    except ValueError:
        pass
    else:
        raise ValueError("Extractor accepted a corrupted installer")

    with zipfile.ZipFile(ROOT / "upstream/OpenDHCPServerSourceV2.01.zip") as source:
        for name in source.namelist():
            require((ROOT / "source" / name).read_bytes() == source.read(name), f"Modified source: {name}")
    system = {"advapi32.dll", "iphlpapi.dll", "kernel32.dll", "msvcrt.dll", "ws2_32.dll", "wsock32.dll", "user32.dll"}
    runtime = {p.name.lower() for p in (ROOT / "engine").glob("*.dll")}
    require(runtime == {"libgcc_s_seh-1.dll", "libstdc++-6.dll", "libwinpthread-1.dll"}, "Unexpected runtime DLL set")
    for path in (ROOT / "engine").iterdir():
        require(path.suffix in {".exe", ".dll"}, "Do not stage live config/state in vendor engine")
        imports = pe_imports(path.read_bytes())
        require(not imports - system - runtime, f"Unpackaged imports: {path.name}: {imports - system - runtime}")
    print(f"Verified {len(manifest['files'])} files, {len(manifest['archives'])} archives, AMD64 imports, source identity and corrupt-archive rejection.")


if __name__ == "__main__":
    main()
