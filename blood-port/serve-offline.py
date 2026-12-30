#!/usr/bin/env python3
"""Build and serve the pinned Blood hybrid locally, without a live account.
Run from anywhere after downloading/checking out the experimental branch.
Requires Python 3 and Node.js; uses the committed WASM, not a compiler.
"""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import shutil
import re
import subprocess
import tempfile

PORT = Path(__file__).resolve().parent
ROOT = PORT.parent

class OfflineHandler(SimpleHTTPRequestHandler):
    def end_headers(self):
        # Block external CDN/scripts, network transports, and account access.
        # Inline original shell and local WASM are required. No real account.
        self.send_header("Content-Security-Policy",
            "default-src 'self' data: blob:; "
            "script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'; "
            "style-src 'self' 'unsafe-inline'; "
            "img-src 'self' data: blob:; font-src 'self' data:; "
            "media-src 'self' data: blob:; connect-src 'none'; "
            "object-src 'none'; frame-src 'none'; worker-src 'none'; base-uri 'none'")
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

def main():
    with tempfile.TemporaryDirectory(prefix="bbi-blood-") as temp:
        dst = Path(temp)
        (dst / "lib").mkdir()
        subprocess.run(["node", str(PORT / "build-preview.cjs"), str(ROOT / "index.html"),
                        str(dst / "index.html")], check=True)
        # Remove the pinned shell's remote font/CDN tags from this disposable
        # output only. The existing Three fallback loads lib/three.min.js.
        page = dst / "index.html"
        content = page.read_text(encoding="utf-8")
        content = re.sub(r'<link[^>]*href="https://fonts\.googleapis\.com[^"]*"[^>]*>', "", content)
        content = re.sub(r'<link[^>]*href="https://fonts\.gstatic\.com[^"]*"[^>]*>', "", content)
        content = re.sub(r'<script src="https://cdnjs\.cloudflare\.com/ajax/libs/three\.js/r128/three\.min\.js"></script>', "", content)
        page.write_text(content, encoding="utf-8")
        shutil.copyfile(ROOT / "tower.js", dst / "tower.js")
        shutil.copyfile(ROOT / "lib" / "three.min.js", dst / "lib" / "three.min.js")
        # Ephemeral localhost port: no shared origin with the production game.
        # Reloads persist in this origin until you stop; a restart gets a new one.
        with ThreadingHTTPServer(("127.0.0.1", 0), partial(OfflineHandler, directory=str(dst))) as server:
            print(f"Offline solo preview: http://127.0.0.1:{server.server_port}/", flush=True)
            print("Use a fresh browser profile. Do not connect an account. Ctrl-C stops the preview.", flush=True)
            try:
                server.serve_forever()
            except KeyboardInterrupt:
                pass
if __name__ == "__main__":
    main()
