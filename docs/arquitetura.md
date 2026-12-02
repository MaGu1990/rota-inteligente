# Arquitetura do dashboard Sabor Express

## Camadas e fluxo

O projeto mantém o motor validado em `src/main.py`. `src/web.py` adapta suas funções para HTTP em `127.0.0.1:3000`, usando `ThreadingHTTPServer`. O frontend em `web/` contém HTML sem framework, CSS responsivo e JavaScript que consome a API com `fetch`. Não há dependências frontend de runtime, CDN, mapa externo, banco de dados ou autenticação de usuários. O protótipo é para uso local e acadêmico.

```mermaid
sequenceDiagram
    actor Usuario
    participant UI as Dashboard
    participant API as API Python
    participant Motor as main.compute
    participant CSV as Dados sintéticos
    Usuario->>UI: Executar cenário / restaurar original
    UI->>API: POST /api/run?scenario=original ou bloqueio
    API->>Motor: compute(block)
    Motor->>CSV: Ler nós, arcos e pedidos
    CSV-->>Motor: Grafo dirigido e coordenadas
    Motor-->>API: Três planos com rotas e métricas
    API->>API: Validar cobertura, ordem, arcos, base e métricas
    API-->>UI: JSON com planos, grafo, parâmetros e validação
    UI->>UI: Atualizar KPIs, SVG, gráficos, tabela e entregadores
```

Cada execução calcula as três estratégias sobre os mesmos dados. Alternar o seletor de estratégia exibe outro plano daquela execução sem repetir o cálculo. O estado do bloqueio é uma configuração pendente até clicar em executar; o badge do grafo representa o cenário efetivamente calculado. A restauração executa novamente o motor sem bloqueio adicional. Em caso de falha, a interface preserva os últimos resultados válidos e apresenta o erro.

## Nomes fictícios e modos de visualização

A coluna `name` de `data/nodes.csv` contém os nomes dos 25 locais. Não há um dicionário de bairros no JavaScript: a API inclui `name` em cada objeto de `graph.nodes`, mantendo `id`, `x` e `y`. O motor `load` continua lendo somente os campos matemáticos e não utiliza os nomes para busca, agrupamento, desempate ou métricas. O nome da base também vem do CSV: Central Sabor Express (N22). Bairros, ruas, praças e estabelecimentos pertencem exclusivamente ao cenário urbano fictício.

O modo operacional exibe nomes e códigos juntos, com partida da central, paradas numeradas e retorno. O modo técnico enfatiza os IDs, abre os caminhos completos e oferece uma tabela dos arcos permitidos e seus pesos. O estado `viewMode` existe somente na apresentação: os dois modos usam exatamente a mesma resposta da API, sem nova execução. Um catálogo permite consultar todos os locais, e cada nó pode ser inspecionado com clique ou foco pelo teclado. Em telas móveis, o mapa tem rolagem interna para preservar a legibilidade dos rótulos.

O tipo estático de local (base, destino ou cruzamento) não determina sozinho uma entrega: ao renderizar `path`, a interface percorre `sequence` em ordem e marca o atendimento na ocorrência correspondente. Assim, uma passagem posterior por Bairro Primavera (N11), já atendido, aparece como trânsito sem nova entrega. Nós intermediários de circulação têm identificação própria e os nomes aparecem também nos percursos completos.

As restrições exibem os nomes da origem e do destino com IDs. Vermelho tracejado representa sentido proibido permanente; laranja tracejado representa interdição simulada. As descrições explicam que o arco dirigido foi excluído e que a via inversa continua disponível nos dados deste experimento. Esses desenhos não adicionam arcos ao grafo dos algoritmos.

## Contrato HTTP

| Método e caminho | Comportamento |
|---|---|
| `GET /` | HTML do dashboard |
| `GET /app.js`, `GET /styles.css` | Recursos locais da interface |
| `GET /api/health` | Estado do servidor, sem execução dos algoritmos |
| `POST /api/run?scenario=original` | Calcular e validar cenário original |
| `POST /api/run?scenario=bloqueio` | Calcular e validar a interdição N12→N13 |
| `GET /api/results?scenario=...` | Compatibilidade de leitura; também calcula uma resposta atual |
| `GET /outputs/...` | Artefatos de terminal em PNG/JSON/CSV; não representam necessariamente a última execução web |

O JSON de simulação contém `scenario`, `generated_at` em UTC, `simulated`, `base`, `orders`, `couriers`, `parameters`, `graph`, `results` e `validation`. `graph` contém coordenadas de todos os nós, arcos disponíveis com pesos em km e restrições direcionais. `results` contém as chaves `manual`, `astar` e `kmeans_astar`, com os mesmos planos do motor. `sequence` representa entregas e `path` o trânsito completo.

A API valida cada plano antes da resposta: multiconjunto de pedidos, início e fim na base, presença de cada arco, distância somada, ordem das paradas e fórmulas de tempo/custo. As respostas não leem os resultados salvos em `outputs/`. A exportação do frontend é um download do JSON recebido, com os metadados da execução.

Erros são apresentados em JSON: cenário inválido (400), origem externa (403), recurso inexistente (404), simulação concorrente (409) e falha de validação/cálculo (500). Um lock serializa cálculos simultâneos; os controles também ficam desabilitados durante a execução. A API serve somente arquivos explicitamente permitidos e restringe os artefatos a `outputs/`. Não é um servidor para exposição pública.

## Representação e indicadores

- O SVG usa os 25 nós, seus nomes e arcos da resposta, sem uma cópia fixa do mapa no frontend. A base, destinos e cruzamentos recebem estilos diferentes. Setas indicam sentidos. As linhas tracejadas vermelha e laranja representam restrições, não ruas disponíveis ao algoritmo.
- As duas rotas usam verde e laranja, com filtro por entregador. Repetições e sobreposições são possíveis; a sequência exata está nos cartões. A reprodução percorre os nós do caminho em passos de 500 ms por arco: é uma ilustração, não uma simulação de tempo real ou de velocidade física.
- Distância total é a soma das duas rotas. A duração principal é o máximo individual, supondo partidas simultâneas. Tempo de trabalho é a soma. Custo operacional apresentado é somente o custo variável estimado de deslocamento.
- Economia percentual usa `(manual.km - selecionado.km) / manual.km * 100`; economia em reais usa a diferença de custos na mesma execução. Não há resultados numéricos fixos no JavaScript.
- Todos os pedidos, vias, custos e indicadores são simulados. A* garante menor caminho por trecho sob a heurística validada; a estratégia multiparada não garante ótimo global.

## Testes e evidência

`test_routes.py` preserva os sete testes originais. `test_api.py` contém seis testes de integração HTTP e validação, incluindo os dois cenários. `test_locations.py` acrescenta três testes de metadados e preservação do modelo, totalizando 16. O fixture `tests/fixtures/model_integrity.json` registra SHA-256 da serialização canônica de posições, arcos e pedidos e das saídas completas de `compute` nos dois cenários, obtidos antes da mudança visual. Nenhuma dessas estruturas matemáticas mudou ao adicionar `name`.

O teste opcional `test_dashboard.cjs` utiliza Chrome real em modo headless com Playwright e verifica também nomes recebidos da API, central, função dos nós, troca de modo, arcos/pesos e 12 atendimentos distintos do trânsito. As capturas são pixels reais do navegador, não mockups. A troca de modo não gera chamadas adicionais à API.

Veja [validação definitiva](../VALIDACAO_FINAL.md), [evidências Full HD e terminal](../evidencias/README.md), [capturas da aplicação](screenshots/README.md), [registro Python](../outputs/testes.txt) e [registro de navegador](../outputs/interface-testes.txt). A [execução remota aprovada](https://github.com/MaGu1990/rota-inteligente/actions/runs/46944811201) validou Python 3.11, Python 3.13 e Chromium. O QA local utiliza Chrome. O job de navegador fixa Ubuntu 24.04 porque Playwright 1.58.2 não suporta o Ubuntu 26.04 atualmente fornecido por `ubuntu-latest`; nenhuma camada funcional foi modificada.
