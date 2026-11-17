"""Local launcher: Python 3, no third-party packages required."""
from functools import partial
from hashlib import sha256
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import json
import urllib.request
import webbrowser

ROOT = Path(__file__).resolve().parent
IDENTITY = sha256(str(ROOT).encode()).hexdigest()[:16]


class Handler(SimpleHTTPRequestHandler):
    def do_GET(self):
        if self.path == '/_neograd_status':
            data = json.dumps({'app': 'NeoGrad', 'root': IDENTITY}).encode()
            self.send_response(200)
            self.send_header('Content-Type', 'application/json')
            self.send_header('Content-Length', str(len(data)))
            self.end_headers()
            self.wfile.write(data)
        else:
            super().do_GET()

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

    def log_message(self, fmt, *args):
        if len(args) < 2 or str(args[1]) not in ('200', '304'):
            super().log_message(fmt, *args)


def main():
    handler = partial(Handler, directory=str(ROOT))
    port = 8765
    url = f'http://127.0.0.1:{port}/'
    try:
        server = ThreadingHTTPServer(('127.0.0.1', port), handler)
    except OSError:
        try:
            with urllib.request.urlopen(url + '_neograd_status', timeout=1) as response:
                info = json.load(response)
            if info.get('app') == 'NeoGrad' and info.get('root') == IDENTITY:
                print('Riftblade already running:', url)
                webbrowser.open(url)
                return
        except (OSError, ValueError):
            pass
        raise SystemExit('Port 8765 is busy. Close the previous launcher or application. '
                         'The address was NOT changed: your browser save stays on 127.0.0.1:8765. '
                         'Use profile JSON export/import to move to another browser or address.')
    print('NEOGRAD — Riftblade: Zero\n' + url + '\nKeep this window open. Ctrl+C stops the server.')
    webbrowser.open(url)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


if __name__ == '__main__':
    main()
