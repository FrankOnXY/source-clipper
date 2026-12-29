"""Offline checks for local Markdown links, images and ATX heading fragments."""

import re
import sys
from pathlib import Path
from urllib.parse import unquote, urlsplit

FENCE = re.compile(r"^ {0,3}(`{3,}|~{3,})")
HEADING = re.compile(r"^ {0,3}#{1,6}\s+(.+)")
INLINE_CODE = re.compile(r"(`+).*?\1")
# Inline destinations and reference definitions, including <paths with spaces>.
LINK = re.compile(
    r"(?:\]\(\s*|^ {0,3}\[[^]]+\]:\s*)(<[^>]+>|(?:[^()\s]|\([^()\s]*\))+)"
)


def scan(path: Path) -> tuple[set[str], list[tuple[int, str]]]:
    anchors = set()
    links = []
    fence = ""
    for number, line in enumerate(path.read_text(encoding="utf-8").splitlines(), 1):
        if fence:
            if line.strip().startswith(fence) and set(line.strip()) == {fence[0]}:
                fence = ""
            continue
        if marker := FENCE.match(line):
            fence = marker[1]
            continue
        if line.startswith(("    ", "\t")):
            continue
        if heading := HEADING.match(line):
            # Match GitHub's common heading forms, including repeated headings.
            title = re.sub(r"\[([^]]+)\]\([^)]*\)", r"\1", heading[1])
            base = (
                re.sub(r"[^\w -]", "", title.strip().lower()).strip().replace(" ", "-")
            )
            slug = base
            index = 0
            while slug in anchors:
                index += 1
                slug = f"{base}-{index}"
            anchors.add(slug)
        for match in LINK.finditer(INLINE_CODE.sub("", line)):
            links.append((number, match[1].strip("<>")))
    return anchors, links


def check(root: Path) -> list[str]:
    root = root.resolve()
    pages = sorted(root.glob("*.md")) + sorted((root / "docs").rglob("*.md"))
    docs = {path: scan(path) for path in pages if path.resolve().is_relative_to(root)}
    errors = []
    for path, (_, links) in docs.items():
        for number, raw in links:
            source = f"{path.relative_to(root)}:{number}"
            try:
                url = urlsplit(raw)
                if url.scheme or url.netloc or url.path.startswith("/"):
                    continue
                target = (
                    (path.parent / unquote(url.path)).resolve() if url.path else path
                )
            except (ValueError, OSError, RuntimeError):
                errors.append(f"{source}: invalid destination: {raw}")
                continue
            if not target.is_relative_to(root):
                reason = "outside repository"
            elif not target.exists():
                reason = "missing file or directory"
            elif (
                target in docs
                and url.fragment
                and unquote(url.fragment) not in docs[target][0]
            ):
                reason = "missing heading"
            else:
                continue
            errors.append(f"{source}: {reason}: {raw}")
    return errors


if __name__ == "__main__":
    problems = check(Path(__file__).resolve().parents[1])
    if problems:
        sys.exit("\n".join(problems))
    print("Local Markdown links passed.")
