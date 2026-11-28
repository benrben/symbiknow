"""A real client sees skills through SEP-2640 and can verify the bytes it reads."""

import hashlib

import pytest
from mcp import Client
from mcp.server import MCPServer
from mcp.shared.exceptions import MCPError
from mcp_types import Request, RequestParams, Result
from pydantic import ConfigDict

from symbiknow.api.skills import skills_extension

SKILL = "---\nname: good-skill\ndescription: Use for tests.\nlicense: MIT\n---\n# Hi\n"


class Params(RequestParams):
    model_config = ConfigDict(extra="allow")


class Reply(Result):
    model_config = ConfigDict(extra="allow")


@pytest.fixture
def server(tmp_path):
    folder = tmp_path / "good-skill"
    (folder / "assets").mkdir(parents=True)
    (folder / "SKILL.md").write_text(SKILL)
    (folder / "assets/template.md").write_text("# Template\n")
    return MCPServer("test", extensions=[skills_extension(tmp_path)])


async def send(client, method, **params):
    request = Request[Params, str](method=method, params=Params(**params))
    return (await client.session.send_request(request, Reply)).model_dump(by_alias=True)


async def test_capability_and_entries(server):
    async with Client(server) as client:
        capabilities = client.server_capabilities
        assert "io.modelcontextprotocol/skills" in capabilities.extensions
        assert capabilities.resources is not None
        listed = await send(client, "skills/list")
        entry = listed["skills"][0]
        assert entry["uri"] == "skill://good-skill/SKILL.md"
        assert entry["frontmatter"] == {"name": "good-skill", "description": "Use for tests.", "license": "MIT"}
        assert [item["uri"] for item in entry["resources"]] == [
            "skill://good-skill/SKILL.md", "skill://good-skill/assets/template.md"]
        fetched = await send(client, "skills/get", uri=entry["uri"])
        assert fetched["skill"] == entry


async def test_unknown_uri_is_invalid_params(server):
    async with Client(server) as client:
        with pytest.raises(MCPError) as error:
            await send(client, "skills/get", uri="skill://missing/SKILL.md")
        assert error.value.error.code == -32602


async def test_read_bytes_match_the_manifest(server):
    async with Client(server) as client:
        entry = (await send(client, "skills/list"))["skills"][0]
        for item in entry["resources"]:
            content = (await client.read_resource(item["uri"])).contents[0]
            raw = content.text.encode()
            assert len(raw) == item["size"]
            assert "sha256:" + hashlib.sha256(raw).hexdigest() == item["digest"]


async def test_reports_caching_only_on_versions_that_define_it(server):
    from types import SimpleNamespace

    extension = server._extensions[0]
    modern = await extension._list(SimpleNamespace(protocol_version="2026-07-28"), None)
    legacy = await extension._list(SimpleNamespace(protocol_version="2025-11-25"), None)
    assert (modern["ttlMs"], modern["cacheScope"]) == (0, "private")
    assert "ttlMs" not in legacy and "cacheScope" not in legacy
