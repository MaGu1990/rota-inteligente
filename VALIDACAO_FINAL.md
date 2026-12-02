# Validação final — Rota Inteligente · Sabor Express

**Data:** 2 de dezembro de 2026. **Instituição:** UniFECAF, Engenharia da Computação, Artificial Intelligence Fundamentals. **Escopo:** entrega publicada e validada localmente e no GitHub Actions. Todos os bairros, ruas, praças, estabelecimentos, pedidos e parâmetros econômicos pertencem a um cenário sintético.

## 1. Parecer e estado da entrega

A aplicação foi validada em `http://localhost:3000/`, com os modos operacional e técnico, nomes amigáveis com IDs, os dois cenários e as três estratégias. Os 16 testes Python passaram. O QA do navegador passou em cinco larguras de tela, sem erro JavaScript ou transbordamento horizontal da página. Não houve divergência dos indicadores esperados, nem alteração do modelo para forçar resultados.

Após autorização explícita do usuário, o repositório foi criado e publicado na branch `main`: **[MaGu1990/rota-inteligente](https://github.com/MaGu1990/rota-inteligente)**. A API confirmou visibilidade `PUBLIC` e branch padrão `main`; a página foi aberta sem autenticação no navegador. A consulta prévia evitou duplicação de repositório.

**Validação remota aprovada:** [execução 46944811201](https://github.com/MaGu1990/rota-inteligente/actions/runs/46944811201), com sucesso em Python 3.11, Python 3.13 e navegador Chromium. Commit validado: [`cbf1bd1b2dac7a4a61671091f3421d80302a95c6`](https://github.com/MaGu1990/rota-inteligente/commit/cbf1bd1b2dac7a4a61671091f3421d80302a95c6).

**Identificador definitivo da consolidação:** tag [`v1.0.0`](https://github.com/MaGu1990/rota-inteligente/tree/v1.0.0), que identifica o commit contendo este relatório atualizado e as evidências públicas. O SHA completo é resolvido com `git rev-parse 'v1.0.0^{commit}'`; um arquivo versionado não pode conter o hash do próprio commit sem alterar esse hash. O commit de consolidação acrescenta somente documentação e evidências; motor, dados e interface permanecem iguais aos do commit validado acima.

## 2. Revisão da implementação

| Camada | Arquivos | Verificações |
|---|---|---|
| Dados | `data/nodes.csv`, `edges.csv`, `orders.csv` | 25 nós nomeados, 79 arcos no original e 12 pedidos; nomes não participam da otimização. |
| Motor de IA | `src/main.py` | A*, BFS, Dijkstra, K-Means e vizinho mais próximo; pesos dirigidos e retorno à base. |
| API local | `src/web.py` | Cálculo por `compute`, validação antes da resposta, JSON atual e erros explícitos. |
| Frontend | `web/index.html`, `styles.css`, `app.js` | KPIs, SVG, modos, nomes com códigos, planos, bloqueio, restauração, exportação e comparações. |
| Testes | `tests/` | Motor, HTTP real, integridade matemática e navegador real. |
| Automação e pacote | `.github/workflows/tests.yml`, `scripts/package.py` | Matriz Python, QA de navegador configurado e exportação por lista explícita de arquivos. |

Os números do frontend são obtidos de `POST /api/run` e calculados a partir de `results`, `parameters` e `orders`. Não foram encontrados literais dos resultados esperados nem um dicionário de nomes de locais no frontend. A seleção de estratégia e de modo usa a mesma resposta, enquanto bloqueio e restauração executam novamente o motor. A API não lê resultados antigos de `outputs/` para simular uma execução.

No modo operacional, as entregas são numeradas e começam/terminam na Central Sabor Express (N22). No técnico, IDs, arcos, pesos e caminhos completos podem ser inspecionados. A classificação de uma ocorrência em `path` considera a ordem de `sequence`, diferenciando entrega, trânsito por cruzamento e trânsito por um destino sem atendimento.

Os nomes estão na coluna `name` do CSV e chegam por `graph.nodes`. A base, 12 destinos e nós intermediários têm representação distinta. Restrições mostram nomes e IDs dos extremos, com vermelho para sentido proibido e laranja para interdição simulada. Uma restrição desenhada não constitui um arco disponível ao algoritmo.

## 3. Ambiente e compatibilidade

Ambiente local: Windows, Python **3.13.3**, NumPy **2.3.5**, Matplotlib **3.10.8** e scikit-learn **1.8.0**. As dependências diretas foram preservadas; `pip check` terminou com código 0. `requirements-lock.txt` registra as versões transitivas do ambiente Python 3.13. O lock não contém hashes e não garante identidade binária entre plataformas.

O servidor HTTP utiliza a biblioteca padrão do Python e atende somente `127.0.0.1`. O frontend não depende de CDN ou serviço externo. Node.js/Playwright são necessários apenas para QA opcional. Os testes visuais locais usaram Google Chrome headless com Playwright 1.58.2. A matriz de CI Python 3.11/3.13 e o job Chromium foram executados e aprovados remotamente.

O primeiro job de navegador falhou antes de executar a aplicação: o runner `ubuntu-latest` passou a usar Ubuntu 26.04, não suportado pelo Playwright 1.58.2. Foi corrigido somente `browser.runs-on` para `ubuntu-24.04`, preservando a versão do Playwright, os testes, os algoritmos e a interface. A [execução inicial](https://github.com/MaGu1990/rota-inteligente/actions/runs/46944251020) documenta a causa; a execução aprovada acima confirma a correção. Uma repetição redundante anterior à correção foi cancelada.

## 4. Execuções e cobertura funcional

A sequência final executou `pip check`, cenário original, unittest, cenário com bloqueio e cenário original novamente, todos com código 0. Os dois cenários também foram executados pela API em `localhost:3000`. Registros completos:

- [Testes Python](outputs/testes.txt).
- [Sequência de execução](outputs/execucoes.txt).
- [QA de navegador](outputs/interface-testes.txt).
- [Registro dos jobs remotos aprovados](outputs/validacao-remota.json).
- [Resposta real da API original](outputs/api-original.json).
- [Resposta real da API com bloqueio](outputs/api-bloqueio.json).

| Conjunto | Quantidade | Evidência |
|---|---:|---|
| Testes originais do motor | 7 | A*/Dijkstra, BFS, heurística, restrições, cobertura/métricas, vizinho e erros. |
| Testes de API | 6 | HTTP em porta efêmera, igualdade com o motor, grafo, arquivos, origem, concorrência e falhas. |
| Testes de nomes/integridade | 3 | 25 nomes do CSV, renomeação sem efeito matemático e hashes do modelo/resultados anteriores. |
| Total Python | **16 aprovados** | Código de saída 0. Não foi medida porcentagem de cobertura de linhas. |
| QA de navegador | **Aprovado** | Modos, estratégias, nomes, grafo, rotas, restrições, exportação e responsividade. |

Remotamente, os jobs `tests (3.11)` e `tests (3.13)` executaram os mesmos 16 testes, `pip check` e a sequência original/bloqueio/original com sucesso. O job `browser` executou `npm run test:ui` com Chromium e publicou as capturas como artefato do Actions. Não houve divergência nos resultados computacionais.

A* e Dijkstra apresentaram o mesmo custo em **1.250 pares**: 25×25 em cada cenário. Compartilham o mecanismo de fila de prioridade, portanto isso não equivale a duas implementações totalmente independentes. A heurística euclidiana é consistente no conjunto porque o peso de cada arco é pelo menos a distância entre seus extremos. BFS encontra 2,8 km no contraexemplo N01→N10, contra 2 km de A*; minimiza arcos, não distância ponderada.

Os testes confirmaram, para cada estratégia nos dois cenários: cobertura dos 12 pedidos sem duplicação no plano de paradas, início/fim em N22, ordem das paradas, todos os arcos permitidos e distância igual à soma dos pesos. Tempo total, maior duração e custo foram recalculados. Os hashes de posições, arcos, pesos, pedidos e resultados completos preservam o modelo validado antes da inclusão dos nomes.

## 5. Resultados computacionais

| Estratégia | Distância | Tempo total | Maior duração | Custo variável |
|---|---:|---:|---:|---:|
| Manual simulado | 72,4 km | 241,2 min | 121,2 min | R$ 32,58 |
| A* + vizinho mais próximo | 40 km | 144 min | 73,2 min | R$ 18,00 |
| K-Means + A* + vizinho mais próximo | 28,4 km | 109,2 min | 56,4 min | R$ 12,78 |

Redução estimada de distância: `(72,4−28,4)/72,4×100` = **60,77%**. Redução de tempo somado: **54,73%**. Economia variável: **R$ 19,80 por rodada**. Os valores são estimativas do modelo, não dados observados de uma operação real.

Parâmetros: 20 km/h, 2 min de atendimento por pedido e R$ 0,45/km. O tempo total soma os minutos dos entregadores; a duração da operação é o maior tempo individual, supondo partidas simultâneas. No plano K-Means, as rotas têm 14,8 km/56,4 min e 13,6 km/52,8 min, com seis entregas cada.

## 6. Bloqueio e restrições

No original, N22→N23 é proibido e o sentido inverso permanece disponível. O bloqueio remove somente N12→N13, de Avenida Central para Praça do Sol, mantendo N13→N12. O grafo passa de 79 para 78 arcos.

| Estratégia | Original | Bloqueio | Efeito no percurso |
|---|---:|---:|---|
| Manual | 72,4 km | 72,4 km | As duas rotas mudam de caminho. |
| A* + vizinho | 40 km | 40 km | As rotas já evitavam o arco interditado. |
| K-Means + A* + vizinho | 28,4 km | 28,4 km | As rotas já evitavam o arco interditado. |

Os trechos planejados manualmente possuem alternativas de igual custo. Isso não significa que a interdição não exista: o caminho isolado N12→N13 passa de 1 km para 3 km por N12→N02→N03→N13. Nenhuma divergência foi mascarada; o resultado sem aumento de totais está explicado nos documentos e na interface.

## 7. Evidências visuais e responsividade

As capturas da aplicação foram produzidas por navegador real na porta 3000, com viewport **1920×1080**, e organizadas em [evidencias/](evidencias/README.md). Incluem dashboard, mapa inteiro, modos operacional/técnico, dois entregadores, comparação das estratégias, pesos e bloqueio. Há uma captura móvel de 390 px e capturas de página completa em `docs/screenshots/`.

A imagem do terminal foi obtida da janela real de console após executar `python -m unittest discover -s tests -v -b`, com código 0. A janela capturada tem 1920×1048 por ajuste do console do Windows; a saída não foi recriada como mockup. A flag `-b` apenas oculta stdout/stderr dos testes aprovados, preservando os 16 resultados e o resumo.

O QA verificou as larguras **390, 768, 1024, 1366 e 1920 px**. Não houve transbordamento horizontal da página ou erro JavaScript; o mapa móvel utiliza rolagem interna. Modos e estratégias não geram chamadas adicionais: o teste observou três execuções reais — abertura, bloqueio e restauração. As evidências foram inspecionadas visualmente. Isso não representa uma auditoria exaustiva de todos os navegadores ou dispositivos.

## 8. Documentação e referências

O [README](README.md) reúne problema, objetivos, fundamentação, arquitetura, diagramas, execução, resultados, testes, limitações e referências. [Arquitetura](docs/arquitetura.md) descreve as camadas e o contrato HTTP. [Modelo](docs/modelo.md) documenta CSVs e demonstração. O [pitch](DEMONSTRACAO_PITCH.md) organiza a apresentação em até 3:10.

Foram abertos e responderam com documentação oficial os links de [heapq](https://docs.python.org/3/library/heapq.html), [deque](https://docs.python.org/3/library/collections.html#collections.deque), [A*](https://networkx.org/documentation/stable/reference/algorithms/generated/networkx.algorithms.shortest_paths.astar.astar_path.html), [KMeans](https://scikit-learn.org/stable/modules/generated/sklearn.cluster.KMeans.html) e [VRP](https://developers.google.com/optimization/routing). Caminhos locais do Markdown e imagens são verificados antes do empacotamento.

O README público retornou HTTP 200 no navegador sem login. As quatro imagens carregaram com dimensões naturais válidas; as três tabelas foram renderizadas e o iframe Mermaid apresentou o diagrama com seis nós. Código, dados, testes, documentação e evidências foram confirmados na árvore pública. Foram preservadas as capturas reais locais e acrescentadas as evidências [GitHub público](evidencias/11-github-publico-fullhd.png) e [diagrama remoto](evidencias/12-readme-diagrama-remoto-fullhd.png).

## 9. Pacote e conteúdo público

O arquivo definitivo é `dist/PROJETO_ROTA_INTELIGENTE_FINAL.zip`, gerado por `python scripts/package.py`. Contém código, documentação, relatórios finais, pitch, dados, testes, workflow, evidências e saídas. O SHA-256 é salvo ao lado do ZIP. O pacote é validado por CRC, comparação byte a byte com a origem, extração em diretório temporário e execução da suíte extraída com o interpretador validado.

O empacotador utiliza uma lista explícita de diretórios e arquivos e exclui `.venv`, `node_modules`, `.git`, caches e logs. A revisão inclui busca por assinaturas de tokens/chaves e inspeção dos arquivos destinados à publicação; não é uma auditoria de segurança exaustiva. Os dados são sintéticos e a imagem de terminal não mostra dados de clientes ou credenciais. As credenciais do GitHub CLI permanecem fora do projeto.

O inventário final está em [outputs/publicacao-inventario.txt](outputs/publicacao-inventario.txt). A pasta `dist/` não é versionada. O ZIP de entrega é disponibilizado localmente e poderá ser anexado posteriormente a uma Release, caso solicitado.

## 10. Limitações e pendências

- A*, aplicado com a heurística validada, minimiza cada trecho; K-Means e vizinho mais próximo não garantem a rota multiparada globalmente ótima.
- Não há capacidade, janelas de entrega, trânsito real, demandas dinâmicas ou custos fixos. O plano manual é uma referência simulada, não uma amostra de desempenho humano.
- A repetição de buscas e o armazenamento de caminhos completos são adequados ao exemplo pequeno, mas requerem otimização para escala. O carregador pressupõe o esquema dos CSVs.
- Futuras melhorias: cache de distâncias, predecessores, validação formal de entrada, implementação independente de referência, 2-opt, VRP com restrições e mapas reais anonimizados.
- Publicação autorizada e concluída. A página de [GitHub Actions](https://github.com/MaGu1990/rota-inteligente/actions) permite consultar a execução aprovada e as execuções posteriores da consolidação documental.
- Slides, relatório acadêmico externo e vídeo não foram fornecidos. Devem incorporar a arquitetura completa, 16 testes, nomes fictícios e os modos de visualização. Os indicadores numéricos permanecem inalterados.
