"""Testes calculam os planos atuais, sem depender de outputs/."""

import math
import sys
import unittest
from collections import Counter
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))
from main import compute, load, read, route, search


class Tests(unittest.TestCase):
    def test_astar_matches_dijkstra(self):
        for blocked in (False, True):
            pos, graph = load(blocked)
            for start in graph:
                for goal in graph:
                    path, distance = search(graph, pos, start, goal)
                    self.assertAlmostEqual(
                        distance, search(graph, pos, start, goal, "dijkstra")[1]
                    )
                    self.assertEqual((path[0], path[-1]), (start, goal))
                    self.assertAlmostEqual(
                        distance, sum(graph[a][b] for a, b in zip(path, path[1:]))
                    )

    def test_bfs_weighted_counterexample(self):
        pos, graph = load()
        self.assertAlmostEqual(search(graph, pos, "N01", "N10", "bfs")[1], 2.8)
        self.assertAlmostEqual(search(graph, pos, "N01", "N10")[1], 2)

    def test_graph_and_heuristic(self):
        pos, graph = load()
        self.assertEqual(len(pos), 25)
        self.assertEqual(sum(map(len, graph.values())), 79)
        for origin, neighbors in graph.items():
            for destination, weight in neighbors.items():
                self.assertTrue(math.isfinite(weight))
                self.assertGreater(weight, 0)
                self.assertGreaterEqual(
                    weight, math.dist(pos[origin], pos[destination])
                )

    def test_restrictions(self):
        for blocked in (False, True):
            _, graph = load(blocked)
            self.assertNotIn("N23", graph["N22"])
            self.assertIn("N22", graph["N23"])
            self.assertEqual("N13" in graph["N12"], not blocked)
            self.assertIn("N12", graph["N13"])

    def test_delivery_coverage_and_metrics(self):
        orders = Counter(row["node"] for row in read("orders.csv"))
        for blocked in (False, True):
            _, graph = load(blocked)
            for name, metrics in compute(blocked).items():
                with self.subTest(blocked=blocked, scenario=name):
                    routes = metrics["routes"]
                    self.assertEqual(len(routes), 2)
                    self.assertEqual(
                        Counter(n for r in routes for n in r["sequence"]), orders
                    )
                    durations = []
                    for r in routes:
                        self.assertEqual(r["path"][0], "N22")
                        self.assertEqual(r["path"][-1], "N22")
                        self.assertAlmostEqual(
                            sum(graph[a][b] for a, b in zip(r["path"], r["path"][1:])),
                            r["km"],
                        )
                        # As paradas precisam aparecer no caminho na ordem de atendimento.
                        cursor = 0
                        for node in r["sequence"]:
                            cursor = r["path"].index(node, cursor) + 1
                        durations.append(r["km"] * 3 + 2 * len(r["sequence"]))
                    distance = sum(r["km"] for r in routes)
                    self.assertAlmostEqual(metrics["km"], distance)
                    self.assertEqual(metrics["total_min"], round(sum(durations), 2))
                    self.assertEqual(metrics["max_min"], round(max(durations), 2))
                    self.assertEqual(metrics["cost"], round(distance * 0.45, 2))

    def test_nearest_neighbor(self):
        pos, graph = load()
        orders = ["N44", "N11", "N00", "N10"]
        plan = route(graph, pos, orders, optimized=True)
        remaining = orders.copy()
        current = "N22"
        for target in plan["sequence"]:
            expected = min(
                remaining, key=lambda n: (search(graph, pos, current, n)[1], n)
            )
            self.assertEqual(target, expected)
            remaining.remove(target)
            current = target
        self.assertEqual(orders, ["N44", "N11", "N00", "N10"])

    def test_search_errors_and_empty_route(self):
        pos = {"a": (0, 0), "b": (1, 0)}
        graph = {"a": {}, "b": {}}
        for method in ("astar", "dijkstra", "bfs"):
            self.assertEqual(search(graph, pos, "a", "a", method), (["a"], 0))
            with self.assertRaisesRegex(ValueError, "Sem caminho"):
                search(graph, pos, "a", "b", method)
        with self.assertRaises(ValueError):
            search(graph, pos, "a", "b", "invalid")
        with self.assertRaises(ValueError):
            search(graph, pos, "unknown", "b")
        pos, graph = load()
        self.assertEqual(
            route(graph, pos, []), {"sequence": [], "path": ["N22"], "km": 0}
        )


if __name__ == "__main__":
    unittest.main()
