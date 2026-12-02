"""Regressões: metadados de apresentação não modificam o problema matemático."""

import hashlib
import json
from pathlib import Path
import sys
import unittest
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))
from main import compute, load, read
from web import simulate


class LocationTests(unittest.TestCase):
    def test_all_locations_have_names_from_data(self):
        rows = read("nodes.csv")
        payload = simulate()
        expected = {row["id"]: row["name"] for row in rows}
        self.assertEqual(len(expected), 25)
        self.assertTrue(all(name.strip() for name in expected.values()))
        self.assertEqual(len(set(expected.values())), 25)
        self.assertEqual(expected["N22"], "Central Sabor Express")
        self.assertEqual(
            {node["id"]: node["name"] for node in payload["graph"]["nodes"]}, expected
        )

    def test_topology_coordinates_orders_and_results_are_preserved(self):
        baseline = json.loads(
            (Path(__file__).parent / "fixtures/model_integrity.json").read_text()
        )

        def digest(value):
            return hashlib.sha256(
                json.dumps(value, sort_keys=True, separators=(",", ":")).encode()
            ).hexdigest()

        positions, graph = load()
        self.assertEqual(
            digest(
                {"positions": positions, "graph": graph, "orders": read("orders.csv")}
            ),
            baseline["model_sha256"],
        )
        for block in (False, True):
            self.assertEqual(
                digest(compute(block)), baseline["results_sha256"][str(block)]
            )
        results = compute()
        self.assertEqual(
            [results[key]["km"] for key in ("manual", "astar", "kmeans_astar")],
            [72.4, 40, 28.4],
        )
        self.assertEqual(
            round(
                (1 - results["kmeans_astar"]["km"] / results["manual"]["km"]) * 100, 2
            ),
            60.77,
        )

    def test_location_names_are_presentation_only(self):
        original_read = read

        def renamed(name):
            rows = original_read(name)
            if name == "nodes.csv":
                return [dict(row, name="Local fictício " + row["id"]) for row in rows]
            return rows

        original = simulate()
        with patch("web.read", side_effect=renamed):
            renamed_payload = simulate()
        self.assertEqual(renamed_payload["results"], original["results"])
        self.assertTrue(
            all(
                node["name"].startswith("Local fictício ")
                for node in renamed_payload["graph"]["nodes"]
            )
        )


if __name__ == "__main__":
    unittest.main()
