#!/usr/bin/env python3
"""Serve NotX Web locally and bridge its UI to the NotX Agent localhost gateway."""
from __future__ import annotations
import argparse
import base64
import http.client
import json
import mimetypes
import re
import os
import shlex
import shutil
import secrets
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parent
MAX_REQUEST_BYTES = 1_000_000
MAX_RESPONSE_BYTES = 2_000_000
AGENT_TIMEOUT_SECONDS = 120
BROWSER_STATUS_TIMEOUT_SECONDS = 2
BROWSER_STATUS_MAX_BYTES = 65536
SAFE_ROOT_FILES = {"index.html"}
CONTENT_SECURITY_POLICY = (
    "default-src 'self'; img-src 'self'; "
    "script-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'self'; "
    "form-action 'self'; base-uri 'none'; object-src 'none'; frame-ancestors 'none'"
)

class NotXWebServer(ThreadingHTTPServer):
    daemon_threads = True
    allow_reuse_address = True
    def __init__(self, address, handler, *, agent_port: int, browser_port: int, root: Path = ROOT):
        self.agent_port = int(agent_port)
        self.browser_port = int(browser_port)
        self.web_root = Path(root).resolve()
        super().__init__(address, handler)

class Handler(BaseHTTPRequestHandler):
    server_version = "NotXWeb"
    sys_version = ""

    def _send(
        self,
        status: int,
        body: bytes,
        content_type: str = "application/json; charset=utf-8",
        *,
        content_security_policy: str | None = None,
    ) -> None:
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("X-Frame-Options", "DENY")
        self.send_header("Content-Security-Policy", content_security_policy or CONTENT_SECURITY_POLICY)
        self.end_headers()
        try:
            self.wfile.write(body)
        except (BrokenPipeError, ConnectionResetError):
            pass

    def _send_json(self, status: int, payload: dict) -> None:
        self._send(status, json.dumps(payload, ensure_ascii=False).encode("utf-8"))

    def _local_origin_allowed(self) -> bool:
        host = self.headers.get("Host", "").strip().lower()
        port = self.server.server_port
        allowed_hosts = {f"127.0.0.1:{port}", f"localhost:{port}"}
        if host not in allowed_hosts:
            self._send_json(403, {"error": "untrusted_host"})
            return False
        origin = self.headers.get("Origin")
        if origin and origin.strip().lower() != "http://" + host:
            self._send_json(403, {"error": "cross_origin_request_blocked"})
            return False
        return True

    def _find_obscura_executable(self) -> Path | None:
        """Find an explicitly installed Obscura binary without downloading or executing it."""
        executable_name = "obscura.exe" if os.name == "nt" else "obscura"
        configured = os.environ.get("NOTX_OBSCURA_PATH", "").strip()
        candidates = [Path(configured).expanduser()] if configured else []
        installed_root = Path.home() / ".notx" / "engines" / "obscura" / "0.2.8"
        if installed_root.is_dir():
            candidates.extend(installed_root.rglob(executable_name))
        on_path = shutil.which("obscura")
        if on_path:
            candidates.append(Path(on_path))
        for candidate in candidates:
            try:
                resolved = candidate.resolve(strict=True)
                if resolved.is_file():
                    return resolved
            except OSError:
                continue
        return None

    def _obscura_status(self) -> None:
        """Read the local Obscura CDP version endpoint; never launches or controls a browser."""
        executable = self._find_obscura_executable()
        running = False
        version = None
        reported_browser = None
        try:
            connection = http.client.HTTPConnection("127.0.0.1", self.server.browser_port, timeout=BROWSER_STATUS_TIMEOUT_SECONDS)
            try:
                connection.request("GET", "/json/version", headers={"Accept": "application/json"})
                response = connection.getresponse()
                raw = response.read(BROWSER_STATUS_MAX_BYTES + 1)
                if response.status == 200 and len(raw) <= BROWSER_STATUS_MAX_BYTES:
                    payload = json.loads(raw.decode("utf-8"))
                    browser = payload.get("Browser") if isinstance(payload, dict) else None
                    websocket = payload.get("webSocketDebuggerUrl") if isinstance(payload, dict) else None
                    if isinstance(browser, str):
                        reported_browser = browser[:120]
                        # Obscura intentionally identifies as a Chrome-compatible CDP target.
                        # Require both the local Obscura executable and a loopback CDP socket.
                        if (executable is not None and browser.lower().startswith("chrome/")
                                and isinstance(websocket, str)
                                and websocket.startswith(f"ws://127.0.0.1:{self.server.browser_port}/")):
                            running = True
                            version = browser.split("/", 1)[1][:40]
            finally:
                connection.close()
        except (OSError, http.client.HTTPException, TimeoutError, UnicodeDecodeError, json.JSONDecodeError):
            pass
        self._send_json(200, {
            "engine": "Obscura",
            "installed": executable is not None,
            "running": running,
            "version": version,
            "reported_browser": reported_browser,
            "endpoint": f"http://127.0.0.1:{self.server.browser_port}",
            "binary_path": str(executable) if executable else None,
            "start_command": (
                f'& "{executable}" serve --port {self.server.browser_port}'
                if executable and os.name == "nt"
                else f"{shlex.quote(str(executable))} serve --port {self.server.browser_port}"
                if executable
                else f"obscura serve --port {self.server.browser_port}"
            ),
        })

    def _agent_request(self, method: str, path: str, body: bytes = b"", headers: dict | None = None) -> None:
        connection = http.client.HTTPConnection("127.0.0.1", self.server.agent_port, timeout=AGENT_TIMEOUT_SECONDS)
        try:
            connection.request(method, path, body=body, headers=headers or {})
            response = connection.getresponse()
            raw = response.read(MAX_RESPONSE_BYTES + 1)
            if len(raw) > MAX_RESPONSE_BYTES:
                self._send_json(502, {"error": "agent_response_too_large"})
                return
            self._send(response.status, raw, response.getheader("Content-Type", "application/json; charset=utf-8"))
        except (OSError, http.client.HTTPException, TimeoutError):
            self._send_json(502, {"error": "agent_gateway_unreachable"})
        finally:
            connection.close()

    def _serve_static(self) -> None:
        request_path = unquote(urlsplit(self.path).path)
        relative = "index.html" if request_path == "/" else request_path.lstrip("/")
        candidate = (self.server.web_root / relative).resolve()
        try:
            candidate.relative_to(self.server.web_root)
        except ValueError:
            self._send_json(403, {"error": "forbidden_path"})
            return
        allowed = relative in SAFE_ROOT_FILES or (relative.startswith("assets/") and candidate.is_file())
        if not allowed or not candidate.is_file():
            self._send_json(404, {"error": "not_found"})
            return
        try:
            data = candidate.read_bytes()
        except OSError:
            self._send_json(404, {"error": "not_found"})
            return
        content_type = mimetypes.guess_type(candidate.name)[0] or "application/octet-stream"
        if content_type.startswith("text/") or content_type in ("application/javascript", "application/json"):
            content_type += "; charset=utf-8"
        csp = None
        if content_type.startswith("text/html"):
            nonce = base64.b64encode(secrets.token_bytes(18)).decode('ascii')
            marker = b"<script>"
            if data.count(marker) != 1:
                self._send_json(500, {"error": "html_script_nonce_injection_failed"})
                return
            data = data.replace(marker, f'<script nonce="{nonce}">'.encode("ascii"), 1)
            csp = CONTENT_SECURITY_POLICY.replace(
                "script-src 'self'",
                f"script-src 'self' 'nonce-{nonce}'",
                1,
            )
        self._send(200, data, content_type, content_security_policy=csp)

    def _valid_agent_authorization(self) -> str | None:
        authorization = self.headers.get("Authorization", "")
        bearer = authorization[7:] if authorization.startswith("Bearer ") else ""
        if (not bearer or len(bearer) > 512
                or any(ord(ch) < 33 or ord(ch) > 126 for ch in bearer)):
            self._send_json(401, {"error": "agent_token_required"})
            return None
        return authorization

    def do_GET(self) -> None:
        if not self._local_origin_allowed():
            return
        parsed = urlsplit(self.path)
        path = parsed.path
        if path == "/api/agent/health":
            self._agent_request("GET", "/health")
        elif path == "/api/browser/status":
            self._obscura_status()
        elif (
            path in {
                "/api/agent/v1/conversations", "/api/agent/v1/runs",
                "/api/agent/v1/approvals", "/api/agent/v1/emergency-stop",
                "/api/agent/v1/browser/status",
            }
            or (path.startswith("/api/agent/v1/conversations/")
                and "/" not in path.removeprefix("/api/agent/v1/conversations/").strip("/"))
            or re.fullmatch(r"/api/agent/v1/runs/[0-9a-fA-F-]{36}(?:/events)?", path)
        ):
            authorization = self._valid_agent_authorization()
            if authorization:
                self._agent_request("GET", path.removeprefix("/api/agent") + (("?" + parsed.query) if parsed.query else ""),
                                    headers={"Authorization": authorization, "Accept": "application/json"})
        elif path.startswith("/api/agent/v1/approvals/"):
            approval_id=path.removeprefix("/api/agent/v1/approvals/")
            if not re.fullmatch(r"[0-9a-f]{32}", approval_id):
                self._send_json(404, {"error":"not_found"})
                return
            authorization=self._valid_agent_authorization()
            if authorization:
                self._agent_request("GET", path.removeprefix("/api/agent"),
                                    headers={"Authorization":authorization,"Accept":"application/json"})
        elif path.startswith("/api/"):
            self._send_json(404, {"error": "not_found"})
        else:
            self._serve_static()

    def do_DELETE(self) -> None:
        if not self._local_origin_allowed():
            return
        path = urlsplit(self.path).path
        prefix = "/api/agent/v1/conversations/"
        if not path.startswith(prefix) or not path[len(prefix):] or "/" in path[len(prefix):]:
            self._send_json(404, {"error": "not_found"})
            return
        authorization = self._valid_agent_authorization()
        if authorization:
            self._agent_request("DELETE", path.removeprefix("/api/agent"),
                                headers={"Authorization": authorization, "Accept": "application/json"})

    def do_POST(self) -> None:
        if not self._local_origin_allowed():
            return
        api_path = urlsplit(self.path).path
        allowed = (
            api_path in {
                "/api/agent/v1/chat/completions", "/api/agent/v1/conversations",
                "/api/agent/v1/objectives", "/api/agent/v1/runs",
                "/api/agent/v1/emergency-stop", "/api/agent/v1/provider/verify",
            }
            or re.fullmatch(r"/api/agent/v1/runs/[0-9a-fA-F-]{36}/cancel", api_path)
            or re.fullmatch(r"/api/agent/v1/approvals/[0-9a-f]{32}", api_path)
        )
        if not allowed:
            self._send_json(404, {"error": "not_found"})
            return
        authorization = self._valid_agent_authorization()
        if authorization is None:
            return
        if not self.headers.get("Content-Type", "").lower().startswith("application/json"):
            self._send_json(415, {"error": "application_json_required"})
            return
        raw_size = self.headers.get("Content-Length")
        if (len(self.headers.get_all("Content-Length", [])) != 1 or self.headers.get("Transfer-Encoding") is not None
                or not raw_size or not raw_size.isascii() or not raw_size.isdecimal() or len(raw_size) > 12):
            self._send_json(400, {"error": "invalid_content_length"})
            return
        size = int(raw_size)
        if size < 1:
            self._send_json(400, {"error": "invalid_body_size"})
            return
        if size > MAX_REQUEST_BYTES:
            self._send_json(413, {"error": "request_too_large"})
            return
        body = self.rfile.read(size)
        if len(body) != size:
            self._send_json(400, {"error": "incomplete_body"})
            return
        try:
            payload = json.loads(body.decode("utf-8"))
        except (ValueError, RecursionError):
            self._send_json(400, {"error": "invalid_json"})
            return
        if not isinstance(payload, dict):
            self._send_json(400, {"error": "object_required"})
            return
        if api_path == "/api/agent/v1/provider/verify":
            if payload or urlsplit(self.path).query:
                self._send_json(400, {"error": "invalid_provider_check"})
                return
            upstream_path = "/v1/provider/verify"
        elif api_path == "/api/agent/v1/chat/completions":
            if not isinstance(payload, dict) or not isinstance(payload.get("messages"), list):
                self._send_json(400, {"error": "messages_array_required"})
                return
            upstream_path = "/v1/chat/completions"
        elif api_path == "/api/agent/v1/runs":
            if (not isinstance(payload, dict) or "objective" not in payload
                    or set(payload) - {"objective", "project_id", "conversation_id"}):
                self._send_json(400, {"error": "invalid_objective"})
                return
            upstream_path = "/v1/runs"
        elif api_path == "/api/agent/v1/emergency-stop":
            if payload:
                self._send_json(400, {"error": "invalid_emergency_stop"})
                return
            upstream_path = "/v1/emergency-stop"
        elif re.fullmatch(r"/api/agent/v1/runs/[0-9a-fA-F-]{36}/cancel", api_path):
            if payload:
                self._send_json(400, {"error": "invalid_cancel_request"})
                return
            upstream_path = api_path.removeprefix("/api/agent")
        elif re.fullmatch(r"/api/agent/v1/approvals/[0-9a-f]{32}", api_path):
            if set(payload) != {"decision"} or payload.get("decision") not in ("approve", "deny"):
                self._send_json(400, {"error": "invalid_approval_decision"})
                return
            upstream_path = api_path.removeprefix("/api/agent")
        elif api_path == "/api/agent/v1/objectives":
            if (not isinstance(payload, dict) or "objective" not in payload
                    or set(payload) - {"objective", "project_id", "conversation_id"}):
                self._send_json(400, {"error": "invalid_objective"})
                return
            upstream_path = "/v1/objectives"
        else:
            if not isinstance(payload, dict) or set(payload) - {"title", "project_id"}:
                self._send_json(400, {"error": "invalid_conversation"})
                return
            upstream_path = "/v1/conversations"
        self._agent_request("POST", upstream_path, body=body, headers={
            "Authorization": authorization, "Content-Type": "application/json",
            "Accept": "application/json", "Content-Length": str(len(body)),
        })

    def log_message(self, fmt, *args) -> None:
        # Never log request bodies or Authorization headers.
        pass  # Request lines can include private query parameters.

def create_server(host: str = "127.0.0.1", port: int = 8787, agent_port: int = 8765, browser_port: int = 9222, root: Path = ROOT):
    if host not in ("127.0.0.1", "localhost"):
        raise ValueError("NotX Web server is localhost-only in this build.")
    if not 0 <= int(port) <= 65535:
        raise ValueError("Web port must be between 0 and 65535.")
    if not 1 <= int(agent_port) <= 65535:
        raise ValueError("Agent gateway port must be between 1 and 65535.")
    if not 1 <= int(browser_port) <= 65535:
        raise ValueError("Obscura CDP port must be between 1 and 65535.")
    return NotXWebServer(("127.0.0.1", int(port)), Handler, agent_port=int(agent_port), browser_port=int(browser_port), root=root)

def main() -> int:
    parser = argparse.ArgumentParser(description="Run NotX Web with its local NotX Agent bridge.")
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=8787)
    parser.add_argument("--agent-port", type=int, default=8765)
    parser.add_argument("--browser-port", type=int, default=9222)
    args = parser.parse_args()
    try:
        server = create_server(args.host, args.port, args.agent_port, args.browser_port)
    except ValueError as exc:
        parser.error(str(exc))
    print(f"NotX Web: http://127.0.0.1:{server.server_port}")
    print(f"NotX Agent bridge target: 127.0.0.1:{server.agent_port}")
    print(f"Obscura CDP status target: 127.0.0.1:{server.browser_port}")
    print("Loopback only. The UI token is held in page memory and is not stored by this server.")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nNotX Web stopped.")
    finally:
        server.server_close()
    return 0

if __name__ == "__main__":
    raise SystemExit(main())
