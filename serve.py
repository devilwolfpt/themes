#!/usr/bin/env python3
"""Servidor local com CORS aberto, para testar a API antes de publicar.
   python serve.py [porta]   →  http://localhost:8080
"""
import sys
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

class H(SimpleHTTPRequestHandler):
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map, ".svg": "image/svg+xml", ".json": "application/json", ".js": "text/javascript", ".css": "text/css"}
    def end_headers(self):
        self.send_header("Access-Control-Allow-Origin", "*")
        super().end_headers()

port = int(sys.argv[1]) if len(sys.argv) > 1 else 8080
print(f"A servir em http://localhost:{port}  (Ctrl+C para parar)")
ThreadingHTTPServer(("", port), H).serve_forever()
