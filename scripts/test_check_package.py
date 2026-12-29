"""Regression tests for the review boundary between source and install ZIP."""

import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from zipfile import ZipFile

from check_package import FILES, ROOT, check_package


class PackageTests(unittest.TestCase):
    def setUp(self):
        work = TemporaryDirectory()
        self.addCleanup(work.cleanup)
        self.path = Path(work.name) / "candidate.zip"
        self.assets = {
            key: (ROOT / key if key == "LICENSE" else ROOT / "extension" / key).read_bytes()
            for key in FILES
        }

    def verify(self):
        with ZipFile(self.path, "w") as archive:
            for name, data in self.assets.items():
                archive.writestr(name, data)
        check_package(self.path)

    def test_matches_checkout(self):
        self.verify()

    def test_missing_and_unexpected_members(self):
        self.assets.pop("selection.mjs")
        self.assets["notes.json"] = b"[]"
        with self.assertRaisesRegex(ValueError, "notes.json.*selection.mjs"):
            self.verify()

    def test_modified_runtime_bytes(self):
        self.assets["worker.mjs"] += b"\n"
        with self.assertRaisesRegex(ValueError, "worker.mjs"):
            self.verify()

    def test_new_access_requires_review(self):
        original = json.loads(self.assets["manifest.json"])
        for field in ("permissions", "optional_permissions", "host_permissions", "optional_host_permissions", "content_scripts"):
            with self.subTest(field=field):
                self.assets["manifest.json"] = json.dumps({**original, field: ["new grant"]}).encode()
                with self.assertRaisesRegex(ValueError, field):
                    self.verify()
