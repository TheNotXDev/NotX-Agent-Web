from __future__ import annotations

import hashlib
import io
import json
import sys
import tarfile
import tempfile
import unittest
import zipfile
from pathlib import Path
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from scripts import install_obscura as installer


class ReleaseSelectionTests(unittest.TestCase):
    def test_linux_alias_normalization(self):
        asset = installer.select_release_asset("Linux", "amd64", android=False)
        self.assertEqual(asset.filename, "obscura-x86_64-linux.tar.gz")
        self.assertEqual(len(asset.sha256), 64)

    def test_macos_arm64_archive(self):
        asset = installer.select_release_asset("Darwin", "arm64", android=False)
        self.assertEqual(asset.filename, "obscura-aarch64-macos.tar.gz")

    def test_windows_arm64_is_not_claimed_supported(self):
        with self.assertRaisesRegex(RuntimeError, "No pinned Obscura"):
            installer.select_release_asset("Windows", "aarch64", android=False)

    def test_android_termux_is_rejected_before_linux_asset_selection(self):
        with self.assertRaisesRegex(RuntimeError, "no official Android/Termux archive"):
            installer.select_release_asset("Linux", "aarch64", android=True)


class ArchiveSafetyTests(unittest.TestCase):
    def test_sha256_matches_and_mismatch_is_rejected(self):
        with tempfile.TemporaryDirectory() as temp:
            path = Path(temp) / "release.bin"
            path.write_bytes(b"verified Obscura fixture")
            digest = hashlib.sha256(path.read_bytes()).hexdigest()
            installer.verify_sha256(path, digest)
            with self.assertRaisesRegex(RuntimeError, "SHA-256 mismatch"):
                installer.verify_sha256(path, "0" * 64)

    def test_tar_extracts_regular_files(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            archive_path = root / "fixture.tar.gz"
            with tarfile.open(archive_path, "w:gz") as archive:
                payload = b"test executable"
                member = tarfile.TarInfo("obscura")
                member.size = len(payload)
                member.mode = 0o755
                archive.addfile(member, io.BytesIO(payload))
            output = root / "out"
            output.mkdir()
            installer.safe_extract_tar(archive_path, output)
            self.assertEqual((output / "obscura").read_bytes(), b"test executable")

    def test_tar_path_traversal_is_rejected(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            archive_path = root / "unsafe.tar.gz"
            with tarfile.open(archive_path, "w:gz") as archive:
                payload = b"escape"
                member = tarfile.TarInfo("../escape.txt")
                member.size = len(payload)
                archive.addfile(member, io.BytesIO(payload))
            output = root / "out"
            output.mkdir()
            with self.assertRaisesRegex(RuntimeError, "Unsafe path"):
                installer.safe_extract_tar(archive_path, output)
            self.assertFalse((root / "escape.txt").exists())

    def test_zip_path_traversal_is_rejected(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            archive_path = root / "unsafe.zip"
            with zipfile.ZipFile(archive_path, "w") as archive:
                archive.writestr("../escape.txt", "escape")
            output = root / "out"
            output.mkdir()
            with self.assertRaisesRegex(RuntimeError, "Unsafe path"):
                installer.safe_extract_zip(archive_path, output)
            self.assertFalse((root / "escape.txt").exists())


class InstallFlowTests(unittest.TestCase):
    def test_installs_only_verified_fixture_archive(self):
        with tempfile.TemporaryDirectory() as temp:
            destination = Path(temp) / "obscura" / installer.VERSION

            def fake_download(asset, archive_path):
                self.assertEqual(asset.filename, "obscura-x86_64-linux.tar.gz")
                with tarfile.open(archive_path, "w:gz") as archive:
                    for name in ("obscura", "obscura-worker"):
                        payload = b"#!/bin/sh\nexit 0\n"
                        member = tarfile.TarInfo(name)
                        member.size = len(payload)
                        member.mode = 0o755
                        archive.addfile(member, io.BytesIO(payload))

            with patch.object(installer, "download_archive", side_effect=fake_download):
                executable = installer.install_obscura(
                    system="Linux",
                    machine="x86_64",
                    android=False,
                    install_dir=destination,
                )

            self.assertTrue(executable.is_file())
            self.assertTrue((destination / "obscura-worker").is_file())
            manifest = json.loads((destination / "notx-obscura-install.json").read_text())
            self.assertEqual(manifest["version"], installer.VERSION)
            self.assertEqual(manifest["source_project"], "https://github.com/typerobot/obscura")

    def test_existing_install_is_not_overwritten(self):
        with tempfile.TemporaryDirectory() as temp:
            destination = Path(temp) / "obscura"
            destination.mkdir()
            (destination / "keep.txt").write_text("existing")
            with self.assertRaisesRegex(RuntimeError, "already exists"):
                installer.install_obscura(
                    system="Linux",
                    machine="x86_64",
                    android=False,
                    install_dir=destination,
                )
            self.assertEqual((destination / "keep.txt").read_text(), "existing")


if __name__ == "__main__":
    unittest.main()
