"""Roteamento em grafo sintético: A*, BFS, K-Means e vizinho mais próximo."""

import argparse
import csv
import heapq
import json
import math
from collections import deque
from pathlib import Path
import numpy as np
from sklearn.cluster import KMeans
import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt

ROOT = Path(__file__).resolve().parents[1]


def read(name):
    """Lê uma tabela do conjunto de dados sintético em UTF-8."""
    with (ROOT / "data" / name).open(encoding="utf-8", newline="") as f:
        return list(csv.DictReader(f))


def load(block=False):
    """Carrega arcos dirigidos; o bloqueio remove somente N12→N13."""
    pos = {r["id"]: (float(r["x"]), float(r["y"])) for r in read("nodes.csv")}
    graph = {n: {} for n in pos}
    for r in read("edges.csv"):
        a, b = r["origin"], r["destination"]
        if block and (a, b) == ("N12", "N13"):
            continue
        graph[a][b] = float(r["km"])
    return pos, graph


def search(g, pos, start, goal, method="astar"):
    """Busca ponderada (A*/Dijkstra) ou por quantidade de arcos (BFS)."""
    if method not in {"astar", "dijkstra", "bfs"}:
        raise ValueError(f"Método desconhecido: {method}")
    if start not in g or goal not in g:
        raise ValueError("Origem e destino devem pertencer ao grafo")
    if method == "bfs":
        q = deque([(start, [start])])
        seen = {start}
        while q:
            u, p = q.popleft()
            if u == goal:
                return p, sum(g[a][b] for a, b in zip(p, p[1:]))
            for v in g[u]:
                if v not in seen:
                    seen.add(v)
                    q.append((v, p + [v]))
    else:
        h = lambda n: math.dist(pos[n], pos[goal]) if method == "astar" else 0
        q = [(h(start), 0, start, [start])]
        best = {start: 0}
        while q:
            _, d, u, p = heapq.heappop(q)
            if d > best[u]:
                continue
            if u == goal:
                return p, d
            for v, w in g[u].items():
                nd = d + w
                if nd < best.get(v, float("inf")):
                    best[v] = nd
                    heapq.heappush(q, (nd + h(v), nd, v, p + [v]))
    raise ValueError(f"Sem caminho: {start} -> {goal}")


def route(g, pos, orders, optimized=False, method="astar"):
    """Monta uma rota fechada; trânsito por um destino não atende o pedido."""
    remaining = list(orders)
    current = "N22"
    path = [current]
    sequence = []
    km = 0
    while remaining:
        target = (
            min(remaining, key=lambda n: (search(g, pos, current, n, method)[1], n))
            if optimized
            else remaining[0]
        )
        p, d = search(g, pos, current, target, method)
        path += p[1:]
        km += d
        sequence.append(target)
        remaining.remove(target)
        current = target
    p, d = search(g, pos, current, "N22", method)
    path += p[1:]
    km += d
    return dict(sequence=sequence, path=path, km=round(km, 4))


def compute(block=False):
    """Calcula os planos sem depender de arquivos de saída anteriores."""
    pos, g = load(block)
    orders = [r["node"] for r in read("orders.csv")]
    k = 2
    labels = KMeans(n_clusters=k, random_state=42, n_init=10).fit_predict(
        np.array([pos[n] for n in orders])
    )
    groups = [[n for n, l in zip(orders, labels) if l == i] for i in range(k)]
    scenarios = {
        "manual": [route(g, pos, orders[i::k]) for i in range(k)],
        "astar": [route(g, pos, orders[i::k], True) for i in range(k)],
        "kmeans_astar": [route(g, pos, o, True) for o in groups],
    }
    result = {}
    for name, rs in scenarios.items():
        km = sum(r["km"] for r in rs)
        mins = [r["km"] / 20 * 60 + 2 * len(r["sequence"]) for r in rs]
        result[name] = {
            "routes": rs,
            "km": round(km, 2),
            "total_min": round(sum(mins), 2),
            "max_min": round(max(mins), 2),
            "cost": round(km * 0.45, 2),
        }
    return result


def run(block=False):
    """Executa o experimento e exporta tabelas e figuras."""
    pos, g = load(block)
    orders = [r["node"] for r in read("orders.csv")]
    result = compute(block)
    scenarios = {name: metrics["routes"] for name, metrics in result.items()}
    out = ROOT / "outputs"
    if block:
        out = out / "bloqueio"
    out.mkdir(parents=True, exist_ok=True)
    (out / "results.json").write_text(json.dumps(result, indent=2), encoding="utf-8")
    with (out / "metrics.csv").open("w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["scenario", "km", "total_min", "max_min", "cost"])
        w.writerows(
            [
                [n, *[r[k] for k in ["km", "total_min", "max_min", "cost"]]]
                for n, r in result.items()
            ]
        )
    # Setas tornam explícita a direção dos arcos; os CSVs são a fonte dos pesos.
    fig, ax = plt.subplots(figsize=(9, 8))
    for a, neighbors in g.items():
        for b in neighbors:
            ax.annotate(
                "",
                xy=pos[b],
                xytext=pos[a],
                arrowprops=dict(
                    arrowstyle="->",
                    color="#64748b",
                    shrinkA=14,
                    shrinkB=14,
                    connectionstyle="arc3,rad=0.10",
                ),
            )
    for n, (x, y) in pos.items():
        ax.scatter(x, y, s=530, color="#087f8c" if n == "N22" else "#e2e8f0", zorder=3)
        ax.text(x, y, n, ha="center", va="center", fontsize=8, zorder=4)
    ax.set(
        xlim=(-0.5, 4.5),
        ylim=(-0.5, 4.5),
        xlabel="x (km)",
        ylabel="y (km)",
        title="Grafo dirigido — "
        + ("bloqueio adicional" if block else "cenário original"),
    )
    ax.set_aspect("equal")
    fig.tight_layout()
    fig.savefig(out / "grafo_dirigido.png", dpi=160)
    plt.close(fig)
    fig, axs = plt.subplots(1, 2, figsize=(12, 6))
    for ax, name in zip(axs, ["manual", "kmeans_astar"]):
        for a, neighbors in g.items():
            for b in neighbors:
                ax.plot(*zip(pos[a], pos[b]), color="#cbd5e1", lw=1, zorder=1)
        for i, r in enumerate(scenarios[name]):
            ax.plot(
                *zip(*(pos[n] for n in r["path"])),
                color=["#087f8c", "#d97706"][i],
                lw=3,
                alpha=0.8,
                label=f"Entregador {i+1}",
            )
        ax.scatter(*zip(*(pos[n] for n in orders)), color="#163951", s=45, zorder=3)
        for n in orders:
            ax.annotate(
                n, pos[n], xytext=(4, 5), textcoords="offset points", fontsize=8
            )
        ax.scatter(
            *pos["N22"], marker="s", s=110, color="#111827", zorder=4, label="Base"
        )
        ax.set_title(
            ("Ordem manual" if name == "manual" else "K-Means + A*")
            + f" | {result[name]['km']:.2f} km"
        )
        ax.set_aspect("equal")
        ax.legend(loc="lower center", fontsize=8)
        ax.set_xlabel("x (km)")
        ax.set_ylabel("y (km)")
    fig.tight_layout()
    fig.savefig(out / "grafo.png", dpi=160)
    plt.close(fig)
    fig, ax = plt.subplots(figsize=(8, 3.5))
    names = ["Manual", "A* + vizinho", "K-Means + A*"]
    vals = [r["km"] for r in result.values()]
    bars = ax.barh(names, vals, color=["#64748b", "#397a98", "#087f8c"])
    ax.bar_label(bars, fmt="%.2f km", padding=4)
    ax.set_xlim(0, max(vals) * 1.25)
    ax.set_xlabel("Distância total (km)")
    ax.invert_yaxis()
    fig.tight_layout()
    fig.savefig(out / "comparacao.png", dpi=160)
    plt.close(fig)
    print(
        json.dumps(
            {
                n: {k: v for k, v in r.items() if k != "routes"}
                for n, r in result.items()
            },
            indent=2,
        )
    )
    return result


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--bloqueio", action="store_true")
    args = parser.parse_args()
    run(args.bloqueio)
