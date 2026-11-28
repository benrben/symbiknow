"""Brain mode transports: who is calling, the key admin API, and the MCP middleware that carries the caller to tools.

The rules live in symbiknow.brain.access; this module only resolves the caller from the Authorization and
X-Brain-Actor headers. Brain mode off: every function here is inert and Ben's app is unchanged.

How the caller reaches a tool over streamable HTTP: the MCP session may run in a task started by the first request, so
a contextvar set by ASGI middleware does not follow later requests. The SDK hands every message its own Starlette
request (ServerRequestContext.request), so mcp_middleware (an MCPServer middleware) resolves the principal from THAT
request's headers and installs it around call_next. Sync tools then run in worker threads via anyio, which copies the
context, so they see the same principal.
"""

from __future__ import annotations

import json

from mcp.shared.exceptions import MCPError
from mcp_types import INVALID_REQUEST
from starlette.datastructures import Headers
from starlette.requests import Request
from starlette.responses import JSONResponse
from starlette.routing import Route

from symbiknow.brain import access, keys
from symbiknow.brain.config import brain_mode

OPEN_PATHS = frozenset({"/health"})  # owned by the packaging layer; never authenticated
LOOPBACK = frozenset({"127.0.0.1", "::1", "::ffff:127.0.0.1"})
MAX_BODY = 64 * 1024


def loopback(scope) -> bool:
    client = scope.get("client")
    return bool(client) and client[0] in LOOPBACK


def admin_request(scope) -> bool:
    """Brain mode, a loopback client and the admin bearer token: FA's host server, proxying the UI API."""
    return (brain_mode() and loopback(scope)
            and access.is_admin_secret(access.bearer(Headers(scope=scope))))


def _requirement(path: str) -> str | None:
    """"admin" or "any" (an active key or the admin) for protected paths; None for paths this layer leaves alone."""
    if path in OPEN_PATHS:
        return None
    if path == "/mcp" or path.startswith("/mcp/"):
        return "any"
    if path.startswith(("/api/", "/brain/", "/agent-mcp/")) or path in ("/api", "/brain"):
        return "admin"
    return None


class BrainAccess:
    """401 without a valid, unrevoked bearer; keys reach /mcp only; the admin token reaches everything, locally."""

    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        if scope["type"] not in ("http", "websocket") or not brain_mode():
            return await self.app(scope, receive, send)
        need = _requirement(scope["path"])
        if need is None:
            return await self.app(scope, receive, send)
        principal = access.resolve(Headers(scope=scope))
        failure = None
        if principal is None:
            failure = (401, "A valid Authorization: Bearer key is required")
        elif need == "admin" and not principal.admin:
            failure = (403, "This route needs the admin token; keys may only use /mcp")
        elif need == "admin" and not loopback(scope):
            failure = (403, "The admin token is only accepted from this machine")
        if failure:
            if scope["type"] == "websocket":
                return await send({"type": "websocket.close", "code": 1008})
            headers = {"WWW-Authenticate": "Bearer"} if failure[0] == 401 else {}
            return await JSONResponse({"error": failure[1]}, status_code=failure[0], headers=headers)(scope, receive, send)
        scope["brain_principal"] = principal
        with access.use(principal):
            await self.app(scope, receive, send)


async def mcp_middleware(ctx, call_next):
    """Run each MCP message as the caller named by that message's own HTTP request (see the module note)."""
    if not brain_mode():
        return await call_next(ctx)
    request = ctx.request
    if request is None:
        # No HTTP request means stdio or an in-process client: the caller started this process and already owns the
        # data directory, so it acts as the admin. Every HTTP message (both transports) carries its request.
        principal = access.Principal(access.ADMIN, admin=True)
    else:
        principal = access.resolve(request.headers)
    if principal is None:
        raise MCPError(code=INVALID_REQUEST, message="Authentication required: send Authorization: Bearer <key>")
    with access.use(principal):
        return await call_next(ctx)


# --- admin API for keys: POST/GET /brain/keys, DELETE /brain/keys/{name} -------------------------------------


def _data_dir():
    from symbiknow.core.application import current_application

    return current_application().DATA_DIR


def _error(message, status):
    return JSONResponse({"error": message}, status_code=status)


async def create_key(request: Request):
    if not brain_mode():
        return _error("Not found", 404)
    body = bytearray()
    async for chunk in request.stream():
        body.extend(chunk)
        if len(body) > MAX_BODY:
            return _error("Request too large", 413)
    try:
        fields = json.loads(body or b"{}")
    except ValueError:
        return _error("Send a JSON object: {name, read_folders, write_folders, can_delete}", 400)
    allowed = {"name", "read_folders", "write_folders", "can_delete"}
    if not isinstance(fields, dict) or set(fields) - allowed or "name" not in fields:
        return _error("Send a JSON object with name and optionally read_folders, write_folders, can_delete", 400)
    try:
        created = keys.create(_data_dir(), fields["name"], fields.get("read_folders"), fields.get("write_folders"),
                              fields.get("can_delete", False))
    except keys.DuplicateKey as error:
        return _error(str(error), 409)
    except keys.InvalidKeyRequest as error:
        return _error(str(error), 400)
    return JSONResponse(created, status_code=201, headers={"Cache-Control": "no-store"})


async def list_keys(request: Request):
    if not brain_mode():
        return _error("Not found", 404)
    return JSONResponse({"keys": keys.listing(_data_dir())})


async def revoke_key(request: Request):
    if not brain_mode():
        return _error("Not found", 404)
    try:
        return JSONResponse(keys.revoke(_data_dir(), request.path_params["name"]))
    except keys.UnknownKey as error:
        return _error(str(error), 404)


def routes():
    return [
        Route("/brain/keys", create_key, methods=["POST"]),
        Route("/brain/keys", list_keys, methods=["GET"]),
        Route("/brain/keys/{name}", revoke_key, methods=["DELETE"]),
    ]
