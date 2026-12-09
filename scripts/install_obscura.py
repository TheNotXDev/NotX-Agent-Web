#!/usr/bin/env python3
"""Install the pinned Obscura browser runtime after release-digest verification."""
from __future__ import annotations

import argparse
import hashlib
import json
import os
import platform
import shutil
import stat
import sys
import tarfile
import tempfile
import urllib.request
import zipfile
from dataclasses import dataclass
from pathlib import Path, PurePosixPath

VERSION = "0.2.8"
RELEASE_BASE = f"https://github.com/h4ckf0r0day/obscura/releases/download/v{VERSION}/"
MAX_ARCHIVE_BYTES = 512 * 1024 * 1024
MAX_EXTRACTED_BYTES = 1024 * 1024 * 1024
CHUNK_SIZE = 1024 * 1024


@dataclass(frozen=True)
class ReleaseAsset:
    filename: str
    sha256: str
    archive_type: str


ASSETS = {
    ("Linux", "x86_64"): ReleaseAsset(
        "obscura-x86_64-linux.tar.gz",
        "f651a7f478affbc386d2b1a64b8583893b7d81760fb00de7b1ce75a7f8c244ec",
        "tar.gz",
    ),
    ("Linux", "aarch64"): ReleaseAsset(
        "obscura-aarch64-linux.tar.gz",
        "8992da970524571f6d41973b66f0f868098db78078e9268118e2d903608a905f",
        "tar.gz",
    ),
    ("Darwin", "x86_64"): ReleaseAsset(
        "obscura-x86_64-macos.tar.gz",
        "f17d82c2f1389126e327f9eaf4b7952499fd28cf0e3000814eee025462323dbe",
        "tar.gz",
    ),
    ("Darwin", "aarch64"): ReleaseAsset(
        "obscura-aarch64-macos.tar.gz",
        "399c1359e164a15818af3fc7b4d6831b2ad1ee9b43151e60f30881db96b03736",
        "tar.gz",
    ),
    ("Windows", "x86_64"): ReleaseAsset(
        "obscura-x86_64-windows.zip",
        "467bce9ce8b3c8dbc5759b0da3aa22737b6d2ceba50c819bb602093768a54417",
        "zip",
    ),
}


def normalize_machine(machine: str) -> str:
    normalized = machine.strip().lower()
    if normalized in {"x86_64", "amd64"}:
        return "x86_64"
    if normalized in {"aarch64", "arm64"}:
        return "aarch64"
    return normalized


def select_release_asset(
    system: str | None = None,
    machine: str | None = None,
    *,
    android: bool | None = None,
) -> ReleaseAsset:
    system = system or platform.system()
    machine = normalize_machine(machine or platform.machine())
    detected_android = (
        "ANDROID_ROOT" in os.environ
        or "ANDROID_DATA" in os.environ
        or sys.platform == "android"
    ) if android is None else android
    if detected_android:
        raise RuntimeError(
            "Obscura v0.2.8 has no official Android/Termux archive. "
            "The generic Linux ARM64 build is not assumed compatible with Android/Bionic."
        )
    asset = ASSETS.get((system, machine))
    if asset is None:
        raise RuntimeError(
            f"No pinned Obscura v{VERSION} archive exists for {system}/{machine}."
        )
    return asset


def verify_sha256(path: Path, expected: str) -> None:
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(CHUNK_SIZE), b""):
            digest.update(chunk)
    actual = digest.hexdigest()
    if actual.lower() != expected.lower():
        raise RuntimeError(
            f"Obscura archive SHA-256 mismatch: expected {expected}, got {actual}."
        )


def download_archive(asset: ReleaseAsset, destination: Path) -> None:
    url = RELEASE_BASE + asset.filename
    request = urllib.request.Request(
        url,
        headers={"User-Agent": "NotX-Web-Obscura-Installer/1.0"},
    )
    digest = hashlib.sha256()
    total = 0
    with urllib.request.urlopen(request, timeout=90) as response:
        content_length = response.headers.get("Content-Length")
        if content_length and int(content_length) > MAX_ARCHIVE_BYTES:
            raise RuntimeError("Obscura release archive exceeds the download size limit.")
        with destination.open("wb") as output:
            while True:
                chunk = response.read(CHUNK_SIZE)
                if not chunk:
                    break
                total += len(chunk)
                if total > MAX_ARCHIVE_BYTES:
                    raise RuntimeError("Obscura release archive exceeds the download size limit.")
                digest.update(chunk)
                output.write(chunk)
    actual = digest.hexdigest()
    if actual.lower() != asset.sha256.lower():
        destination.unlink(missing_ok=True)
        raise RuntimeError(
            f"Obscura archive SHA-256 mismatch: expected {asset.sha256}, got {actual}."
        )


def _safe_destination(root: Path, archive_name: str) -> Path:
    normalized = archive_name.replace("\\", "/")
    relative = PurePosixPath(normalized)
    if relative.is_absolute() or not relative.parts or any(part in {"", ".", ".."} or ":" in part for part in relative.parts):
        raise RuntimeError(f"Unsafe path in Obscura archive: {archive_name!r}")
    target = (root / Path(*relative.parts)).resolve()
    root_resolved = root.resolve()
    if target != root_resolved and root_resolved not in target.parents:
        raise RuntimeError(f"Archive path escapes install directory: {archive_name!r}")
    return target


def safe_extract_tar(archive_path: Path, destination: Path) -> None:
    extracted = 0
    with tarfile.open(archive_path, "r:gz") as archive:
        for member in archive.getmembers():
            target = _safe_destination(destination, member.name)
            if member.isdir():
                target.mkdir(parents=True, exist_ok=True)
                continue
            if not member.isfile():
                raise RuntimeError(
                    f"Refusing special file or link in Obscura archive: {member.name!r}"
                )
            extracted += member.size
            if member.size < 0 or extracted > MAX_EXTRACTED_BYTES:
                raise RuntimeError("Obscura archive exceeds the extraction size limit.")
            target.parent.mkdir(parents=True, exist_ok=True)
            source = archive.extractfile(member)
            if source is None:
                raise RuntimeError(f"Could not read archive member {member.name!r}")
            with source, target.open("wb") as output:
                shutil.copyfileobj(source, output, CHUNK_SIZE)
            target.chmod((member.mode & 0o755) or 0o644)


def safe_extract_zip(archive_path: Path, destination: Path) -> None:
    extracted = 0
    with zipfile.ZipFile(archive_path) as archive:
        for member in archive.infolist():
            target = _safe_destination(destination, member.filename)
            if member.is_dir():
                target.mkdir(parents=True, exist_ok=True)
                continue
            unix_mode = (member.external_attr >> 16) & 0xFFFF
            if stat.S_ISLNK(unix_mode):
                raise RuntimeError(
                    f"Refusing symbolic link in Obscura archive: {member.filename!r}"
                )
            extracted += member.file_size
            if member.file_size < 0 or extracted > MAX_EXTRACTED_BYTES:
                raise RuntimeError("Obscura archive exceeds the extraction size limit.")
            target.parent.mkdir(parents=True, exist_ok=True)
            with archive.open(member, "r") as source, target.open("wb") as output:
                shutil.copyfileobj(source, output, CHUNK_SIZE)
            if os.name != "nt":
                target.chmod((unix_mode & 0o755) or 0o644)


def install_obscura(
    *,
    system: str | None = None,
    machine: str | None = None,
    android: bool | None = None,
    install_dir: Path | None = None,
) -> Path:
    system = system or platform.system()
    asset = select_release_asset(system, machine, android=android)
    if install_dir is None:
        install_dir = Path.home() / ".notx" / "engines" / "obscura" / VERSION
    install_dir = install_dir.expanduser().resolve()
    if install_dir.exists():
        raise RuntimeError(
            f"Install directory already exists: {install_dir}. "
            "Move it aside or choose a different --install-dir before reinstalling."
        )
    install_dir.parent.mkdir(parents=True, exist_ok=True)

    with tempfile.TemporaryDirectory(prefix="notx-obscura-", dir=install_dir.parent) as temp:
        temp_root = Path(temp)
        archive_path = temp_root / asset.filename
        extract_root = temp_root / "extracted"
        extract_root.mkdir()
        download_archive(asset, archive_path)
        if asset.archive_type == "tar.gz":
            safe_extract_tar(archive_path, extract_root)
        else:
            safe_extract_zip(archive_path, extract_root)

        executable_name = "obscura.exe" if system == "Windows" else "obscura"
        executable = next(extract_root.rglob(executable_name), None)
        if executable is None or not executable.is_file():
            raise RuntimeError(f"The verified archive did not contain {executable_name}.")
        worker_name = "obscura-worker.exe" if system == "Windows" else "obscura-worker"
        worker = next(extract_root.rglob(worker_name), None)
        if worker is None or not worker.is_file():
            raise RuntimeError(f"The verified archive did not contain {worker_name}.")

        staging = temp_root / "install"
        staging.mkdir()
        for item in extract_root.iterdir():
            target = staging / item.name
            if item.is_dir():
                shutil.copytree(item, target)
            else:
                shutil.copy2(item, target)
        manifest = {
            "engine": "Obscura",
            "version": VERSION,
            "asset": asset.filename,
            "sha256": asset.sha256,
            "source_project": "https://github.com/typerobot/obscura",
            "release_project": "https://github.com/h4ckf0r0day/obscura",
        }
        (staging / "notx-obscura-install.json").write_text(
            json.dumps(manifest, indent=2) + "\n",
            encoding="utf-8",
        )
        install_dir.parent.mkdir(parents=True, exist_ok=True)
        staging.rename(install_dir)

    executable_relative = executable.relative_to(extract_root)
    worker_relative = worker.relative_to(extract_root)
    installed_executable = install_dir / executable_relative
    if os.name != "nt":
        installed_executable.chmod(installed_executable.stat().st_mode | 0o111)
        installed_worker = install_dir / worker_relative
        installed_worker.chmod(installed_worker.stat().st_mode | 0o111)
    return installed_executable


def main() -> int:
    parser = argparse.ArgumentParser(
        description=f"Install Obscura v{VERSION} with SHA-256 verification."
    )
    parser.add_argument(
        "--install-dir",
        type=Path,
        help="Optional install directory (default: ~/.notx/engines/obscura/" + VERSION + ").",
    )
    args = parser.parse_args()
    try:
        executable = install_obscura(install_dir=args.install_dir)
    except (OSError, RuntimeError, tarfile.TarError, zipfile.BadZipFile) as exc:
        print(f"Obscura installation failed: {exc}", file=sys.stderr)
        return 1

    if os.name == "nt":
        command = f'& "{executable}" serve --port 9222'
    else:
        command = f'"{executable}" serve --port 9222'
    print(f"Installed Obscura v{VERSION}: {executable}")
    print("Start the engine manually with:")
    print(command)
    print("The CDP endpoint must remain bound to loopback.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
