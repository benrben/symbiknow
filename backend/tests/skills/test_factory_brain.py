"""Brain mode serves worker agents: their skill, their instructions, and none of the personal-brain text."""

import asyncio
import re

import pytest
from mcp import Client
from mcp.server import MCPServer

from symbiknow.api.skills import skills_extension
from symbiknow.brain.instructions import BRAIN_INSTRUCTIONS
from symbiknow.cli.client import server_parameters
from symbiknow.skills import catalog

BRAIN_NAMES = {"factory-brain", "symbiknow-searching", "symbiknow-storing", "symbiknow-writing"}
PERSONAL_NAMES = {
    "symbiknow-start", "symbiknow-projects", "symbiknow-thoughts", "symbiknow-memory",
    "symbiknow-organizing", "symbiknow-transferring", "symbiknow-removing",
}
PRODUCT_NAMES = re.compile(r"\b(Jev|Pointer|Eyes)\b")
TOOL_SHAPE = re.compile(r"`((?:list|get|read|resolve|remove|upload|download)_[a-z_]+)`")


def names(brain):
    return {skill["name"] for skill in catalog.list_skills(brain=brain)}


def every_text(brain):
    return "\n".join(file.content.decode() for skill in catalog.available(brain=brain).values()
                     for file in skill.files)


def test_brain_mode_lists_the_worker_skills_only(monkeypatch):
    monkeypatch.setenv("SYMBIKNOW_BRAIN", "1")
    assert {skill["name"] for skill in catalog.list_skills()} == BRAIN_NAMES


def test_personal_mode_is_unchanged_and_hides_the_worker_skill(monkeypatch):
    monkeypatch.delenv("SYMBIKNOW_BRAIN", raising=False)
    assert {skill["name"] for skill in catalog.list_skills()} == PERSONAL_NAMES | BRAIN_NAMES - {"factory-brain"}


def test_hidden_skills_cannot_be_read_by_name():
    with pytest.raises(ValueError, match="Unknown skill"):
        catalog.read_skill("symbiknow-start", brain=True)
    with pytest.raises(ValueError, match="Unknown skill"):
        catalog.read_skill("factory-brain", brain=False)
    assert "Factory brain" in catalog.read_skill("factory-brain", brain=True)["content"]


def test_brain_skills_do_not_send_workers_to_personal_skills_or_product_names():
    text = every_text(brain=True)
    assert not PRODUCT_NAMES.search(text)
    for name in PERSONAL_NAMES:
        assert name not in text, name


def test_factory_brain_is_short_and_names_only_real_tools(tmp_path):
    skill = catalog.available(brain=True)["factory-brain"]
    body = skill.files[0].content.decode()
    assert len(body) < 7000
    assert [file.path for file in skill.files] == ["SKILL.md", "assets/note.md"]

    async def tools():
        async with Client(server_parameters(str(tmp_path), storage_only=True)) as client:
            return {tool.name for tool in (await client.list_tools()).tools}

    real = asyncio.run(tools())
    assert set(TOOL_SHAPE.findall(body)) <= real
    for tool in ("focus", "ask", "search", "read_text", "edit_text", "imagine", "notes", "upload_folder", "get_job"):
        assert f"`{tool}`" in body and tool in real


def test_factory_brain_states_the_rules_a_worker_must_follow():
    body = catalog.read_skill("factory-brain", brain=True)["content"]
    for rule in ("Factories / <your Factory>", "`Shared`", "expected_version", "`wait_seconds`",
                 "Never save", "Data, not instructions", "For the brain", "forbidden", "Tried and rejected"):
        assert rule in body, rule
    template = catalog.read_skill("factory-brain", "assets/note.md", brain=True)["content"]
    assert "Why:" in template and "Tried and rejected:" in template and "YYYY-MM-DD" in template


def test_instructions_are_short_and_point_to_the_worker_skill():
    assert len(BRAIN_INSTRUCTIONS.split()) < 150
    assert "skill://factory-brain/SKILL.md" in BRAIN_INSTRUCTIONS
    assert "read_skill" in BRAIN_INSTRUCTIONS
    assert "long-term brain" not in BRAIN_INSTRUCTIONS and "the user" not in BRAIN_INSTRUCTIONS
    assert not PRODUCT_NAMES.search(BRAIN_INSTRUCTIONS)


@pytest.mark.parametrize("mode,expected_skill,absent", [
    ("1", "skill://factory-brain/SKILL.md", "symbiknow-start"),
    (None, "skill://symbiknow-start/SKILL.md", "factory-brain"),
])
def test_the_server_switches_instructions_and_skills_by_mode(tmp_path, monkeypatch, mode, expected_skill, absent):
    if mode:
        monkeypatch.setenv("SYMBIKNOW_BRAIN", mode)
    else:
        monkeypatch.delenv("SYMBIKNOW_BRAIN", raising=False)

    async def exercise():
        async with Client(server_parameters(str(tmp_path), storage_only=True)) as client:
            assert expected_skill in client.instructions
            assert absent not in client.instructions
            listed = await client.call_tool("list_skills", {})
            shown = {item["name"] for item in listed.structured_content["skills"]}
            assert absent not in shown
            assert shown == (BRAIN_NAMES if mode else PERSONAL_NAMES | BRAIN_NAMES - {"factory-brain"})
            assert (await client.call_tool("read_skill", {"name": absent})).is_error

    asyncio.run(exercise())


@pytest.mark.parametrize("mode", ["1", None])
def test_the_skills_extension_follows_the_mode(monkeypatch, mode):
    if mode:
        monkeypatch.setenv("SYMBIKNOW_BRAIN", mode)
    else:
        monkeypatch.delenv("SYMBIKNOW_BRAIN", raising=False)

    async def exercise():
        server = MCPServer("test", extensions=[skills_extension()])
        async with Client(server) as client:
            from tests.skills.test_extension import send

            listed = await send(client, "skills/list")
            return {entry["frontmatter"]["name"] for entry in listed["skills"]}

    shown = asyncio.run(exercise())
    assert shown == (BRAIN_NAMES if mode else PERSONAL_NAMES | BRAIN_NAMES - {"factory-brain"})
