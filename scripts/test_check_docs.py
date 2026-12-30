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

    def test_multiline_destinations_keep_the_opening_line_number(self):
        self.readme.write_text(
            "[guide](\n  docs/more/guide.md\n)\n[missing](\n    broken.md\n)\n"
            "[ref]:\n  absent.md\n[wrapped\nlabel](elsewhere.md)\n",
            encoding="utf-8",
        )
        self.guide.touch()
        self.assertEqual(
            check(self.root),
            [
                "README.md:4: missing file or directory: broken.md",
                "README.md:7: missing file or directory: absent.md",
                "README.md:10: missing file or directory: elsewhere.md",
            ],
        )

    def test_multiline_code_spans_require_matching_delimiters(self):
        self.readme.write_text(
            "Example ``some ` code\n[inside](missing.md)\nmore`` [after](after.md)\n"
            "\nUnclosed ` mark\n\n[still checked](real.md)\n",
            encoding="utf-8",
        )
        self.assertEqual(
            check(self.root),
            [
                "README.md:3: missing file or directory: after.md",
                "README.md:7: missing file or directory: real.md",
            ],
        )

    def test_fences_reject_overindented_closers_and_backticks_in_info(self):
        self.readme.write_text(
            "```text\n    ```\n[inside](ignored)\n   ````  \n"
            "```example```\n[after](after.md)\n"
            "~~~\n    ~~~~\n[inside](ignored)\n~~~\n[end](end.md)\n",
            encoding="utf-8",
        )
        self.assertEqual(
            check(self.root),
            [
                "README.md:6: missing file or directory: after.md",
                "README.md:11: missing file or directory: end.md",
            ],
        )

    def test_heading_emphasis_references_and_literal_underscores(self):
        self.readme.write_text(
            "# __Setup__\n# [Setup][ref]\n# _Read_me_\n# `__init__`\n"
            "# variable__name\n[ref]: README.md\n"
            "[one](#setup) [two](#setup-1) [three](#read_me)\n"
            "[code](#__init__) [id](#variable__name) [wrong](#setupref)\n",
            encoding="utf-8",
        )
        self.assertEqual(check(self.root), ["README.md:8: missing heading: #setupref"])

    def test_balanced_destinations_and_indented_list_links(self):
        (self.root / "file(a(b)).md").touch()
        self.readme.write_text(
            "[ok](file(a(b)).md)\n- Parent\n    - [nested](gone(a(b)).md)\n"
            "    - [valid](file(a(b)).md)\n- Next\n    [continued](broken.md)\n"
            "\nPlain text\n\n    [code](ignored.md)\n"
            "# [My heading](file(a(b)).md)\n[anchor](#my-heading)\n",
            encoding="utf-8",
        )
        self.assertEqual(
            check(self.root),
            [
                "README.md:3: missing file or directory: gone(a(b)).md",
                "README.md:6: missing file or directory: broken.md",
            ],
        )

    def test_code_span_openers_observe_backslash_parity(self):
        self.readme.write_text(
            r"\\`[code](hidden.md)` [after](after.md)"
            "\n\n"
            r"\`[literal](literal.md)`"
            "\n\n"
            r"\\\\``[code](hidden.md)``"
            "\n\n"
            r"\\\`[literal](other.md)`"
            "\n",
            encoding="utf-8",
        )
        self.assertEqual(
            check(self.root),
            [
                "README.md:1: missing file or directory: after.md",
                "README.md:3: missing file or directory: literal.md",
                "README.md:7: missing file or directory: other.md",
            ],
        )

    def test_only_defined_reference_suffixes_are_removed_from_headings(self):
        self.readme.write_text(
            "# [Setup][ref]\n# [Other][Later  ID]\n"
            "```\n[ref]: README.md\n```\n[later id]:\n  README.md\n"
            "[literal](#setupref) [defined](#other) [wrong](#setup)\n",
            encoding="utf-8",
        )
        self.assertEqual(check(self.root), ["README.md:8: missing heading: #setup"])

    def test_list_owned_fence_ends_when_content_dedents(self):
        self.readme.write_text(
            "- ```\n  example\n\n[outside](missing.md)\n"
            "- parent\n    - ~~~\n\n      [code](ignored)\n"
            "  [parent](visible.md)\n",
            encoding="utf-8",
        )
        self.assertEqual(
            check(self.root),
            [
                "README.md:4: missing file or directory: missing.md",
                "README.md:9: missing file or directory: visible.md",
            ],
        )

    def test_multiline_reference_label_matches_folded_heading_key(self):
        self.readme.write_text(
            "# [Setup][my ref]\n[my\n  REF]: README.md\n[here](#setup)\n"
            "[other\n  key]: missing.md\n",
            encoding="utf-8",
        )
        self.assertEqual(
            check(self.root), ["README.md:5: missing file or directory: missing.md"]
        )

    def test_empty_angle_destination_defines_a_reference(self):
        self.readme.write_text(
            "# [Setup][ref]\n[ref]: <>\n[ok](#setup) [wrong](#setupref)\n",
            encoding="utf-8",
        )
        self.assertEqual(check(self.root), ["README.md:3: missing heading: #setupref"])

    def test_reference_key_keeps_emphasis_delimiters_during_lookup(self):
        self.readme.write_text(
            "# [__Setup__][_ref_]\n[_ref_]: README.md\n"
            "# [Other][ref]\n[defined](#setup) [literal](#otherref)\n"
            "[wrong](#other)\n",
            encoding="utf-8",
        )
        self.assertEqual(check(self.root), ["README.md:5: missing heading: #other"])

    def test_extra_list_padding_starts_indented_code(self):
        self.readme.write_text(
            "-     code\n\n      [example](missing.md)\n  [real](visible.md)\n",
            encoding="utf-8",
        )
        self.assertEqual(
            check(self.root), ["README.md:4: missing file or directory: visible.md"]
        )

    def test_backticks_in_titles_do_not_hide_intervening_links(self):
        self.readme.write_text(
            '[one](README.md "`") [real](missing.md) [two](README.md "`")\n'
            "[three](README.md '`')\n[other](other.md)\n[four](README.md '`')\n",
            encoding="utf-8",
        )
        self.assertEqual(
            check(self.root),
            [
                "README.md:1: missing file or directory: missing.md",
                "README.md:3: missing file or directory: other.md",
            ],
        )

    def test_thematic_break_does_not_indent_the_next_block(self):
        self.readme.write_text(
            "- - -\n\n    [example](missing.md)\n\n[real](visible.md)\n",
            encoding="utf-8",
        )
        self.assertEqual(
            check(self.root), ["README.md:5: missing file or directory: visible.md"]
        )

    def test_nested_list_markers_can_introduce_a_fence(self):
        self.readme.write_text(
            "- - ~~~\n    [example](missing.md)\n    ~~~\n"
            "    [nested](visible.md)\n[outside](other.md)\n",
            encoding="utf-8",
        )
        self.assertEqual(
            check(self.root),
            [
                "README.md:4: missing file or directory: visible.md",
                "README.md:5: missing file or directory: other.md",
            ],
        )

    def test_reference_labels_preserve_escaped_brackets_and_line_breaks(self):
        self.readme.write_text(
            "# [Setup][foo\\[bar]\n[foo\\[bar]: README.md\n[ok](#setup)\n"
            "# [Guide][foo\\] bar]\n[foo\\]\n bar]: README.md\n[ok](#guide)\n",
            encoding="utf-8",
        )
        self.assertEqual(check(self.root), [])

    def test_literal_backslash_at_a_label_line_break(self):
        self.readme.write_text(
            '[foo\\\nbar]: missing.md\n'
            '[one]() [two](README.md "`[example](absent.md)")\n',
            encoding="utf-8",
        )
        self.assertEqual(
            check(self.root), ["README.md:1: missing file or directory: missing.md"]
        )

    def test_a_backslash_before_a_title_line_break_keeps_the_link(self):
        self.readme.write_text(
            '[link](missing.md "foo\\\nbar")\n'
            "[link](README.md 'foo\\\n[ignored](absent.md)')\n"
            "[link](other.md (foo\\\nbar))\n", encoding="utf-8",
        )
        self.assertEqual(check(self.root), [
            "README.md:1: missing file or directory: missing.md",
            "README.md:5: missing file or directory: other.md",
        ])

    def test_nested_link_disables_outer_link_but_preserves_image_labels(self):
        self.readme.write_text(
            "[outer [inner](README.md)](https://example.org/[real](missing.md))\n"
            "[![icon](README.md)](other.md)\n"
            "![caption [link](README.md)](picture.png)\n"
            "[start [middle [end](README.md)](https://example.org)](absent.md)\n"
            "\\![text [link](README.md)](ignored.md)\n",
            encoding="utf-8",
        )
        self.assertEqual(check(self.root), [
            "README.md:1: missing file or directory: missing.md",
            "README.md:2: missing file or directory: other.md",
            "README.md:3: missing file or directory: picture.png",
        ])

    def test_only_a_valid_link_can_hide_a_title(self):
        self.readme.write_text(
            '[not a link](README.md "[real](missing.md)" extra)\n'
            '[valid](README.md "[ignored](absent.md)"  )\n'
            '[ref]: README.md "[also real](other.md)" extra\n',
            encoding="utf-8",
        )
        self.assertEqual(
            check(self.root),
            [
                "README.md:1: missing file or directory: missing.md",
                "README.md:3: missing file or directory: other.md",
            ],
        )

    def test_only_paired_unescaped_brackets_can_introduce_a_link_title(self):
        self.readme.write_text(
            '\\[example](absent.md "[real](missing.md)")\n'
            '\\\\[example](README.md "[ignored](absent.md)")\n'
            '](absent.md "[real](other.md)")\n'
            '[a [nested] label](README.md "[ignored](absent.md)")\n'
            '[a \\] literal](README.md "[ignored](absent.md)")\n'
            '`[`](absent.md "[real](last.md)")\n',
            encoding="utf-8",
        )
        self.assertEqual(check(self.root), [
            "README.md:1: missing file or directory: missing.md",
            "README.md:3: missing file or directory: other.md",
            "README.md:6: missing file or directory: last.md",
        ])

    def test_link_text_in_an_active_code_span_does_not_hide_its_close(self):
        self.readme.write_text(
            '`[example](README.md "`") [real](missing.md) `more`\n'
            '[one](README.md "`") `[hidden](ignored.md)` [two](README.md "`")\n',
            encoding="utf-8",
        )
        self.assertEqual(
            check(self.root), ["README.md:1: missing file or directory: missing.md"]
        )

    def test_emphasis_in_a_reference_label_keeps_token_boundaries(self):
        self.readme.write_text(
            "# prefix[__Setup__][ref]\n[ref]: README.md\n[ok](#prefixsetup)\n"
            "# [_Guide_][ref]suffix\n[ok](#guidesuffix)\n",
            encoding="utf-8",
        )
        self.assertEqual(check(self.root), [])

    def test_code_spans_cannot_cross_a_thematic_break(self):
        self.readme.write_text("`\n- - -\n[real](missing.md)\n`\n", encoding="utf-8")
        self.assertEqual(
            check(self.root), ["README.md:3: missing file or directory: missing.md"]
        )


if __name__ == "__main__":
    unittest.main()
