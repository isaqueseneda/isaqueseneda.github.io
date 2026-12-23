"""Dev only: serves the site on 127.0.0.1:8931 without caching, and lets the bench save pictures into images/3d (PUT)."""
import http.server, os
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]; OK = ROOT / "images/3d"; os.chdir(ROOT)
class H(http.server.SimpleHTTPRequestHandler):
    def end_headers(self): self.send_header("Cache-Control", "no-store"); super().end_headers()
    def log_message(self, *a): pass
    def do_PUT(self):
        p = (ROOT / self.path.lstrip("/")).resolve()
        if OK not in p.parents or p.suffix != ".webp": return self.send_error(403)
        p.write_bytes(self.rfile.read(int(self.headers["Content-Length"]))); self.send_response(204); self.end_headers()
http.server.ThreadingHTTPServer(("127.0.0.1", 8931), H).serve_forever()
