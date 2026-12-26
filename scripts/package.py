"""Build a reproducible Source Clipper install ZIP."""

import argparse
import json
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

ROOT = Path(__file__).resolve().parents[1]
EXTENSION = ROOT / "extension"
SOURCE_SUFFIXES = {".css", ".html", ".mjs", ".png"}


def extension_members(manifest):
    action = manifest["action"]
    required = {
        "manifest.json",
        action["default_popup"],
        manifest["background"]["service_worker"],
        *action["default_icon"].values(),
        *manifest["icons"].values(),
    }
    files = {}
    for path in EXTENSION.rglob("*"):
        relative = path.relative_to(EXTENSION)
        if any(part.startswith(".") for part in relative.parts):
            continue
        if path.is_symlink():
            raise SystemExit(f"Extension assets must be regular files: {relative}")
        if path.is_file() and path.suffix in SOURCE_SUFFIXES | {".json"}:
            files[relative.as_posix()] = path
    if missing := required - files.keys():
        raise SystemExit(f"Missing extension assets: {', '.join(sorted(missing))}")
    files["LICENSE"] = ROOT / "LICENSE"
    return sorted(files.items())


def main():
    manifest = json.loads((EXTENSION / "manifest.json").read_text(encoding="utf-8"))
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, default=ROOT / "dist" / f"source-clipper-{manifest['version']}.zip")
    output = parser.parse_args().output
    files = extension_members(manifest)
    output.parent.mkdir(parents=True, exist_ok=True)
    with ZipFile(output, "x") as archive:
        for name, path in files:
            info = ZipInfo(name, date_time=(1980, 1, 1, 0, 0, 0))
            info.create_system = 3
            info.external_attr = 0o100644 << 16
            info.compress_type = ZIP_DEFLATED
            archive.writestr(info, path.read_bytes())
    print(output)


if __name__ == "__main__":
    main()
