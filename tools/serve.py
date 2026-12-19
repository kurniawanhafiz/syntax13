#!/usr/bin/env python3
"""Server lokal yang meniru Vercel (cleanUrls): alamat tanpa .html dan halaman 404.html.

Pakai:  python tools/serve.py          (lalu buka http://localhost:8000)
        python tools/serve.py 9000     (port lain)
"""
import functools
import http.server
import os
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


class Handler(http.server.SimpleHTTPRequestHandler):
    def translate_path(self, path):
        local = super().translate_path(path)
        # /tentang -> tentang.html (seperti Vercel)
        if not os.path.exists(local) and os.path.exists(local + '.html'):
            return local + '.html'
        return local

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')  # selalu ambil versi terbaru saat mengembangkan
        super().end_headers()

    def send_error(self, code, message=None, explain=None):
        page = ROOT / '404.html'
        if code != 404 or not page.exists():
            return super().send_error(code, message, explain)
        body = page.read_bytes()
        self.send_response(404)
        self.send_header('Content-Type', 'text/html; charset=utf-8')
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        if self.command != 'HEAD':
            self.wfile.write(body)


if __name__ == '__main__':
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
    handler = functools.partial(Handler, directory=str(ROOT))
    with http.server.ThreadingHTTPServer(('0.0.0.0', port), handler) as server:
        print(f'Syntax 13 berjalan di http://localhost:{port}  (Ctrl+C untuk berhenti)')
        print('Dari HP di Wi-Fi yang sama: http://<IP-laptop>:%d' % port)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            print('\nBerhenti.')
