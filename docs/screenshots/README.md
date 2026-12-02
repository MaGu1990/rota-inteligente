# Capturas reais da aplicação

Atualizadas em 2 de dezembro de 2026, usando Google Chrome headless via Playwright, com o servidor Python em `http://localhost:3000/`. A API executou os algoritmos reais com dados sintéticos; nenhum valor foi inserido manualmente no frontend. Todos os bairros, ruas, praças e estabelecimentos mostrados são fictícios e seus nomes vêm de `data/nodes.csv`.

As capturas finais em viewport 1920×1080, os gráficos e a janela real do terminal estão em [evidencias/](../../evidencias/README.md). As imagens abaixo registram a página completa, com largura 1920 px; por isso sua altura ultrapassa Full HD.

## Cenário original — desktop 1920 px

![Dashboard original em funcionamento](dashboard-original.png)

## Bloqueio de N12→N13 — desktop 1920 px

![Dashboard com bloqueio em funcionamento](dashboard-bloqueio.png)

O grafo passa de 79 para 78 arcos disponíveis; as restrições são visíveis no mapa e no resumo. Os totais permanecem iguais pelas alternativas de mesmo custo das rotas manuais.

## Tela móvel — 390 px

![Dashboard responsivo](dashboard-mobile.png)

## Modo técnico — desktop 1920 px

![Modo técnico com arcos, pesos e caminhos completos](dashboard-tecnico.png)

O modo operacional prioriza nomes com IDs e a sequência das entregas. O técnico permite inspecionar os pesos dos arcos e as ocorrências de atendimento/trânsito no caminho completo, usando a mesma execução validada.

As imagens registram a página completa. Para regenerar, inicie o servidor, instale as dependências opcionais de desenvolvimento com `npm ci` e execute `npm run test:ui`. Consulte `tests/test_dashboard.cjs` e `outputs/interface-testes.txt`.
