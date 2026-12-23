"""Dev only: serves the site on 127.0.0.1:8931 without caching."""
import http.server, os
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]; os.chdir(ROOT)
class H(http.server.SimpleHTTPRequestHandler):
    def end_headers(self): self.send_header("Cache-Control", "no-store"); super().end_headers()
    def log_message(self, *a): pass
http.server.ThreadingHTTPServer(("127.0.0.1", 8931), H).serve_forever()
