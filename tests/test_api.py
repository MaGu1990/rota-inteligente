"""Testes HTTP reais: servidor isolado em porta efêmera, sem arquivos de saída."""

import json
from pathlib import Path
import sys
from threading import Thread
import unittest
from unittest.mock import patch
from urllib.error import HTTPError
from urllib.request import Request, urlopen

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))
import web
from main import compute


class ApiTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server = web.create_server(0)
        cls.worker = Thread(target=cls.server.serve_forever, daemon=True)
        cls.worker.start()
        cls.url = "http://127.0.0.1:" + str(cls.server.server_port)

    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown()
        cls.server.server_close()
        cls.worker.join(timeout=5)

    def request(self, path, method="GET", headers=None):
        return urlopen(
            Request(self.url + path, method=method, headers=headers or {}), timeout=30
        )

    def test_static_assets_and_health(self):
        for path, content in [
            ("/", b"Sabor Express"),
            ("/app.js", b"/api/run"),
            ("/styles.css", b".sidebar"),
        ]:
            with self.request(path) as response:
                self.assertEqual(response.status, 200)
                self.assertIn(content, response.read())
                self.assertEqual(response.headers["X-Content-Type-Options"], "nosniff")
        with self.request("/api/health") as response:
            self.assertEqual(json.load(response)["status"], "ok")

    def test_live_scenarios_match_engine_and_directed_graph(self):
        for blocked in (False, True):
            scenario = "bloqueio" if blocked else "original"
            with self.request("/api/run?scenario=" + scenario, "POST") as response:
                payload = json.load(response)
            self.assertEqual(payload["results"], compute(blocked))
            self.assertTrue(payload["simulated"])
            self.assertTrue(all(payload["validation"].values()))
            self.assertEqual(payload["scenario"], scenario)
            self.assertEqual(len(payload["graph"]["nodes"]), 25)
            self.assertEqual(len(payload["orders"]), 12)
            self.assertEqual(payload["couriers"], 2)
            edges = {(e["origin"], e["destination"]) for e in payload["graph"]["edges"]}
            self.assertEqual(len(edges), 78 if blocked else 79)
            self.assertNotIn(("N22", "N23"), edges)
            self.assertIn(("N23", "N22"), edges)
            self.assertEqual(("N12", "N13") in edges, not blocked)
            for result in payload["results"].values():
                for route in result["routes"]:
                    self.assertTrue(
                        all(
                            (a, b) in edges
                            for a, b in zip(route["path"], route["path"][1:])
                        )
                    )

    def test_invalid_requests_and_file_isolation(self):
        for path, code in [
            ("/api/results?scenario=invalid", 400),
            ("/src/main.py", 404),
            ("/.git/config", 404),
            ("/outputs/../requirements.txt", 404),
            ("/outputs/%2e%2e/requirements.txt", 404),
            ("/unknown", 404),
        ]:
            with self.subTest(path=path), self.assertRaises(HTTPError) as context:
                self.request(path)
            self.assertEqual(context.exception.code, code)
        with self.assertRaises(HTTPError) as context:
            self.request("/api/run", "POST", {"Origin": "https://example.com"})
        self.assertEqual(context.exception.code, 403)

    def test_concurrent_run_returns_conflict(self):
        with web.RUN_LOCK:
            with self.assertRaises(HTTPError) as context:
                self.request("/api/run", "POST")
        self.assertEqual(context.exception.code, 409)

    def test_engine_failure_is_reported_and_lock_released(self):
        with patch.object(web, "simulate", side_effect=ValueError("invalid route")):
            with self.assertRaises(HTTPError) as context:
                self.request("/api/run", "POST")
        self.assertEqual(context.exception.code, 500)
        self.assertTrue(web.RUN_LOCK.acquire(blocking=False))
        web.RUN_LOCK.release()

    def test_validation_rejects_tampered_routes(self):
        results = compute()
        results["manual"]["routes"][0]["km"] += 1
        with patch.object(web, "compute", return_value=results):
            with self.assertRaisesRegex(ValueError, "Distância inconsistente"):
                web.simulate()


if __name__ == "__main__":
    unittest.main()
