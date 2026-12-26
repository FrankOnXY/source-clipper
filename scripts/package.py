"""Build a reproducible Source Clipper install ZIP."""

import argparse
import json
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

ROOT = Path(__file__).resolve().parents[1]
EXTENSION = ROOT / "extension"


def main():
    manifest = json.loads((EXTENSION / "manifest.json").read_text(encoding="utf-8"))
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, default=ROOT / "dist" / f"source-clipper-{manifest['version']}.zip")
    output = parser.parse_args().output
    files = sorted(path for path in EXTENSION.rglob("*") if path.is_file() and not path.name.startswith("."))
    files.append(ROOT / "LICENSE")
    output.parent.mkdir(parents=True, exist_ok=True)
    with ZipFile(output, "x") as archive:
        for path in files:
            name = "LICENSE" if path.parent == ROOT else path.relative_to(EXTENSION).as_posix()
            info = ZipInfo(name, date_time=(1980, 1, 1, 0, 0, 0))
            info.create_system = 3
            info.external_attr = 0o100644 << 16
            info.compress_type = ZIP_DEFLATED
            archive.writestr(info, path.read_bytes())
    print(output)


if __name__ == "__main__":
    main()
