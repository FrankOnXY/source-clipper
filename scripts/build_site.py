"""Build the static project website and check its local file references."""

import argparse
from html.parser import HTMLParser
from pathlib import Path
import shutil
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parents[1]


class LocalAssets(HTMLParser):
    def __init__(self, directory: Path):
        super().__init__()
        self.directory = directory

    def handle_starttag(self, tag, attributes):
        for name, value in attributes:
            if name not in ("src", "href") or not value:
                continue
            url = urlsplit(value)
            if not url.scheme and not url.netloc and url.path:
                target = (self.directory / unquote(url.path)).resolve()
                if not target.is_relative_to(self.directory) or not target.exists():
                    raise SystemExit(f"Invalid site file reference: {value}")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path)
    output = parser.parse_args().output.resolve()
    shutil.copytree(ROOT / "site", output)
    shutil.copyfile(ROOT / "extension/icons/icon-128.png", output / "icon.png")
    shutil.copyfile(ROOT / "docs/media/popup.png", output / "popup.png")
    # Run the same pure formatter on the site and in the extension.
    shutil.copyfile(ROOT / "extension/sources.mjs", output / "sources.mjs")
    for page in output.glob("*.html"):
        LocalAssets(output).feed(page.read_text(encoding="utf-8"))
    print(f"Verified site assets in {output}")


if __name__ == "__main__":
    main()
