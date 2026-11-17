"""Run with: python -m unittest discover -s tests -p test_launcher.py"""
from functools import partial
from http.server import ThreadingHTTPServer
from pathlib import Path
from threading import Thread
import importlib.util
import json
import os
import tempfile
import unittest
from unittest.mock import patch
import urllib.request

PROJECT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('neograd_launcher', PROJECT / 'start.py')
launcher = importlib.util.module_from_spec(spec)
spec.loader.exec_module(launcher)


class LauncherTest(unittest.TestCase):
    def test_serves_project_from_other_working_directory_without_cache(self):
        server = ThreadingHTTPServer(('127.0.0.1', 0), partial(launcher.Handler, directory=str(PROJECT)))
        thread = Thread(target=server.serve_forever, daemon=True)
        thread.start()
        previous = Path.cwd()
        try:
            with tempfile.TemporaryDirectory(prefix='neograd test ') as directory:
                os.chdir(directory)
                url = f'http://127.0.0.1:{server.server_port}'
                with urllib.request.urlopen(url + '/') as response:
                    self.assertIn('RIFTBLADE: ZERO', response.read().decode())
                    self.assertEqual(response.headers['Cache-Control'], 'no-store')
                with urllib.request.urlopen(url + '/_neograd_status') as response:
                    data = json.load(response)
                    self.assertEqual(data, {'app': 'NeoGrad', 'root': launcher.IDENTITY})
        finally:
            os.chdir(previous)
            server.shutdown()
            server.server_close()
            thread.join(timeout=2)

    def test_busy_fixed_port_explains_without_switching_origin(self):
        with patch.object(launcher, 'ThreadingHTTPServer', side_effect=OSError('busy')), \
             patch.object(launcher.urllib.request, 'urlopen', side_effect=OSError('busy')):
            with self.assertRaisesRegex(SystemExit, '8765 is busy'):
                launcher.main()

    def test_bat_has_no_broken_file_fallback(self):
        text = (PROJECT / 'start.bat').read_text(encoding='utf-8')
        self.assertNotIn('start "" "index.html"', text)
        self.assertIn('Python 3', text)


if __name__ == '__main__':
    unittest.main()
