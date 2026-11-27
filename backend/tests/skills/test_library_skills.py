"""The shipped skills and how an agent reaches them."""

import asyncio
import re

import pytest
from mcp import Client

from symbiknow.cli.client import server_parameters
from symbiknow.skills import catalog

NAMES = {
    "symbiknow-start", "symbiknow-writing", "symbiknow-storing", "symbiknow-searching",
    "symbiknow-organizing", "symbiknow-transferring", "symbiknow-removing",
    "symbiknow-projects", "symbiknow-thoughts", "symbiknow-memory",
}
TOOL_SHAPE = re.compile(r"`((?:list|get|read|resolve|remove|upload|download)_[a-z_]+)`")


def test_catalog_ships_every_skill():
    assert {skill["name"] for skill in catalog.list_skills()} == NAMES


def test_skills_reach_all_tools_and_name_only_real_ones(tmp_path):
    async def exercise():
        async with Client(server_parameters(str(tmp_path), storage_only=True)) as client:
            tools = {tool.name for tool in (await client.list_tools()).tools}
            text = "\n".join(catalog.read_skill(name)["content"] for name in NAMES)
            assert set(TOOL_SHAPE.findall(text)) <= tools
            assert all(f"`{tool}`" in text for tool in tools - {"list_skills"})
            assert len(client.instructions.split()) < 150
            assert "skill://symbiknow-start/SKILL.md" in client.instructions
            assert "read_skill" in client.instructions

            listed = await client.call_tool("list_skills", {})
            assert {s["name"] for s in listed.structured_content["skills"]} == NAMES
            read = await client.call_tool("read_skill", {"name": "symbiknow-start"})
            resource = await client.read_resource("skill://symbiknow-start/SKILL.md")
            assert read.structured_content["content"] == resource.contents[0].text
            template = await client.call_tool(
                "read_skill", {"name": "symbiknow-writing", "path": "assets/document-template.md"}
            )
            assert "Summary" in template.structured_content["content"]
            for bad in ({"name": "../symbiknow-start"}, {"name": "symbiknow-start", "path": "../catalog.py"}):
                assert (await client.call_tool("read_skill", bad)).is_error

    asyncio.run(exercise())


@pytest.mark.parametrize("tool", ["list_skills", "read_skill"])
def test_in_app_agents_can_read_skills(tool):
    from symbiknow.api.agents.symbiknow import INSTRUCTIONS, ProductTools

    registry = {item.name: item for item in ProductTools(None).registry()}
    assert tool in registry and registry[tool].kind == "server"
    assert tool in INSTRUCTIONS
