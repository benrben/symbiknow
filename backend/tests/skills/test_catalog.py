"""Skills must meet the Agent Skills format before anything can serve them."""

import hashlib

import pytest

from symbiknow.skills.catalog import MAX_BODY_LINES, list_skills, load_catalog, read_skill


def write(root, folder, frontmatter="name: {folder}\ndescription: Use for tests.", body="# Hi\n"):
    path = root / folder
    path.mkdir(parents=True)
    (path / "SKILL.md").write_text("---\n" + frontmatter.format(folder=folder) + "\n---\n" + body)
    return path


def test_lists_and_reads_every_file_with_digest(tmp_path):
    folder = write(tmp_path, "good-skill")
    (folder / "assets").mkdir()
    (folder / "assets/template.md").write_text("# Template\n")
    assert list_skills(tmp_path) == [{
        "name": "good-skill", "description": "Use for tests.",
        "uri": "skill://good-skill/SKILL.md", "files": ["SKILL.md", "assets/template.md"],
    }]
    item = read_skill("good-skill", "assets/template.md", root=tmp_path)
    assert item["content"] == "# Template\n"
    assert item["uri"] == "skill://good-skill/assets/template.md"
    assert item["digest"] == "sha256:" + hashlib.sha256(b"# Template\n").hexdigest()
    assert item["size"] == 11


def test_reads_only_from_the_fixed_manifest(tmp_path):
    write(tmp_path, "good-skill")
    (tmp_path / "secret.md").write_text("secret")
    with pytest.raises(ValueError, match="Unknown skill"):
        read_skill("../good-skill", root=tmp_path)
    with pytest.raises(ValueError, match="has no file"):
        read_skill("good-skill", "../secret.md", root=tmp_path)


@pytest.mark.parametrize("folder,frontmatter,message", [
    ("Bad", "name: Bad\ndescription: x", "invalid name"),
    ("-bad", "name: -bad\ndescription: x", "invalid name"),
    ("bad-", "name: bad-\ndescription: x", "invalid name"),
    ("a--b", "name: a--b\ndescription: x", "invalid name"),
    ("a" * 65, "name: {folder}\ndescription: x", "invalid name"),
    ("folder", "name: other\ndescription: x", "must match"),
    ("folder", "name: folder", "description"),
    ("folder", "name: folder\ndescription: ''", "description"),
    ("folder", "name: folder\ndescription: " + "x" * 1025, "description"),
    ("folder", "name: folder\ndescription: x\nallowed-tools: Bash", "allowed-tools"),
    ("folder", "name: folder\ndescription: x\nupdated: 2026-10-30", "JSON"),
    ("folder", "name: [", "YAML"),
    ("folder", "- just\n- a list", "mapping"),
])
def test_rejects_invalid_frontmatter(tmp_path, folder, frontmatter, message):
    write(tmp_path, folder, frontmatter)
    with pytest.raises(ValueError, match=message):
        load_catalog(tmp_path)


@pytest.mark.parametrize("body,message", [
    ("line\n" * MAX_BODY_LINES, "lines"),
    ("x" * 20000, "tokens"),
])
def test_rejects_oversized_body(tmp_path, body, message):
    write(tmp_path, "folder", body=body)
    with pytest.raises(ValueError, match=message):
        load_catalog(tmp_path)


def test_requires_frontmatter_and_entry_file(tmp_path):
    (tmp_path / "empty").mkdir()
    with pytest.raises(ValueError, match="missing SKILL.md"):
        load_catalog(tmp_path)
    (tmp_path / "empty/SKILL.md").write_text("# No frontmatter\n")
    with pytest.raises(ValueError, match="must start with YAML"):
        load_catalog(tmp_path)


def test_ignores_python_package_files(tmp_path):
    write(tmp_path, "good-skill")
    (tmp_path / "__pycache__").mkdir()
    assert list(load_catalog(tmp_path)) == ["good-skill"]
