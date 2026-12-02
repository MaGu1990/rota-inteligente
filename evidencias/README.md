# Evidências finais da aplicação

Coleta em 2 de dezembro de 2026. As telas foram capturadas em `http://localhost:3000/` por navegador real, com dados calculados pelo motor Python. Os locais e indicadores são de uma cidade fictícia. Não há mockups substituindo a execução.

| Arquivo | Conteúdo | Resolução |
|---|---|---|
| [01-dashboard-fullhd.png](01-dashboard-fullhd.png) | Controles e indicadores de pedidos, distância, duração, custo e economia. | 1920×1080 |
| [02-mapa-operacional-fullhd.png](02-mapa-operacional-fullhd.png) | Grafo completo de 25 nós, nomes com IDs, destinos, central, rotas e restrições. | 1920×1080 |
| [03-rotas-entregadores-fullhd.png](03-rotas-entregadores-fullhd.png) | Dois entregadores, sequências, partida/retorno, distância, duração e custo. | 1920×1080 |
| [04-mapa-tecnico-fullhd.png](04-mapa-tecnico-fullhd.png) | Modo técnico com identificadores e direções do grafo. | 1920×1080 |
| [05-comparacao-fullhd.png](05-comparacao-fullhd.png) | Gráficos de distância, tempo e custo e tabela das três estratégias. | 1920×1080 |
| [06-bloqueio-fullhd.png](06-bloqueio-fullhd.png) | Bloqueio N12→N13 e sua distinção da restrição permanente N22→N23. | 1920×1080 |
| [07-mobile.png](07-mobile.png) | Página completa em tela de 390 px. O mapa tem rolagem interna. | Largura 390 px |
| [08-terminal-testes.png](08-terminal-testes.png) | Janela real do console após unittest: 16 testes aprovados. | 1920×1048 |
| [09-arcos-pesos-fullhd.png](09-arcos-pesos-fullhd.png) | Tabela técnica dos arcos permitidos e pesos. | 1920×1080 |
| [10-caminhos-tecnicos-fullhd.png](10-caminhos-tecnicos-fullhd.png) | Caminhos expandidos com atendimento, trânsito e pesos por trecho. | 1920×1080 |
| [11-github-publico-fullhd.png](11-github-publico-fullhd.png) | Repositório público aberto sem login no navegador. | 1920×1080 |
| [12-readme-diagrama-remoto-fullhd.png](12-readme-diagrama-remoto-fullhd.png) | Diagrama Mermaid efetivamente renderizado pelo GitHub. | 1920×1080 |

## Gráficos exportados pelo Python

Na pasta [graficos/](graficos/) estão os diagramas de grafo, percursos e comparação para original e bloqueio. São cópias dos artefatos exportados pelo comando de terminal, sem alterações gráficas para modificar resultados.

## Proveniência e reprodução

`npm run test:ui`, com servidor ativo e dependências de desenvolvimento instaladas, executa interações reais e regenera as telas de navegador desta pasta e de `docs/screenshots/`. O navegador local é Google Chrome; no CI configurado utiliza Chromium. O teste cobre larguras de 390, 768, 1024, 1366 e 1920 px.

A evidência de terminal foi capturada da janela real do Windows Console usando a API nativa `PrintWindow`, após a execução de `python -m unittest discover -s tests -v -b`. O Windows ajustou a janela para 1920×1048. Para reproduzir manualmente, execute o comando em um terminal dedicado e capture somente essa janela. Nenhuma imagem do restante da área de trabalho foi incluída.

As capturas não mostram a barra externa do navegador, mas a porta 3000 é identificada no dashboard, e os registros HTTP e as respostas reais estão em `outputs/`. As imagens 11 e 12 registram a validação pública no GitHub após o primeiro push; preservam a proveniência dessa verificação. Veja [validação final](../VALIDACAO_FINAL.md), [registro remoto aprovado](../outputs/validacao-remota.json) e [pitch](../DEMONSTRACAO_PITCH.md).
