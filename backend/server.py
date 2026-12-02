"""Minimal stdlib HTTP API for the rexPay demo. Run: python3 server.py"""
import json
from http.server import BaseHTTPRequestHandler, HTTPServer

from rexpay_api.risk import Payment
from rexpay_api.store import Store

store = Store()
KNOWN = ["ravi", "amma"]
FLAGGED = ["fake-bank-support", "lottery-claim"]


class Handler(BaseHTTPRequestHandler):
    def _send(self, code, body):
        data = json.dumps(body).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()
        self.wfile.write(data)

    def do_OPTIONS(self):
        self._send(204, {})

    def do_GET(self):
        store.tick()
        if self.path == "/payments":
            self._send(200, {"locked": store.locked, "payments": list(store.payments.values())})
        else:
            self._send(404, {"error": "not found"})

    def do_POST(self):
        length = int(self.headers.get("Content-Length", 0))
        body = json.loads(self.rfile.read(length) or b"{}")
        if self.path == "/pay":
            p = Payment(
                amount=float(body["amount"]),
                payee_id=body["payee_id"],
                hour=int(body.get("hour", 12)),
                user_avg_amount=float(body.get("user_avg_amount", 1000)),
                known_payees=KNOWN,
                flagged_payees=FLAGGED,
                payments_last_hour=int(body.get("payments_last_hour", 0)),
                screen_share_active=bool(body.get("screen_share_active", False)),
                safety_answer=body.get("safety_answer", ""),
            )
            self._send(200, store.submit(p))
        elif self.path == "/confirm":
            self._send(200, store.confirm(body["id"]) or {"error": "unknown id"})
        elif self.path == "/guardian/approve":
            self._send(200, store.guardian_approve(body["id"]) or {"error": "unknown id"})
        elif self.path == "/guardian/reject":
            self._send(200, store.guardian_reject(body["id"]) or {"error": "unknown id"})
        elif self.path == "/panic":
            self._send(200, store.panic())
        elif self.path == "/unlock":
            self._send(200, store.unlock())
        else:
            self._send(404, {"error": "not found"})


if __name__ == "__main__":
    print("rexPay API on http://0.0.0.0:8000")
    HTTPServer(("0.0.0.0", 8000), Handler).serve_forever()
