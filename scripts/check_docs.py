"""Offline checks for local Markdown links, images and ATX heading fragments."""

import re
import sys
from collections.abc import Iterator
from pathlib import Path
from urllib.parse import unquote, urlsplit

FENCE = re.compile(r"^ {0,3}(`{3,}|~{3,})(.*)$")
# Five or more spaces after a marker leave indentation for a code block.
LIST_ITEM = re.compile(r" {0,3}(?:[-+*]|[0-9]{1,9}[.)])(?: {1,4}(?! )| )")
THEMATIC_BREAK = re.compile(r" {0,3}([-*_])(?: *\1){2,} *")
HEADING = re.compile(r"^ {0,3}#{1,6}\s+(.+)")
# An even run of preceding backslashes leaves the opening backtick unescaped.
INLINE_CODE = re.compile(r"(?<![`\\])(?:\\\\)*(`+)(?!`)(.*?)(?<!`)\1(?!`)", re.DOTALL)
# Escaped brackets are literal label content. Unescaped ones delimit the label.
LABEL_CHAR = r"(?:\\[\s\S]|[^\[\]\\])"
REFERENCE = re.compile(rf"\[({LABEL_CHAR}+)\]\[({LABEL_CHAR}*)\]")
LINK_START = re.compile(rf"\]\(|^ {{0,3}}\[(?P<label>{LABEL_CHAR}+)\]:", re.MULTILINE)
INLINE_TOKEN = re.compile(
    rf"{INLINE_CODE.pattern}|{LINK_START.pattern}|\\[!\\\[\]]|!?\[|\]", re.DOTALL | re.MULTILINE
)
INLINE_END = re.compile(r"\s*\)")
REFERENCE_END = re.compile(r"[ \t]*(?:\n|$)")
LINK_TITLE = re.compile(
    r"""\s+(?:"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\((?:\\.|[^()\\])*\))""",
    re.DOTALL,
)
EMPHASIS = re.compile(r"(?<![\w\\])(_{1,3})(?![_\s])(.+?)(?<![_\s])\1(?!\w)")


def destination(text: str, start: int) -> tuple[str, int]:
    """Read an angle-bracket or balanced bare path and return its end offset."""
    while start < len(text) and text[start].isspace():
        start += 1
    if text.startswith("<", start):
        end = text.find(">", start + 1)
        if end < 0 or "\n" in text[start:end]:
            return "", start
        return text[start + 1 : end], end + 1
    depth = 0
    end = start
    while end < len(text) and not text[end].isspace():
        if text.startswith((r"\(", r"\)"), end):
            end += 2
            continue
        if text[end] == "(":
            depth += 1
        elif text[end] == ")":
            if not depth:
                break
            depth -= 1
        end += 1
    if depth:
        return "", start
    return re.sub(r"\\([()])", r"\1", text[start:end]), end


def reference_key(label: str) -> str:
    return " ".join(label.split()).casefold()


def inline_links(text: str) -> Iterator[tuple[re.Match[str], str, int, int]]:
    """Find destinations and optional titles outside code, respecting escaped labels."""
    # Links cannot contain links. An image can appear on either side of a
    # nesting boundary. Remember the most recent accepted link instead of
    # rescanning the entire stack each time a label closes.
    openers = []
    position = 0
    last_link = -1
    while token := INLINE_TOKEN.search(text, position):
        position = token.end()
        if token[1] or token[0].startswith("\\"):
            continue
        if token[0] in ("[", "!["):
            openers.append((token.start(), token[0] == "!["))
            continue
        image = False
        if token[0] in ("]", "]("):
            if not openers:
                continue
            start, image = openers.pop()
            if token[0] == "]" or (not image and start < last_link):
                continue
        raw, end = destination(text, position)
        title = LINK_TITLE.match(text, end)
        terminator = INLINE_END if token[0] == "](" else REFERENCE_END
        if title and terminator.match(text, title.end()):
            position = title.end()
        elif terminator.match(text, end):
            position = end
        else:
            continue
        if token[0] == "](" and not image:
            last_link = token.start()
        yield token, raw, end, position


def hide_link_titles(text: str) -> str:
    """Keep literal backticks inside link titles from opening code spans."""
    parts = []
    cursor = 0
    for _, _, end, stop in inline_links(text):
        if stop > end:
            parts.append(text[cursor:end])
            parts.append(" " + "\n" * text.count("\n", end, stop))
            cursor = stop
    return "".join(parts) + text[cursor:]


def paragraph_links(
    lines: list[str], first: int, references: set[str]
) -> list[tuple[int, str]]:
    text = "\n".join(lines)
    links = []
    for match, raw, end, _ in inline_links(text):
        label = match["label"]
        if label and (raw or text[match.end() : end].strip() == "<>"):
            references.add(reference_key(label))
        if raw:
            links.append((first + text.count("\n", 0, match.start()), raw))
    return links


def heading_slug(title: str, references: set[str]) -> str:
    # Match the original reference key before stripping emphasis marks.
    def reference_title(match: re.Match) -> str:
        key = reference_key(match[2] or match[1])
        # Keep the brackets as emphasis boundaries until punctuation removal.
        return f"[{match[1]}]" if key in references else match[0]

    title = REFERENCE.sub(reference_title, hide_link_titles(title))

    # Only emphasis delimiters lose underscores. Preserve code and identifiers.
    parts = []
    start = 0
    for code in INLINE_CODE.finditer(title):
        parts.append(EMPHASIS.sub(r"\2", title[start : code.start()]))
        parts.append(code[2])
        start = code.end()
    parts.append(EMPHASIS.sub(r"\2", title[start:]))

    title = "".join(parts)
    # Keep the label of an inline link, including when its path has parentheses.
    for link in reversed(list(re.finditer(r"\]\(", title))):
        _, end = destination(title, link.end())
        close = title.find(")", end)
        if close >= 0:
            title = title[: link.start()] + title[close + 1 :]
    return re.sub(r"[^\w -]", "", title.strip().lower()).strip().replace(" ", "-")


def scan(path: Path) -> tuple[set[str], list[tuple[int, str]]]:
    headings = []
    references = set()
    links = []
    paragraph = []
    first = 1
    fence = ""
    indents = [0]

    def flush() -> None:
        if paragraph:
            links.extend(paragraph_links(paragraph, first, references))
            paragraph.clear()

    for number, line in enumerate(path.read_text(encoding="utf-8").splitlines(), 1):
        line = line.expandtabs(4)
        if not line.strip():
            flush()
            continue
        indent = len(line) - len(line.lstrip(" "))
        if fence and indent < indents[-1]:
            # Leaving a list item also ends any fence it owns.
            fence = ""
        if fence:
            if re.fullmatch(r" {0,3}" + fence + fence[0] + r"* *", line[indents[-1] :]):
                fence = ""
            continue
        # Interpret indentation relative to the enclosing list item.
        while indent < indents[-1]:
            indents.pop()
        line = line[indents[-1] :]
        while not THEMATIC_BREAK.fullmatch(line) and (item := LIST_ITEM.match(line)):
            flush()
            indents.append(indents[-1] + item.end())
            line = line[item.end() :]
        if THEMATIC_BREAK.fullmatch(line):
            flush()
            continue
        if line.startswith("    "):
            # A destination on the following line can be indented.
            previous = paragraph[-1].rstrip() if paragraph else ""
            if previous.endswith(("](", "]:")):
                paragraph.append(line)
            else:
                flush()
            continue
        marker = FENCE.match(line)
        if marker and not (marker[1][0] == "`" and "`" in marker[2]):
            flush()
            fence = marker[1]
            continue
        if heading := HEADING.match(line):
            flush()
            headings.append(heading[1])
            links.extend(paragraph_links([line], number, references))
            continue
        if not paragraph:
            first = number
        paragraph.append(line)
    flush()
    # A reference definition can appear after the heading that uses it.
    anchors = set()
    for title in headings:
        base = heading_slug(title, references)
        slug = base
        index = 0
        while slug in anchors:
            index += 1
            slug = f"{base}-{index}"
        anchors.add(slug)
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
