"use strict";
const $ = (id) => document.getElementById(id);
const names = {
  manual: "Manual simulado",
  astar: "A* + vizinho mais próximo",
  kmeans_astar: "K-Means + A* + vizinho mais próximo",
};
const shortNames = {
  manual: "Manual",
  astar: "A* + vizinho",
  kmeans_astar: "K-Means + A* + vizinho",
};
const colors = ["#8193a6", "#5995c5", "#0b8b72"],
  routeColors = ["#0b8b72", "#e79b43"];
const number = (n) =>
  new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 }).format(n);
const money = (n) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(
    n,
  );
let state = null,
  viewMode = "operational",
  visibleRoute = "all",
  animation = 0,
  animating = false;
function text(id, value) {
  $(id).textContent = value;
}
function element(tag, className, content) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (content !== undefined) el.textContent = content;
  return el;
}
function status(message, type = "") {
  text("status", message);
  $("status").parentElement.className = "status-line " + type;
}
function svg(tag, attributes = {}, parent) {
  const el = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [key, value] of Object.entries(attributes))
    el.setAttribute(key, value);
  if (parent) parent.append(el);
  return el;
}
function stopAnimation() {
  cancelAnimationFrame(animation);
  animating = false;
  document.querySelectorAll(".courier-marker").forEach((el) => el.remove());
  text("animate", "Reproduzir percurso");
}
function selected() {
  return state.results[$("strategy").value];
}
function locationName(id) {
  return state.graph.nodes.find((node) => node.id === id)?.name || id;
}
function locationLabel(id) {
  return locationName(id) + " (" + id + ")";
}
function nodeRole(id) {
  if (id === state.base) return "Central de distribuição";
  return state.orders.some((order) => order.node === id)
    ? "Ponto de entrega"
    : "Nó intermediário de circulação";
}
function inspectNode(node) {
  text(
    "node-info",
    locationLabel(node.id) +
      " · " +
      nodeRole(node.id) +
      (viewMode === "technical"
        ? " · Coordenadas: (" + node.x + ", " + node.y + ") km"
        : "") +
      ". Local de um cenário urbano fictício.",
  );
}
function render() {
  if (!state) return;
  stopAnimation();
  const current = selected(),
    manual = state.results.manual;
  text("orders", state.orders.length);
  text(
    "couriers",
    state.couriers + " entregadores · todos os pedidos atendidos",
  );
  text("distance", number(current.km) + " km");
  text("duration", number(current.max_min) + " min");
  text("cost", money(current.cost));
  text("saving", number(((manual.km - current.km) / manual.km) * 100) + "%");
  text("active-strategy", shortNames[$("strategy").value]);
  text("coverage", state.orders.length + " / " + state.orders.length);
  text("total-time", number(current.total_min) + " min");
  text("money-saving", money(manual.cost - current.cost));
  text(
    "base-return",
    state.validation.return_to_base ? "Confirmado" : "Não confirmado",
  );
  const validated = Object.values(state.validation).every(Boolean);
  text(
    "validation",
    validated
      ? "✓ Pedidos, rotas e métricas validados"
      : "Resultados com inconsistências",
  );
  const blocked = state.scenario === "bloqueio";
  text("scenario-badge", blocked ? "Bloqueio ativo" : "Cenário original");
  $("scenario-badge").className = "pill" + (blocked ? " blocked" : "");
  text(
    "graph-subtitle",
    state.graph.nodes.length +
      " nós · " +
      state.graph.edges.length +
      " conexões dirigidas · " +
      state.orders.length +
      " destinos",
  );
  $("restrictions").replaceChildren();
  state.graph.restrictions.forEach((r) => {
    const item = element(
      "div",
      "restriction-item" +
        (r.reason === "Interdição simulada" ? " simulated" : ""),
    );
    item.append(
      element(
        "strong",
        "",
        locationLabel(r.origin) + " → " + locationLabel(r.destination),
      ),
      element(
        "small",
        "",
        r.reason === "Interdição simulada"
          ? "Bloqueio simulado: este sentido foi removido do cálculo."
          : "Sentido proibido: não é permitido sair da origem em direção ao destino.",
      ),
      element(
        "p",
        "restriction-explanation",
        "O sentido inverso continua disponível neste cenário.",
      ),
    );
    $("restrictions").append(item);
  });
  text(
    "insight",
    blocked
      ? "O bloqueio muda os percursos manuais, mas existem alternativas de mesmo custo. Compare também os sentidos no grafo."
      : number(
          ((manual.km - state.results.kmeans_astar.km) / manual.km) * 100,
        ) +
          "% menos distância com agrupamento e busca, comparado à distribuição manual deste cenário.",
  );
  text("route-strategy", shortNames[$("strategy").value]);
  text("base-legend", locationLabel(state.base));
  $("technical-panel").hidden = viewMode !== "technical";
  text(
    "mode-description",
    viewMode === "operational"
      ? "Nomes fictícios e sequência de entregas para planejar a operação."
      : "Identificadores, arcos dirigidos, pesos e caminhos para inspecionar os algoritmos.",
  );
  text(
    "node-info",
    "Selecione um local no mapa para conhecer sua função. Todos os nomes são fictícios.",
  );
  renderCharts();
  renderTable();
  renderPlans();
  renderGraph();
  renderTechnical();
  text(
    "timestamp",
    "Calculado às " +
      new Date(state.generated_at).toLocaleTimeString("pt-BR") +
      " · dados simulados",
  );
}
function renderTechnical() {
  $("edge-table").replaceChildren();
  text(
    "edge-count",
    state.graph.edges.length + " arcos permitidos · origem, destino e peso",
  );
  for (const edge of state.graph.edges) {
    const row = element("tr");
    [
      locationLabel(edge.origin),
      locationLabel(edge.destination),
      number(edge.km),
    ].forEach((value) => row.append(element("td", "", value)));
    $("edge-table").append(row);
  }
  $("location-list").replaceChildren();
  for (const node of state.graph.nodes) {
    const item = element("button", "location-entry");
    item.append(
      element("strong", "", locationLabel(node.id)),
      element(
        "small",
        "",
        nodeRole(node.id) +
          (viewMode === "technical"
            ? " · (" + node.x + ", " + node.y + ") km"
            : ""),
      ),
    );
    item.addEventListener("click", () => inspectNode(node));
    $("location-list").append(item);
  }
}
function renderCharts() {
  for (const [id, metric] of [
    ["distance-chart", "km"],
    ["time-chart", "total_min"],
    ["cost-chart", "cost"],
  ]) {
    const container = $(id);
    container.replaceChildren();
    const max = Math.max(...Object.values(state.results).map((x) => x[metric]));
    Object.entries(state.results).forEach(([key, value], i) => {
      const row = element("div", "bar-row");
      row.setAttribute("aria-label", names[key] + ": " + number(value[metric]));
      row.append(
        element(
          "span",
          "bar-name",
          i === 2 ? "K-Means" : i === 1 ? "A*" : "Manual",
        ),
      );
      const track = element("div", "bar-track"),
        bar = element("div", "bar");
      bar.style.width = (value[metric] / max) * 100 + "%";
      bar.style.background = colors[i];
      track.append(bar);
      row.append(track, element("span", "bar-value", number(value[metric])));
      container.append(row);
    });
  }
}
function renderTable() {
  $("metrics").replaceChildren();
  for (const [key, m] of Object.entries(state.results)) {
    const tr = element("tr", key === $("strategy").value ? "active-row" : "");
    [
      names[key],
      number(m.km) + " km",
      number(m.total_min) + " min",
      number(m.max_min) + " min",
      money(m.cost),
      number((1 - m.km / state.results.manual.km) * 100) + "%",
    ].forEach((value, i) =>
      tr.append(element("td", i === 5 ? "economy-cell" : "", value)),
    );
    $("metrics").append(tr);
  }
}
function renderPlans() {
  $("plans").replaceChildren();
  selected().routes.forEach((route, i) => {
    const card = element("article", "courier-card"),
      head = element("div", "courier-header"),
      heading = element("div");
    heading.append(
      element("h3", "", "Entregador " + (i + 1)),
      element(
        "p",
        "",
        route.sequence.length + " entregas · saída e retorno à base",
      ),
    );
    head.append(element("span", "avatar", "E" + (i + 1)), heading);
    card.append(head);
    const metrics = element("div", "courier-metrics");
    const minutes =
      (route.km / state.parameters.speed_kmh) * 60 +
      route.sequence.length * state.parameters.service_min;
    for (const [label, value] of [
      ["Distância", number(route.km) + " km"],
      ["Duração", number(minutes) + " min"],
      ["Custo", money(route.km * state.parameters.cost_per_km)],
    ]) {
      const item = element("div");
      item.append(element("small", "", label), element("strong", "", value));
      metrics.append(item);
    }
    card.append(metrics);
    const stops = element("ol", "route-timeline");
    [state.base, ...route.sequence, state.base].forEach(
      (node, index, sequence) => {
        const isBase = node === state.base;
        const stop = element("li", "route-stop" + (isBase ? " base-stop" : ""));
        const content = element("div");
        content.append(
          element(
            "strong",
            "",
            viewMode === "technical"
              ? node + " · " + locationName(node)
              : locationLabel(node),
          ),
          element(
            "small",
            "",
            index === 0
              ? "Partida da central"
              : index === sequence.length - 1
                ? "Retorno à central"
                : "Entrega " + index + " de " + route.sequence.length,
          ),
        );
        stop.append(
          element("span", "stop-number", isBase ? "C" : index),
          content,
        );
        stops.append(stop);
      },
    );
    card.append(stops);
    const detail = element("details", "path-details");
    detail.open = viewMode === "technical";
    detail.append(
      element(
        "summary",
        "",
        "Percurso completo · " + (route.path.length - 1) + " arcos",
      ),
      element(
        "p",
        "",
        "A lista abaixo diferencia os atendimentos do trânsito por cruzamentos. Passar por um destino não significa realizar a entrega.",
      ),
    );
    const pathList = element("ol", "transit-list");
    // Classifica cada ocorrência pelo plano de paradas, e não só pelo tipo do nó.
    let nextDelivery = 0;
    route.path.forEach((node, index) => {
      const arrival = index === route.path.length - 1;
      const departure = index === 0;
      const delivered =
        !departure && !arrival && node === route.sequence[nextDelivery];
      let role = "Trânsito · nó intermediário nesta etapa";
      if (departure) role = "Partida da central";
      else if (arrival) role = "Retorno à central";
      else if (delivered) {
        nextDelivery++;
        role = "Atendimento da entrega " + nextDelivery;
      } else if (state.orders.some((order) => order.node === node))
        role = "Trânsito por ponto de entrega · sem atendimento nesta passagem";
      const entry = element("li", delivered ? "transit-stop" : "transit-node");
      entry.append(
        element("strong", "", locationLabel(node)),
        element("small", "", role),
      );
      if (viewMode === "technical" && index > 0) {
        const edge = state.graph.edges.find(
          (edge) =>
            edge.origin === route.path[index - 1] && edge.destination === node,
        );
        entry.append(
          element(
            "small",
            "edge-weight",
            route.path[index - 1] +
              " → " +
              node +
              " · " +
              number(edge.km) +
              " km",
          ),
        );
      }
      pathList.append(entry);
    });
    detail.append(pathList);
    card.append(detail);
    $("plans").append(card);
  });
}
function renderGraph() {
  const root = $("network-svg");
  root.replaceChildren();
  const defs = svg("defs", {}, root);
  for (const [id, color] of [
    ["street", "#b3c5ce"],
    ["r0", routeColors[0]],
    ["r1", routeColors[1]],
    ["restricted", "#cf6363"],
    ["blocked", "#d48b2d"],
  ]) {
    const marker = svg(
      "marker",
      {
        id: "arrow-" + id,
        viewBox: "0 0 10 10",
        refX: 8,
        refY: 5,
        markerWidth: id === "street" ? 4 : 5,
        markerHeight: id === "street" ? 4 : 5,
        orient: "auto-start-reverse",
      },
      defs,
    );
    svg("path", { d: "M 0 1 L 9 5 L 0 9 Z", fill: color }, marker);
  }
  const positions = Object.fromEntries(
    state.graph.nodes.map((n) => [
      n.id,
      { x: 100 + n.x * 140, y: 440 - n.y * 90 },
    ]),
  );
  for (let n = 0; n < 5; n++) {
    const label = svg(
      "text",
      {
        x: 100 + n * 140,
        y: 488,
        "text-anchor": "middle",
        class: "axis-label",
      },
      root,
    );
    label.textContent = n;
    const y = svg(
      "text",
      { x: 55, y: 444 - n * 90, class: "axis-label" },
      root,
    );
    y.textContent = n;
  }
  const geometry = (a, b, offset = 0, shorten = 20) => {
    const p = positions[a],
      q = positions[b],
      dx = q.x - p.x,
      dy = q.y - p.y,
      l = Math.hypot(dx, dy),
      nx = -dy / l,
      ny = dx / l;
    return `M ${p.x + (dx / l) * shorten + nx * offset} ${p.y + (dy / l) * shorten + ny * offset} L ${q.x - (dx / l) * shorten + nx * offset} ${q.y - (dy / l) * shorten + ny * offset}`;
  };
  for (const edge of state.graph.edges) {
    const line = svg(
      "path",
      {
        d: geometry(edge.origin, edge.destination, 4),
        stroke: "#becdd5",
        "stroke-width": 1.25,
        fill: "none",
        "marker-end": "url(#arrow-street)",
      },
      root,
    );
    const title = svg("title", {}, line);
    title.textContent =
      locationLabel(edge.origin) +
      " → " +
      locationLabel(edge.destination) +
      " · " +
      number(edge.km) +
      " km";
  }
  selected().routes.forEach((route, i) => {
    if (visibleRoute !== "all" && visibleRoute !== String(i)) return;
    for (let j = 1; j < route.path.length; j++) {
      svg(
        "path",
        {
          d: geometry(route.path[j - 1], route.path[j], i === 0 ? -6 : -11, 22),
          stroke: routeColors[i],
          "stroke-width": i === 0 ? 3.2 : 2.8,
          fill: "none",
          opacity: 0.8,
          "marker-end": "url(#arrow-r" + i + ")",
        },
        root,
      );
    }
  });
  for (const restriction of state.graph.restrictions) {
    const isBlocked = restriction.reason === "Interdição simulada";
    const line = svg(
      "path",
      {
        d: geometry(restriction.origin, restriction.destination, 5, 22),
        stroke: isBlocked ? "#d48b2d" : "#cf6363",
        "stroke-width": 2.5,
        "stroke-dasharray": "5 4",
        fill: "none",
        "marker-end":
          "url(#arrow-" + (isBlocked ? "blocked" : "restricted") + ")",
      },
      root,
    );
    svg("title", {}, line).textContent =
      restriction.reason +
      ": " +
      locationLabel(restriction.origin) +
      " → " +
      locationLabel(restriction.destination);
  }
  const deliveryNodes = new Set(state.orders.map((o) => o.node));
  for (const node of state.graph.nodes) {
    const p = positions[node.id],
      base = node.id === state.base,
      delivery = deliveryNodes.has(node.id);
    const group = svg(
      "g",
      {
        tabindex: 0,
        "data-node": node.id,
        role: "img",
        "aria-label":
          locationLabel(node.id) +
          (base ? " base" : delivery ? " ponto de entrega" : " cruzamento"),
      },
      root,
    );
    svg("title", {}, group).textContent =
      locationLabel(node.id) +
      " · " +
      (base
        ? "Base de distribuição"
        : delivery
          ? "Ponto de entrega"
          : "Cruzamento") +
      " · (" +
      node.x +
      ", " +
      node.y +
      ") km";
    group.addEventListener("click", () => inspectNode(node));
    group.addEventListener("focus", () => inspectNode(node));
    group.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        inspectNode(node);
      }
    });
    if (base) {
      svg(
        "rect",
        {
          x: p.x - 20,
          y: p.y - 20,
          width: 40,
          height: 40,
          rx: 11,
          fill: "#123f39",
          stroke: "white",
          "stroke-width": 3,
        },
        group,
      );
    } else {
      svg(
        "circle",
        {
          cx: p.x,
          cy: p.y,
          r: delivery ? 16 : 11,
          fill: delivery ? "#e9f5ef" : "#fff",
          stroke: delivery ? "#78a99a" : "#c6d6de",
          "stroke-width": delivery ? 2 : 1.5,
        },
        group,
      );
    }
    const label = svg(
      "text",
      {
        x: p.x,
        y: p.y + 4,
        "text-anchor": "middle",
        class: "node-id",
        fill: base ? "white" : delivery ? "#356d5c" : "#8196a2",
      },
      group,
    );
    label.textContent = node.id;
    if (viewMode === "operational") {
      svg(
        "text",
        {
          x: p.x,
          y: p.y + 34,
          "text-anchor": "middle",
          class: "svg-location-name",
        },
        group,
      ).textContent = node.name;
    }
    if (delivery) {
      svg(
        "circle",
        {
          cx: p.x + 12,
          cy: p.y - 12,
          r: 3.5,
          fill: "#0b8b72",
          stroke: "white",
          "stroke-width": 1,
        },
        group,
      );
    }
  }
  root.dataset.positions = JSON.stringify(positions);
}
function animate() {
  if (animating) {
    stopAnimation();
    return;
  }
  if (!state) return;
  animating = true;
  text("animate", "Pausar reprodução");
  const root = $("network-svg"),
    positions = JSON.parse(root.dataset.positions),
    routes = selected().routes;
  const markers = routes.map((route, i) => {
    if (visibleRoute !== "all" && visibleRoute !== String(i)) return null;
    const circle = svg(
      "circle",
      {
        r: 8,
        fill: routeColors[i],
        stroke: "white",
        "stroke-width": 3,
        class: "courier-marker",
      },
      root,
    );
    return circle;
  });
  const start = performance.now(),
    max = Math.max(...routes.map((r) => r.path.length - 1)),
    msPerEdge = 500;
  function frame(now) {
    const t = (now - start) / msPerEdge;
    routes.forEach((r, i) => {
      if (!markers[i]) return;
      const step = Math.min(t, r.path.length - 1),
        index = Math.min(Math.floor(step), r.path.length - 2),
        fraction = step - index,
        a = positions[r.path[index]],
        b = positions[r.path[index + 1]];
      markers[i].setAttribute("cx", a.x + (b.x - a.x) * fraction);
      markers[i].setAttribute("cy", a.y + (b.y - a.y) * fraction);
    });
    if (t < max) animation = requestAnimationFrame(frame);
    else stopAnimation();
  }
  animation = requestAnimationFrame(frame);
}
async function execute(restore = false) {
  stopAnimation();
  const desired = restore
    ? "original"
    : $("block").checked
      ? "bloqueio"
      : "original";
  if (restore) $("block").checked = false;
  const controls = ["run", "restore", "block", "strategy", "export", "animate"];
  controls.forEach((id) => ($(id).disabled = true));
  status("Calculando as três estratégias e validando rotas…", "pending");
  try {
    const response = await fetch("/api/run?scenario=" + desired, {
      method: "POST",
    });
    const data = await response.json();
    if (!response.ok)
      throw new Error(data.error || "Não foi possível executar a simulação.");
    state = data;
    render();
    status("✓ Simulação concluída · rotas e métricas validadas");
  } catch (error) {
    if (state) $("block").checked = state.scenario === "bloqueio";
    status("Falha: " + error.message, "error");
  } finally {
    controls.forEach(
      (id) =>
        ($(id).disabled = (id === "export" || id === "animate") && !state),
    );
  }
}
$("run").addEventListener("click", () => execute());
$("restore").addEventListener("click", () => execute(true));
$("strategy").addEventListener("change", () => {
  render();
  if (state) status("Estratégia atualizada com a última execução validada.");
});
document.querySelectorAll("[data-mode]").forEach((button) => {
  button.addEventListener("click", () => {
    viewMode = button.dataset.mode;
    document.body.dataset.mode = viewMode;
    document
      .querySelectorAll("[data-mode]")
      .forEach((item) =>
        item.setAttribute("aria-pressed", String(item === button)),
      );
    render();
  });
});
$("block").addEventListener("change", () => {
  status(
    "Configuração alterada. Execute a simulação para aplicar o cenário.",
    "pending",
  );
});
$("animate").addEventListener("click", animate);
document.querySelectorAll("[data-route]").forEach((button) =>
  button.addEventListener("click", () => {
    visibleRoute = button.dataset.route;
    document
      .querySelectorAll("[data-route]")
      .forEach((b) => b.classList.toggle("selected", b === button));
    stopAnimation();
    if (state) renderGraph();
  }),
);
$("export").addEventListener("click", () => {
  if (!state) return;
  const blob = new Blob([JSON.stringify(state, null, 2)], {
      type: "application/json",
    }),
    url = URL.createObjectURL(blob),
    link = document.createElement("a");
  link.href = url;
  link.download = "rota-inteligente-" + state.scenario + ".json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});
execute();
