"""Verify the install archive against reviewed runtime files and permissions."""

import argparse
import json
from pathlib import Path
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
# A new runtime asset should appear in review even if the packager auto-discovers it.
FILES = {
    "LICENSE", "manifest.json", "popup.html", "popup.css", "popup.mjs",
    "worker.mjs", "backup.mjs", "backup-dialog.mjs", "bulk.mjs", "import-list.mjs", "preferences.mjs",
    "records.mjs", "search.mjs", "selection.mjs", "sources.mjs",
    *(f"icons/icon-{size}.png" for size in (16, 32, 48, 128)),
}


def check_package(path: Path) -> None:
    with ZipFile(path) as package:
        names = package.namelist()
        if len(names) != len(set(names)):
            raise ValueError("Duplicate ZIP members")
        if difference := FILES.symmetric_difference(names):
            raise ValueError(f"Unexpected or missing ZIP members: {sorted(difference)}")
        manifest = json.loads(package.read("manifest.json"))
        if manifest.get("manifest_version") != 3 or sorted(manifest.get("permissions", [])) != ["activeTab", "storage"]:
            raise ValueError("Review the manifest version and permissions")
        for field in ("host_permissions", "optional_permissions", "optional_host_permissions", "content_scripts"):
            if manifest.get(field):
                raise ValueError(f"Review new extension access: {field}")
        for name in sorted(FILES):
            source = ROOT / name if name == "LICENSE" else ROOT / "extension" / name
            if package.read(name) != source.read_bytes():
                raise ValueError(f"Packaged file differs from checkout: {name}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", type=Path)
    check_package(parser.parse_args().archive)
    print(f"Verified {len(FILES)} runtime files and Manifest V3 access.")
