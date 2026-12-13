from __future__ import annotations
import http.client
import json
import re
import threading
import tempfile
import unittest
from unittest.mock import patch
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from server import create_server

received = {}
class FakeAgentHandler(BaseHTTPRequestHandler):
    def _send(self, status, payload):
        body=json.dumps(payload).encode()
        self.send_response(status); self.send_header("Content-Type","application/json")
        self.send_header("Content-Length",str(len(body))); self.end_headers(); self.wfile.write(body)
    def do_GET(self):
        received["path"]=self.path
        received["authorization"]=self.headers.get("Authorization")
        if self.path=="/health": self._send(200,{"status":"ok","agent":"NotX"})
        elif self.path.startswith("/v1/conversations"):
            self._send(200,{"data":[]})
        elif self.path.startswith("/v1/runs"):
            self._send(200,{"run":{"id":"11111111-1111-4111-8111-111111111111","status":"running"},"events":[]})
        elif self.path.startswith("/v1/approvals"):
            self._send(200,{"approvals":[]})
        elif self.path=="/v1/emergency-stop":
            self._send(200,{"stopped":False})
        elif self.path=="/v1/browser/status":
            self._send(200,{"engine":"Obscura","version":"0.2.8","binary_verified":True,
                            "tools_enabled":True,"access_mode":"custom","ready":True})
        else: self._send(404,{"error":"not_found"})
    def do_POST(self):
        received["path"]=self.path
        received["authorization"]=self.headers.get("Authorization")
        received["body"]=json.loads(self.rfile.read(int(self.headers["Content-Length"])))
        if self.path=="/v1/conversations":
            self._send(201,{"data":{"id":"conv-1","title":"New conversation","messages":[]}})
        elif self.path=="/v1/objectives":
            self._send(202,{"run":{"id":"11111111-1111-4111-8111-111111111111","conversation_id":"conv-1","status":"queued"}})
        elif self.path=="/v1/runs":
            self._send(202,{"run":{"id":"11111111-1111-4111-8111-111111111111","status":"queued"}})
        elif self.path=="/v1/emergency-stop":
            self._send(200,{"status":"stopped","latched":True})
        elif self.path.endswith("/cancel"):
            self._send(202,{"status":"cancellation_requested","cancellation_requested":True})
        elif self.path.startswith("/v1/approvals/"):
            self._send(200,{"status":"approved"})
        else:
            self._send(200,{"id":"notx-test","choices":[{"message":{"role":"assistant","content":"Live local Agent test reply"}}]})
    def do_DELETE(self):
        received["path"]=self.path
        received["authorization"]=self.headers.get("Authorization")
        self._send(200,{"deleted":True,"id":"conv-1"})
    def log_message(self,fmt,*args): pass

class FakeObscuraHandler(BaseHTTPRequestHandler):
    def do_GET(self):
        body=json.dumps({"Browser":"Chrome/145.0.0.0","Protocol-Version":"1.3","webSocketDebuggerUrl":f"ws://127.0.0.1:{self.server.server_port}/devtools/browser"}).encode()
        self.send_response(200); self.send_header("Content-Type","application/json")
        self.send_header("Content-Length",str(len(body))); self.end_headers(); self.wfile.write(body)
    def log_message(self,fmt,*args): pass

class BridgeTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.agent=ThreadingHTTPServer(("127.0.0.1",0),FakeAgentHandler)
        cls.agent_thread=threading.Thread(target=cls.agent.serve_forever,daemon=True);cls.agent_thread.start()
        cls.browser=ThreadingHTTPServer(("127.0.0.1",0),FakeObscuraHandler)
        cls.browser_thread=threading.Thread(target=cls.browser.serve_forever,daemon=True);cls.browser_thread.start()
        cls.web=create_server(port=0,agent_port=cls.agent.server_port,browser_port=cls.browser.server_port,root=Path(__file__).resolve().parents[1])
        cls.web_thread=threading.Thread(target=cls.web.serve_forever,daemon=True);cls.web_thread.start()
        cls.web_port=cls.web.server_port
    @classmethod
    def tearDownClass(cls):
        cls.web.shutdown();cls.web.server_close();cls.web_thread.join(timeout=3)
        cls.agent.shutdown();cls.agent.server_close();cls.agent_thread.join(timeout=3)
        cls.browser.shutdown();cls.browser.server_close();cls.browser_thread.join(timeout=3)
    def request(self,method,path,body=None,headers=None):
        conn=http.client.HTTPConnection("127.0.0.1",self.web_port,timeout=4)
        conn.request(method,path,body=body,headers=headers or {})
        response=conn.getresponse();raw=response.read();status=response.status
        ctype=response.getheader("Content-Type","");conn.close()
        return status,raw,ctype
    def test_static_index_is_served(self):
        status,body,ctype=self.request("GET","/")
        self.assertEqual(status,200);self.assertIn(b"NotX Web",body);self.assertIn("text/html",ctype)
    def test_security_headers_restrict_active_content(self):
        conn=http.client.HTTPConnection("127.0.0.1",self.web_port,timeout=4)
        conn.request("GET","/")
        response=conn.getresponse()
        self.assertEqual(response.status,200)
        csp=response.getheader("Content-Security-Policy","")
        response_body=response.read()
        self.assertIn("default-src 'self'",csp)
        self.assertIn("connect-src 'self'",csp)
        self.assertIn("img-src 'self'",csp)
        self.assertIn("object-src 'none'",csp)
        self.assertIn("frame-ancestors 'none'",csp)
        script_policy=re.search(r"script-src ([^;]+)",csp)
        self.assertIsNotNone(script_policy)
        self.assertNotIn("unsafe-inline",script_policy.group(1))
        self.assertNotIn("unsafe-eval",csp)
        nonce=re.search(r"nonce-([^' ]+)",script_policy.group(1))
        self.assertIsNotNone(nonce)
        self.assertIn(f'<script nonce="{nonce.group(1)}">'.encode(),response_body)
        self.assertEqual(response.getheader("X-Content-Type-Options"),"nosniff")
        self.assertEqual(response.getheader("X-Frame-Options"),"DENY")
        conn.close()

    def test_api_health_is_proxied_to_loopback_agent(self):
        status,body,_=self.request("GET","/api/agent/health")
        self.assertEqual(status,200);self.assertEqual(json.loads(body)["agent"],"NotX")
    def test_browser_status_detects_obscura_cdp_without_starting_it(self):
        with tempfile.TemporaryDirectory() as temp:
            executable=Path(temp)/"obscura"
            executable.write_text("test executable",encoding="utf-8")
            with patch("server.shutil.which",return_value=str(executable)):
                status,body,_=self.request("GET","/api/browser/status")
            self.assertEqual(status,200)
            data=json.loads(body)
            self.assertEqual(data["engine"],"Obscura")
            self.assertTrue(data["running"])
            self.assertEqual(data["version"],"145.0.0.0")
            self.assertEqual(data["reported_browser"],"Chrome/145.0.0.0")
            self.assertEqual(data["binary_path"],str(executable.resolve()))
            self.assertIn(str(executable.resolve()),data["start_command"])
            self.assertIn(f"serve --port {self.browser.server_port}",data["start_command"])
            self.assertEqual(data["endpoint"],f"http://127.0.0.1:{self.browser.server_port}")

    def test_chat_rejects_missing_token_before_forwarding(self):
        received.clear();payload=json.dumps({"messages":[{"role":"user","content":"hello"}]})
        status,body,_=self.request("POST","/api/agent/v1/chat/completions",payload,{"Content-Type":"application/json"})
        self.assertEqual(status,401);self.assertEqual(json.loads(body)["error"],"agent_token_required")
        self.assertNotIn("path",received)
    def test_chat_forwards_token_and_history(self):
        received.clear();payload=json.dumps({"messages":[{"role":"user","content":"first"},{"role":"assistant","content":"answer"},{"role":"user","content":"follow up"}]})
        status,body,_=self.request("POST","/api/agent/v1/chat/completions",payload,{"Authorization":"Bearer bridge-test-token","Content-Type":"application/json"})
        self.assertEqual(status,200);self.assertEqual(received["path"],"/v1/chat/completions")
        self.assertEqual(received["authorization"],"Bearer bridge-test-token")
        self.assertEqual(len(received["body"]["messages"]),3)
        self.assertEqual(json.loads(body)["choices"][0]["message"]["content"],"Live local Agent test reply")
    def test_conversation_list_requires_token_and_forwards_query(self):
        received.clear()
        status,body,_=self.request("GET","/api/agent/v1/conversations?project_id=demo&limit=5")
        self.assertEqual(status,401)
        self.assertNotIn("path",received)
        status,body,_=self.request("GET","/api/agent/v1/conversations?project_id=demo&limit=5",
            headers={"Authorization":"Bearer bridge-test-token"})
        self.assertEqual(status,200)
        self.assertEqual(received["path"],"/v1/conversations?project_id=demo&limit=5")
        self.assertEqual(received["authorization"],"Bearer bridge-test-token")

    def test_persistent_objective_is_allowlisted_and_forwarded(self):
        received.clear()
        payload=json.dumps({"objective":"build feature","project_id":"demo","conversation_id":"conv-1"})
        status,body,_=self.request("POST","/api/agent/v1/objectives",payload,
            {"Authorization":"Bearer bridge-test-token","Content-Type":"application/json"})
        self.assertEqual(status,202)
        self.assertEqual(received["path"],"/v1/objectives")
        self.assertEqual(received["body"],{"objective":"build feature","project_id":"demo","conversation_id":"conv-1"})
        self.assertEqual(json.loads(body)["run"]["status"],"queued")

    def test_conversation_create_and_delete_are_allowlisted(self):
        received.clear()
        payload=json.dumps({"title":"Web chat","project_id":"demo"})
        status,body,_=self.request("POST","/api/agent/v1/conversations",payload,
            {"Authorization":"Bearer bridge-test-token","Content-Type":"application/json"})
        self.assertEqual(status,201)
        self.assertEqual(received["path"],"/v1/conversations")
        self.assertEqual(received["body"],{"title":"Web chat","project_id":"demo"})
        status,body,_=self.request("DELETE","/api/agent/v1/conversations/conv-1",
            headers={"Authorization":"Bearer bridge-test-token"})
        self.assertEqual(status,200)
        self.assertEqual(received["path"],"/v1/conversations/conv-1")
        self.assertEqual(json.loads(body)["deleted"],True)

    def test_async_run_api_requires_token_and_forwards_objective(self):
        received.clear()
        payload=json.dumps({"objective":"inspect safely","project_id":"demo"})
        status,body,_=self.request("POST","/api/agent/v1/runs",payload,
            {"Authorization":"Bearer bridge-test-token","Content-Type":"application/json"})
        self.assertEqual(status,202)
        self.assertEqual(received["path"],"/v1/runs")
        self.assertEqual(received["authorization"],"Bearer bridge-test-token")
        self.assertEqual(received["body"],{"objective":"inspect safely","project_id":"demo"})

    def test_run_status_and_events_are_allowlisted(self):
        received.clear()
        run_id="11111111-1111-4111-8111-111111111111"
        status,body,_=self.request("GET","/api/agent/v1/runs/"+run_id+"?after_id=4",
            headers={"Authorization":"Bearer bridge-test-token"})
        self.assertEqual(status,200)
        self.assertEqual(received["path"],"/v1/runs/"+run_id+"?after_id=4")
        self.assertEqual(received["authorization"],"Bearer bridge-test-token")
        status,body,_=self.request("GET","/api/agent/v1/runs/"+run_id+"/events?after_id=4",
            headers={"Authorization":"Bearer bridge-test-token"})
        self.assertEqual(status,200)
        self.assertEqual(received["path"],"/v1/runs/"+run_id+"/events?after_id=4")

    def test_browser_readiness_status_is_forwarded_to_authenticated_agent(self):
        received.clear()
        status,body,_=self.request("GET","/api/agent/v1/browser/status",
            headers={"Authorization":"Bearer bridge-test-token"})
        self.assertEqual(status,200)
        self.assertEqual(received["path"],"/v1/browser/status")
        self.assertEqual(received["authorization"],"Bearer bridge-test-token")
        self.assertTrue(json.loads(body)["ready"])

    def test_approval_cancel_and_emergency_stop_routes_are_allowlisted(self):
        received.clear()
        run_id="11111111-1111-4111-8111-111111111111"
        status,body,_=self.request("POST","/api/agent/v1/runs/"+run_id+"/cancel","{}",
            {"Authorization":"Bearer bridge-test-token","Content-Type":"application/json"})
        self.assertEqual(status,202)
        self.assertEqual(received["path"],"/v1/runs/"+run_id+"/cancel")
        approval_id="a"*32
        status,body,_=self.request("POST","/api/agent/v1/approvals/"+approval_id,
            json.dumps({"decision":"approve"}),
            {"Authorization":"Bearer bridge-test-token","Content-Type":"application/json"})
        self.assertEqual(status,200)
        self.assertEqual(received["path"],"/v1/approvals/"+approval_id)
        status,body,_=self.request("POST","/api/agent/v1/emergency-stop","{}",
            {"Authorization":"Bearer bridge-test-token","Content-Type":"application/json"})
        self.assertEqual(status,200)
        self.assertEqual(received["path"],"/v1/emergency-stop")
        self.assertEqual(json.loads(body)["latched"],True)

    def test_approval_route_rejects_invalid_decision_without_forwarding(self):
        received.clear()
        status,body,_=self.request("POST","/api/agent/v1/approvals/"+("b"*32),
            json.dumps({"decision":"maybe"}),
            {"Authorization":"Bearer bridge-test-token","Content-Type":"application/json"})
        self.assertEqual(status,400)
        self.assertNotIn("path",received)

    def test_provider_check_and_control_routes_require_json_objects(self):
        headers = {"Authorization":"Bearer bridge-test-token", "Content-Type":"application/json"}
        path = "/api/agent/v1/provider/verify"
        self.assertEqual(self.request("POST", path, "{}", headers)[0], 200)
        self.assertEqual(received["path"], "/v1/provider/verify")
        received.clear()
        for route, body in [(path, '{"model":"other"}'), (path, '[]'),
                            ("/api/agent/v1/emergency-stop", 'null'),
                            ("/api/agent/v1/approvals/" + "a"*32, '["decision"]')]:
            self.assertEqual(self.request("POST", route, body, headers)[0], 400)
        self.assertFalse(received)

    def test_unlisted_api_route_is_closed(self):
        status,body,_=self.request("POST","/api/arbitrary","{}")
        self.assertEqual(status,404);self.assertEqual(json.loads(body)["error"],"not_found")
    def test_non_loopback_bind_is_rejected(self):
        with self.assertRaises(ValueError): create_server(host="0.0.0.0",port=8787,agent_port=8765)

    def test_untrusted_host_header_is_rejected(self):
        status,body,_=self.request("GET","/",headers={"Host":"attacker.example"})
        self.assertEqual(status,403)
        self.assertEqual(json.loads(body)["error"],"untrusted_host")
    def test_cross_origin_request_is_rejected(self):
        status,body,_=self.request("GET","/",headers={"Origin":"https://attacker.example"})
        self.assertEqual(status,403)
        self.assertEqual(json.loads(body)["error"],"cross_origin_request_blocked")
    def test_same_origin_health_request_is_allowed(self):
        origin=f"http://127.0.0.1:{self.web_port}"
        status,body,_=self.request("GET","/api/agent/health",headers={"Origin":origin})
        self.assertEqual(status,200)
        self.assertEqual(json.loads(body)["agent"],"NotX")

if __name__=="__main__": unittest.main()
