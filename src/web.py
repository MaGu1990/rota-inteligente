"""API e servidor local do dashboard acadêmico Sabor Express."""

import argparse
from collections import Counter
from datetime import datetime, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
import mimetypes
from pathlib import Path
from threading import Lock
from urllib.parse import parse_qs, unquote, urlparse

from main import compute, load, read

ROOT = Path(__file__).resolve().parents[1]
RUN_LOCK = Lock()


def simulate(block=False):
    """Recalcula os planos e valida cobertura, circulação e métricas antes da resposta."""
    positions, graph = load(block)
    locations = {row["id"]: row["name"].strip() for row in read("nodes.csv")}
    if set(locations) != set(positions) or not all(locations.values()):
        raise ValueError("Todos os nós devem possuir um nome fictício")
    orders = read("orders.csv")
    results = compute(block)
    expected = Counter(order["node"] for order in orders)
    for metrics in results.values():
        routes = metrics["routes"]
        if Counter(node for route in routes for node in route["sequence"]) != expected:
            raise ValueError("Cobertura de pedidos inválida")
        durations = []
        for route in routes:
            path = route["path"]
            if path[0] != "N22" or path[-1] != "N22":
                raise ValueError("Rota deve começar e terminar na base")
            distance = sum(graph[a][b] for a, b in zip(path, path[1:]))
            if abs(distance - route["km"]) > 1e-6:
                raise ValueError("Distância inconsistente")
            cursor = 0
            for node in route["sequence"]:
                cursor = path.index(node, cursor) + 1
            durations.append(route["km"] / 20 * 60 + 2 * len(route["sequence"]))
        distance = sum(route["km"] for route in routes)
        if metrics != dict(
            routes=routes,
            km=round(distance, 2),
            total_min=round(sum(durations), 2),
            max_min=round(max(durations), 2),
            cost=round(distance * 0.45, 2),
        ):
            raise ValueError("Métricas inconsistentes")
    return {
        "scenario": "bloqueio" if block else "original",
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "simulated": True,
        "base": "N22",
        "orders": orders,
        "couriers": len(results["manual"]["routes"]),
        "parameters": {"speed_kmh": 20, "service_min": 2, "cost_per_km": 0.45},
        "graph": {
            "nodes": [
                {"id": node, "name": locations[node], "x": x, "y": y}
                for node, (x, y) in positions.items()
            ],
            "edges": [
                {"origin": a, "destination": b, "km": km}
                for a, neighbors in graph.items()
                for b, km in neighbors.items()
            ],
            "restrictions": [
                {"origin": "N22", "destination": "N23", "reason": "Sentido proibido"}
            ]
            + (
                [
                    {
                        "origin": "N12",
                        "destination": "N13",
                        "reason": "Interdição simulada",
                    }
                ]
                if block
                else []
            ),
        },
        "results": results,
        "validation": {
            "coverage": True,
            "allowed_edges": True,
            "return_to_base": True,
            "metrics": True,
        },
    }


class Handler(BaseHTTPRequestHandler):
    def respond(self, status, body, content_type="application/json; charset=utf-8"):
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.end_headers()
        self.wfile.write(body)

    def json(self, status, payload):
        self.respond(status, json.dumps(payload, ensure_ascii=False).encode("utf-8"))

    def execute(self, query):
        scenario = parse_qs(query).get("scenario", ["original"])[0]
        if scenario not in {"original", "bloqueio"}:
            self.json(400, {"error": "Cenário inválido"})
            return
        if not RUN_LOCK.acquire(blocking=False):
            self.json(
                409, {"error": "Uma simulação já está em andamento. Tente novamente."}
            )
            return
        try:
            payload = simulate(scenario == "bloqueio")
            code = 200
        except (ValueError, KeyError):
            code = 500
            payload = {"error": "Os resultados não passaram na validação das rotas."}
        except Exception:
            self.log_error("Falha inesperada na simulação")
            code = 500
            payload = {"error": "Falha no motor de cálculo. Consulte o terminal."}
        finally:
            RUN_LOCK.release()
        self.json(code, payload)

    def do_GET(self):
        request = urlparse(self.path)
        if request.path == "/api/results":
            self.execute(request.query)
            return
        if request.path == "/api/health":
            self.json(200, {"status": "ok", "simulated": True})
            return
        path_string = unquote(request.path)
        if path_string == "/":
            path = ROOT / "web" / "index.html"
        elif path_string in {"/app.js", "/styles.css"}:
            path = ROOT / "web" / path_string[1:]
        elif path_string.startswith("/outputs/"):
            path = (ROOT / path_string.lstrip("/")).resolve()
            if not path.is_relative_to(ROOT / "outputs") or path.suffix not in {
                ".png",
                ".json",
                ".csv",
            }:
                self.json(404, {"error": "Arquivo não encontrado"})
                return
        else:
            self.json(404, {"error": "Página não encontrada"})
            return
        if not path.is_file():
            self.json(404, {"error": "Arquivo não encontrado"})
            return
        mime = mimetypes.guess_type(path.name)[0] or "application/octet-stream"
        self.respond(
            200,
            path.read_bytes(),
            mime
            + (
                "; charset=utf-8"
                if path.suffix in {".html", ".js", ".css", ".json", ".csv"}
                else ""
            ),
        )

    def do_POST(self):
        request = urlparse(self.path)
        if request.path != "/api/run":
            self.json(404, {"error": "Endpoint não encontrado"})
            return
        origin = self.headers.get("Origin")
        if origin and origin != "http://" + self.headers.get("Host", ""):
            self.json(403, {"error": "Origem não permitida"})
            return
        self.execute(request.query)


def create_server(port=3000):
    return ThreadingHTTPServer(("127.0.0.1", port), Handler)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=3000)
    args = parser.parse_args()
    server = create_server(args.port)
    print(f"Rota Inteligente: http://localhost:{args.port}/", flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()
