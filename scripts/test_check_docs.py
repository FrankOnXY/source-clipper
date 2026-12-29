"""Exercise the offline checker against tiny documentation trees."""

import tempfile
import unittest
from pathlib import Path

from check_docs import check


class DocumentationLinks(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.root = Path(folder.name)
        self.guide = self.root / "docs" / "more" / "guide.md"
        self.guide.parent.mkdir(parents=True)
        self.readme = self.root / "README.md"

    def test_relative_paths_and_heading_fragments(self):
        self.guide.write_text(
            "# Setup!\n## Setup!\n## 安装\n[home](../../README.md#start-here)\n",
            encoding="utf-8",
        )
        (self.root / "test image.png").touch()
        self.readme.write_text(
            "# Start `here`\n[dir](docs/)\n[jump](#start-here)\n"
            "[guide](docs/more/guide.md#setup-1)\n"
            "[translated](docs/more/guide.md#%E5%AE%89%E8%A3%85)\n"
            "![picture](<test image.png>)\n[image]: test%20image.png\n"
            "[site](https://example.org/) [email](mailto:example@example.org)\n",
            encoding="utf-8",
        )
        self.assertEqual(check(self.root), [])

    def test_reports_all_failures_with_source_lines(self):
        self.readme.write_text(
            "![logo](missing.png)\n[bad](#missing)\n[up](../outside.md)\n",
            encoding="utf-8",
        )
        self.guide.write_text("[ref]: absent.md\n", encoding="utf-8")
        self.assertEqual(
            check(self.root),
            [
                "README.md:1: missing file or directory: missing.png",
                "README.md:2: missing heading: #missing",
                "README.md:3: outside repository: ../outside.md",
                f"{self.guide.relative_to(self.root)}:1: missing file or directory: absent.md",
            ],
        )

    def test_bad_destination_does_not_hide_missing_heading_in_another_file(self):
        self.guide.write_text("# New heading", encoding="utf-8")
        self.readme.write_text(
            "[invalid](file%00.md)\n[guide](docs/more/guide.md#old-heading)\n",
            encoding="utf-8",
        )
        self.assertEqual(
            check(self.root),
            [
                "README.md:1: invalid destination: file%00.md",
                "README.md:2: missing heading: docs/more/guide.md#old-heading",
            ],
        )

    def test_code_examples_are_not_links_or_headings(self):
        self.readme.write_text(
            "`[inline](missing.md)`\n    [indent](absent)\n"
            "````md\n```\n# Example\n[fenced](missing)\n````\n"
            "~~~\n[other](missing)\n~~~\n[real](#example)\n",
            encoding="utf-8",
        )
        self.assertEqual(check(self.root), ["README.md:11: missing heading: #example"])


if __name__ == "__main__":
    unittest.main()
