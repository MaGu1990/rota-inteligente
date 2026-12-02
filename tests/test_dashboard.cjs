/* QA opcional do dashboard: requer servidor local e Google Chrome instalado. */
const { chromium } = require(process.env.ROTA_PLAYWRIGHT || "playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
(async () => {
  const browser = await chromium.launch({
    channel: process.env.ROTA_BROWSER_CHANNEL || "chrome",
    headless: true,
  });
  const page = await browser.newPage({
    viewport: { width: 1920, height: 1080 },
    deviceScaleFactor: 1,
  });
  const errors = [];
  fs.mkdirSync(path.resolve("evidencias"), { recursive: true });
  async function captureFrame(filename, selector) {
    await page
      .locator(selector)
      .first()
      .evaluate((el) =>
        window.scrollTo({
          top: el.getBoundingClientRect().top + window.scrollY - 20,
          behavior: "instant",
        }),
      );
    // Repaint the fixed navigation after full-page capture changes the viewport.
    await page.locator(".sidebar").evaluate((el) => {
      el.style.visibility = "hidden";
      void el.offsetHeight;
      el.style.visibility = "";
    });
    await page.waitForTimeout(100);
    await page.screenshot({ path: "evidencias/" + filename, fullPage: false });
  }
  async function capture(filename) {
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await page.screenshot({
      path: "docs/screenshots/" + filename,
      fullPage: true,
    });
  }
  page.on("pageerror", (error) => errors.push(error.message));
  const api = [];
  page.on("response", async (r) => {
    if (r.url().includes("/api/run") && r.ok()) api.push(await r.json());
  });
  await page.goto("http://localhost:3000/", { waitUntil: "networkidle" });
  await page
    .getByRole("status")
    .filter({ hasText: "Simulação concluída" })
    .waitFor();
  assert.match(await page.locator("#distance").innerText(), /28,4/);
  assert.equal(await page.locator("#network-svg g[tabindex]").count(), 25);
  assert.equal(await page.locator("#plans .courier-card").count(), 2);
  assert.equal(await page.locator("#metrics tr").count(), 3);
  assert.equal(await page.locator(".svg-location-name").count(), 25);
  assert.equal(await page.locator("#technical-panel").isVisible(), false);
  const labels = Object.fromEntries(
    api[0].graph.nodes.map((node) => [node.id, node.name]),
  );
  assert.equal(Object.keys(labels).length, 25);
  for (const node of api[0].graph.nodes) {
    assert.ok(
      (
        await page
          .locator('[data-node="' + node.id + '"]')
          .getAttribute("aria-label")
      ).includes(node.name),
    );
  }
  assert.match(
    await page.locator("#plans .route-stop").first().innerText(),
    /Central Sabor Express \(N22\)/,
  );
  await page.locator('[data-node="N11"]').focus();
  assert.ok(
    (await page.locator("#node-info").innerText()).includes(labels.N11),
  );
  assert.match(
    await page.locator("#node-info").innerText(),
    /Ponto de entrega/,
  );
  await page.locator('[data-node="N12"]').focus();
  assert.match(
    await page.locator("#node-info").innerText(),
    /Nó intermediário de circulação/,
  );
  assert.ok(
    (await page.locator("#restrictions").innerText()).includes(labels.N22),
  );
  assert.ok(
    (await page.locator("#restrictions").innerText()).includes(labels.N23),
  );
  await page.selectOption("#strategy", "manual");
  assert.match(await page.locator("#distance").innerText(), /72,4/);
  await page.selectOption("#strategy", "astar");
  assert.match(await page.locator("#distance").innerText(), /40/);
  await page.selectOption("#strategy", "kmeans_astar");
  assert.match(await page.locator("#saving").innerText(), /60,77/);
  await page.locator('[data-route="0"]').click();
  await page.locator("#animate").click();
  await page.waitForTimeout(250);
  assert.equal(await page.locator(".courier-marker").count(), 1);
  await page.locator("#animate").click();
  await page.locator('[data-route="all"]').click();
  fs.mkdirSync(path.resolve("docs/screenshots"), { recursive: true });
  await capture("dashboard-original.png");
  await captureFrame("01-dashboard-fullhd.png", "#overview");
  await captureFrame("02-mapa-operacional-fullhd.png", "#network");
  await captureFrame("03-rotas-entregadores-fullhd.png", "#deliveries");
  await captureFrame("05-comparacao-fullhd.png", "#performance");
  await page.locator("#mode-technical").click();
  assert.equal(
    await page.locator("#mode-technical").getAttribute("aria-pressed"),
    "true",
  );
  assert.equal(await page.locator("#technical-panel").isVisible(), true);
  assert.equal(await page.locator(".svg-location-name").count(), 0);
  assert.equal(await page.locator("#edge-table tr").count(), 79);
  assert.equal(await page.locator(".path-details[open]").count(), 2);
  assert.equal(await page.locator(".transit-stop").count(), 12);
  assert.ok((await page.locator(".edge-weight").count()) > 0);
  await page.locator("#edge-count").click();
  await capture("dashboard-tecnico.png");
  await captureFrame("04-mapa-tecnico-fullhd.png", "#network");
  await captureFrame("09-arcos-pesos-fullhd.png", "#technical-panel");
  await captureFrame("10-caminhos-tecnicos-fullhd.png", "#plans .path-details");
  await page.locator("#mode-operational").click();
  assert.equal(await page.locator("#technical-panel").isVisible(), false);
  assert.equal(await page.locator(".svg-location-name").count(), 25);
  await page.locator("#block").check();
  await page.locator("#run").click();
  await page
    .getByRole("status")
    .filter({ hasText: "Simulação concluída" })
    .waitFor();
  assert.match(await page.locator("#scenario-badge").innerText(), /Bloqueio/);
  assert.equal(await page.locator(".restriction-item").count(), 2);
  assert.ok(
    (await page.locator(".restriction-item.simulated").innerText()).includes(
      labels.N12,
    ),
  );
  assert.ok(
    (await page.locator(".restriction-item.simulated").innerText()).includes(
      labels.N13,
    ),
  );
  assert.match(
    await page.locator("#graph-subtitle").innerText(),
    /78 conexões/,
  );
  await capture("dashboard-bloqueio.png");
  await captureFrame("06-bloqueio-fullhd.png", "#network");
  await page.locator("#restore").click();
  await page
    .getByRole("status")
    .filter({ hasText: "Simulação concluída" })
    .waitFor();
  assert.equal(await page.locator("#block").isChecked(), false);
  assert.match(
    await page.locator("#graph-subtitle").innerText(),
    /79 conexões/,
  );
  const downloadPromise = page.waitForEvent("download");
  await page.locator("#export").click();
  const download = await downloadPromise;
  assert.match(download.suggestedFilename(), /original.json/);
  await page.setViewportSize({ width: 390, height: 844 });
  await capture("dashboard-mobile.png");
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await page.screenshot({ path: "evidencias/07-mobile.png", fullPage: true });
  assert.equal(
    await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    ),
    false,
    "Layout não deve transbordar horizontalmente",
  );
  for (const width of [768, 1024, 1366]) {
    await page.setViewportSize({ width, height: 1080 });
    assert.equal(
      await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      ),
      false,
      "Transbordamento em " + width + " px",
    );
  }
  assert.deepEqual(errors, []);
  assert.equal(
    api.length,
    3,
    "Inicialização, bloqueio e restauração devem chamar o motor",
  );
  assert.equal(api[0].scenario, "original");
  assert.equal(api[1].scenario, "bloqueio");
  assert.equal(api[2].scenario, "original");
  await browser.close();
  const report =
    "QA de navegador: APROVADO\nNavegador real headless via Playwright\nEstratégias, nomes dos 25 locais vindos da API, central, entregas e nós de circulação validados.\nModos operacional/técnico, 79 arcos com pesos, 12 atendimentos distintos do trânsito e restrições com nomes verificados.\nFiltro, reprodução, bloqueio, restauração e exportação validados.\nViewports: 390, 768, 1024, 1366 e 1920 px, sem transbordamento horizontal da página.\nTrês execuções HTTP reais; nenhum erro JavaScript.\nQuatro capturas de página completa em docs/screenshots/ e evidências Full HD em evidencias/.\n";
  fs.writeFileSync("outputs/interface-testes.txt", report);
  console.log(report);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
