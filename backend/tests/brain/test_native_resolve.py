import os
import subprocess
from pathlib import Path

import pytest

from symbiknow.core import native


def test_platform_tags():
    assert native.platform_tag("Darwin", "arm64") == "darwin-arm64"
    assert native.platform_tag("Linux", "x86_64") == "linux-x86_64"
    assert native.platform_tag("Linux", "AMD64") == "linux-x86_64"
    assert native.platform_tag("Linux", "arm64") == "linux-aarch64"
    assert native.platform_tag("Linux", "aarch64") == "linux-aarch64"
    assert native.platform_tag("Darwin", "x86_64") is None
    assert native.platform_tag("Windows", "AMD64") is None


def make(root, tag, name, mode=0o755):
    path = root / tag / name
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text("#!/bin/sh\necho hi\n")
    path.chmod(mode)
    return path


def test_packaged_binary_is_found_and_made_executable(tmp_path):
    path = make(tmp_path, "linux-x86_64", "tool", mode=0o644)
    found = native.packaged("tool", root=tmp_path, tag="linux-x86_64")
    assert found == path and os.access(found, os.X_OK)
    assert native.packaged("absent", root=tmp_path, tag="linux-x86_64") is None


def test_read_only_install_gets_an_executable_copy(tmp_path, monkeypatch):
    make(tmp_path, "linux-x86_64", "tool", mode=0o644)

    def refuse(self, mode):
        raise PermissionError("read-only file system")

    temp = tmp_path / "tmp"
    monkeypatch.setattr(native.tempfile, "gettempdir", lambda: str(temp))
    # chmod is refused for the installed original (read-only), so an executable copy is made in the temp folder.
    # Compare against the temp folder itself: on Linux every pytest path already contains "tmp" (/tmp/pytest-...).
    monkeypatch.setattr(
        Path, "chmod",
        lambda self, mode: os.chmod(self, mode) if Path(self).is_relative_to(temp) else refuse(self, mode),
    )
    found = native.packaged("tool", root=tmp_path, tag="linux-x86_64")
    assert found is not None and str(found).startswith(str(tmp_path / "tmp")) and os.access(found, os.X_OK)


def test_find_order_env_then_package_then_checkout_then_path(tmp_path, monkeypatch):
    packaged = make(tmp_path / "pkg", "linux-x86_64", "tool")
    monkeypatch.setattr(native, "PACKAGED", tmp_path / "pkg")
    monkeypatch.setattr(native, "platform_tag", lambda *a: "linux-x86_64")
    checkout = tmp_path / "repo"
    (checkout / ".tools/native/bin").mkdir(parents=True)
    (checkout / ".tools/native/bin/tool").write_text("x")
    monkeypatch.setattr(native, "REPO_ROOT", checkout)
    monkeypatch.setattr(native.shutil, "which", lambda name: "/usr/bin/" + name)
    monkeypatch.setattr(native, "SOURCE_CHECKOUT", True)
    monkeypatch.setenv("TOOL_BIN", "/custom/tool")
    assert native.find("tool", "TOOL_BIN") == "/custom/tool"
    monkeypatch.delenv("TOOL_BIN")
    # `packaged` was bound with the real PACKAGED default, so call through the module-level lookup
    monkeypatch.setattr(native, "packaged", lambda name, **_: packaged if name == "tool" else None)
    assert native.find("tool", "TOOL_BIN") == str(packaged)
    monkeypatch.setattr(native, "packaged", lambda name, **_: None)
    assert native.find("tool") == str(checkout / ".tools/native/bin/tool")
    monkeypatch.setattr(native, "SOURCE_CHECKOUT", False)  # an installed package never looks in the working directory
    assert native.find("tool") == "/usr/bin/tool"


@pytest.mark.skipif(native.platform_tag() is None, reason="no prebuilt binaries for this platform")
def test_shipped_binaries_run_and_report_the_pinned_versions():
    expected = {"rocfl": "rocfl 1.7.0", "symbiknow-ocfl-reader": "symbiknow-ocfl-reader 2 (rocfl 1.7.0)"}
    for name, version in expected.items():
        path = native.packaged(name)
        assert path is not None, f"no packaged {name} for {native.platform_tag()}"
        output = subprocess.run([str(path), "--version"], capture_output=True, text=True, timeout=10)
        assert output.stdout.strip() == version
