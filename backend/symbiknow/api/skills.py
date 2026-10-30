"""SEP-2640 skills over MCP, on the extension interface of the pinned SDK.

The SDK documents its own Skills module, but the pinned release lacks it; this thin
adapter keeps the same wire methods, so it can be replaced without moving any skill.
"""

import mimetypes

from mcp.server.extension import Extension, MethodBinding, ResourceBinding
from mcp.server.mcpserver.resources import BinaryResource, TextResource
from mcp.shared.exceptions import MCPError
from mcp.types import INVALID_PARAMS, PaginatedRequestParams, RequestParams
from mcp_types.version import is_version_at_least

from symbiknow.skills.catalog import ROOT, load_catalog

CACHING_VERSION = "2026-07-28"


class GetSkillParams(RequestParams):
    uri: str


def _result(ctx, **fields):
    caching = {"ttlMs": 0, "cacheScope": "private"}
    return {"resultType": "complete", **fields,
            **(caching if is_version_at_least(ctx.protocol_version, CACHING_VERSION) else {})}


def _resource(item):
    mime = "text/markdown" if item.path.endswith(".md") else (
        mimetypes.guess_type(item.path)[0] or "application/octet-stream")
    try:
        return TextResource(uri=item.uri, name=item.path, mime_type=mime, text=item.content.decode("utf-8"))
    except UnicodeDecodeError:
        return BinaryResource(uri=item.uri, name=item.path, mime_type=mime, data=item.content)


class SkillsExtension(Extension):
    identifier = "io.modelcontextprotocol/skills"

    def __init__(self, root=ROOT):
        self.skills = load_catalog(root)

    def resources(self):
        return [ResourceBinding(_resource(item)) for skill in self.skills.values() for item in skill.files]

    def methods(self):
        return [MethodBinding("skills/list", PaginatedRequestParams, self._list),
                MethodBinding("skills/get", GetSkillParams, self._get)]

    async def _list(self, ctx, params):
        return _result(ctx, skills=[skill.entry() for skill in self.skills.values()])

    async def _get(self, ctx, params):
        for skill in self.skills.values():
            if skill.uri == params.uri:
                return _result(ctx, skill=skill.entry())
        raise MCPError(code=INVALID_PARAMS, message=f"Unknown skill: {params.uri}")


def skills_extension(root=ROOT):
    return SkillsExtension(root)
