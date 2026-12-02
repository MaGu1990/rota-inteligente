# Rota Inteligente — Otimização de Entregas com Algoritmos de IA

Projeto acadêmico da disciplina **Artificial Intelligence Fundamentals**, do curso de Engenharia da Computação da **UniFECAF**. Estudo reproduzível de entregas da empresa fictícia Sabor Express em uma cidade sintética. Não utiliza dados pessoais, endereços reais nem tráfego ao vivo.

![Dashboard em funcionamento com dados calculados](evidencias/01-dashboard-fullhd.png)

Materiais definitivos: [validação final](VALIDACAO_FINAL.md), [roteiro de pitch em até 3:10](DEMONSTRACAO_PITCH.md) e [evidências Full HD, terminal e gráficos](evidencias/README.md). Repositório público: [MaGu1990/rota-inteligente](https://github.com/MaGu1990/rota-inteligente). [Python 3.11, Python 3.13 e navegador aprovados no Actions](https://github.com/MaGu1990/rota-inteligente/actions/runs/46944811201). A entrega definitiva é identificada pela tag `v1.0.0`.

Dashboard local: **http://localhost:3000/**. Inclui indicadores, grafo dirigido interativo, seleção de estratégias, bloqueio e restauração, comparação de distância/tempo/custo e planos por entregador. Consulte a [arquitetura da integração](docs/arquitetura.md) e as [capturas reais](docs/screenshots/README.md).

Os 25 nós possuem nomes de locais **inteiramente fictícios**, definidos na coluna `name` de [nodes.csv](data/nodes.csv). Por exemplo, Bairro Primavera (N11), Vila Aurora (N01) e Praça da Estação (N23). A base é a **Central Sabor Express (N22)**. Os nomes são metadados de apresentação; os algoritmos continuam utilizando os mesmos identificadores, coordenadas e pesos.

Use **Modo operacional** para consultar nomes, indicadores e a sequência numerada das entregas. Use **Modo técnico** para inspecionar códigos, arcos com pesos e o percurso completo, distinguindo atendimento de trânsito. Alternar o modo não executa outra otimização nem modifica os resultados. No mapa, clique ou foque um local para ver sua função; o catálogo reúne os 25 nomes. Em telas pequenas, a malha permite rolagem horizontal interna para manter seus rótulos legíveis.

## 1. Problema e objetivos

A Sabor Express organiza entregas manualmente. Em horários de pico, a sequência inadequada de paradas pode ampliar deslocamento, combustível e atrasos. O objetivo geral é comparar o planejamento manual simulado com busca heurística e agrupamento espacial para reduzir a distância total sem omitir pedidos.

Objetivos específicos:

- Modelar ruas e restrições em um grafo dirigido ponderado.
- Comparar BFS, Dijkstra e A* na busca entre duas paradas.
- Avaliar vizinho mais próximo e K-Means no planejamento multiparada.
- Validar cobertura dos pedidos, circulação, distâncias, tempos e custos.
- Disponibilizar código, dados, gráficos e testes para reprodução.

São 12 pedidos e dois entregadores que partem e retornam à base N22.

## 2. Modelo e grafo

O grafo dirigido G=(V,E) possui 25 vértices em uma grade 5×5 e 79 arcos. As coordenadas estão em quilômetros; cada arco pesa 1,0 ou 1,4 km. Cada peso é pelo menos a distância euclidiana de seus extremos. Não há arestas diagonais. N22→N23 é proibido, mas N23→N22 permanece disponível. A opção `--bloqueio` remove somente N12→N13, deixando 78 arcos.

![Grafo dirigido e sentidos permitidos](outputs/grafo_dirigido.png)

Cada seta representa um arco disponível. A base está destacada. Os pesos exatos estão em [edges.csv](data/edges.csv), as posições em [nodes.csv](data/nodes.csv) e os pedidos em [orders.csv](data/orders.csv).

![Comparação das rotas](outputs/grafo.png)

A figura de rotas sobrepõe percursos; a ordem das paradas está no campo `sequence` de [results.json](outputs/results.json). O campo `path` inclui todos os nós percorridos. Atravessar um destino em trânsito não significa atender seu pedido.

## 3. Fundamentação dos algoritmos

- **A\***: usa uma fila de prioridade com f(n)=g(n)+h(n). g acumula quilômetros e h estima a distância euclidiana ao destino. Como cada arco custa pelo menos a distância entre seus extremos, a desigualdade triangular garante uma heurística consistente e admissível neste conjunto. A* encontra o menor caminho entre duas paradas, com implementação própria usando `heapq`.
- **BFS**: usa fila FIFO e visita por níveis; minimiza quantidade de arcos, sem garantir a menor distância ponderada. Em N01→N10, BFS retorna 2,8 km, enquanto A* retorna 2,0 km; ambos usam dois arcos. BFS participa da comparação didática e dos testes, não dos planos finais de entrega.
- **Dijkstra**: usa o mesmo mecanismo de prioridade com h=0. Serve de referência sem heurística nos testes para todos os pares de nós. Como compartilha código com A*, essa comparação não equivale a duas implementações independentes.
- **K-Means**: aprendizado não supervisionado que minimiza a soma dos quadrados das distâncias aos centroides. Agrupa as coordenadas dos pedidos em k=2 zonas, com `random_state=42` e `n_init=10`. As coordenadas têm a mesma unidade; k representa os dois entregadores, não uma seleção estatística do número de grupos.
- **Vizinho mais próximo**: escolhe a próxima parada pelo menor custo A* a partir da posição atual, com desempate pelo ID do nó. Trata-se de uma heurística gulosa: A* otimiza cada trecho, mas a combinação não garante o ótimo global de um problema de roteamento de veículos.

## 4. Arquitetura e funcionamento

Fluxo: CSVs → grafo dirigido → distribuição dos pedidos → seleção da próxima parada → busca A* por trecho → retorno à base → métricas → exportação.

O módulo `src/main.py` mantém funções separadas por responsabilidade:

| Função | Responsabilidade |
|---|---|
| `read` | Ler tabelas CSV em UTF-8 |
| `load` | Construir o grafo e aplicar a interdição opcional |
| `search` | Executar A*, BFS ou Dijkstra |
| `route` | Planejar uma rota fechada na ordem recebida ou por vizinho mais próximo |
| `compute` | Calcular os três planos sem ler ou escrever saídas anteriores |
| `run` | Exportar JSON, CSV e gráficos e imprimir indicadores |

A interface de linha de comando seleciona o bloqueio e chama `run`. Os caminhos dos dados são resolvidos a partir do arquivo Python, independentemente da pasta de execução. Em grafo desconectado, a busca lança `ValueError`, sem fabricar percurso.

No dashboard, `web/app.js` chama `POST /api/run?scenario=original|bloqueio`. `src/web.py` executa `compute` diretamente, valida as rotas e retorna resultados, grafo, pedidos e parâmetros em JSON. O frontend desenha o grafo em SVG e as comparações com os valores da resposta, sem indicadores fixos. A troca de estratégia usa os três planos calculados na mesma execução; mudar o bloqueio exige executar novamente. Restaurar recalcula o cenário original. A API não sobrescreve os PNGs/CSVs do experimento de terminal; a exportação JSON do dashboard contém a execução atual.

```mermaid
flowchart LR
    UI[Dashboard HTML / CSS / JavaScript] -->|POST /api/run| API[API local Python :3000]
    CSV[Dados CSV sintéticos] --> MOTOR[compute: A* / K-Means / vizinho]
    API --> MOTOR
    MOTOR --> VAL[Validação de cobertura, arcos e métricas]
    VAL -->|JSON calculado| UI
    UI --> SVG[Grafo SVG, indicadores e comparações]
```

## 5. Experimento e resultados computacionais

Os três planos usam os mesmos pedidos, dois entregadores e retorno à base:

1. **Manual simulado**: distribuição alternada pela ordem dos CSVs, preservando a ordem em cada rota; A* calcula os trechos, tornando a referência conservadora.
2. **A\* + vizinho mais próximo**: mantém a distribuição alternada, reordenando as paradas.
3. **K-Means + A\* + vizinho mais próximo**: agrupa espacialmente os pedidos e reordena cada grupo.

Parâmetros hipotéticos: velocidade média de 20 km/h, atendimento de 2 min/pedido e custo variável de R$ 0,45/km. Para cada rota: tempo = km/20×60 + 2×pedidos. O tempo total soma o trabalho dos entregadores; a maior duração representa a operação com partidas simultâneas. O custo considera somente a distância.

| Cenário original | Distância | Tempo total | Maior duração | Custo variável |
|---|---:|---:|---:|---:|
| Manual simulado | 72,4 km | 241,2 min | 121,2 min | R$ 32,58 |
| A* + vizinho mais próximo | 40,0 km | 144,0 min | 73,2 min | R$ 18,00 |
| K-Means + A* + vizinho mais próximo | 28,4 km | 109,2 min | 56,4 min | R$ 12,78 |

![Distâncias totais por estratégia](outputs/comparacao.png)

A redução estimada de distância é (72,4−28,4)/72,4×100 = **60,77%**. A redução de tempo total é 54,73% e a economia variável estimada é R$ 19,80 por rodada. Todos os valores esperados foram reproduzidos, sem ajuste dos dados ou algoritmos para forçar os resultados. A economia decorre dos parâmetros, não de uma observação real. O plano manual foi definido para ilustrar dispersão e não é uma amostra do desempenho humano.

### Comparação com a interdição

| Estratégia | Original (km) | Bloqueio (km) | Variação |
|---|---:|---:|---:|
| Manual | 72,4 | 72,4 | 0,0 |
| A* + vizinho mais próximo | 40,0 | 40,0 | 0,0 |
| K-Means + A* + vizinho mais próximo | 28,4 | 28,4 | 0,0 |

As duas rotas manuais mudam de trajeto, mas há alternativas de igual custo para os trechos planejados. As rotas otimizadas já evitavam N12→N13 e não mudam. Isso não significa ausência de impacto em qualquer viagem: o caminho isolado N12→N13 passa de 1,0 km para 3,0 km, por N12→N02→N03→N13.

Veja [rotas com bloqueio](outputs/bloqueio/results.json), [métricas com bloqueio](outputs/bloqueio/metrics.csv) e [grafo interditado](outputs/bloqueio/grafo_dirigido.png). O cenário original permanece salvo separadamente.

## 6. Instalação e reprodução

### Interface local no navegador

Após instalar as dependências, execute na pasta do projeto:

```powershell
.\.venv\Scripts\python.exe src/web.py
```

No Linux/macOS, use `.venv/bin/python src/web.py`. Abra **http://localhost:3000/** e mantenha o processo ativo. Na abertura, a interface executa o cenário original. Selecione a estratégia; ative o bloqueio se desejar e clique em **Executar simulação**. O botão **Restaurar original** recalcula o cenário sem a interdição adicional. **Exportar resultados** baixa o JSON da execução atual. Para encerrar o servidor iniciado no terminal, pressione Ctrl+C. Use `--port 3001` se desejar outra porta.

O servidor HTTP usa a biblioteca padrão do Python e o motor depende das bibliotecas em `requirements.txt`. O frontend é HTML/CSS/JavaScript sem dependências de runtime, CDNs ou serviços externos. Os arquivos ficam em `web/` e a API em `src/web.py`. Node.js não é necessário para utilizar o sistema.

### Execução pelo terminal

Requer Python 3.11 ou superior. Ambiente validado localmente: Python 3.13.3, NumPy 2.3.5, Matplotlib 3.10.8 e scikit-learn 1.8.0. `pip check` não encontrou incompatibilidades.

Na pasta do projeto:

```bash
python -m venv .venv
```

Ative no Windows PowerShell:

```powershell
.\.venv\Scripts\Activate.ps1
```

Ou no Linux/macOS:

```bash
source .venv/bin/activate
```

Instale e execute na sequência:

```bash
python -m pip install -r requirements.txt
python -m pip check
python src/main.py
python -m unittest discover -s tests -v
python src/main.py --bloqueio
python src/main.py
```

Se a ativação do PowerShell for bloqueada, use `.\.venv\Scripts\python.exe` em lugar de `python`; não é necessário alterar a política de execução. No Linux/macOS, use `.venv/bin/python`.

`requirements.txt` fixa dependências diretas. Para repetir também as versões transitivas do ambiente local em Python 3.13, instale `python -m pip install -r requirements-lock.txt`. O lock registra versões sem hashes e não garante identidade binária entre plataformas. Para Python 3.11, utilize o arquivo de dependências diretas.

O comando sem argumentos exporta em `outputs/`; `--bloqueio` exporta em `outputs/bloqueio/`. A última execução deve ser a original para acompanhar o roteiro de demonstração. Não há chave de API. O ambiente `.venv/` é ignorado pelo Git.

## 7. Testes e qualidade

**16 testes Python passaram localmente**: sete testes originais do motor, preservados, seis da API e três de metadados e integridade matemática. O motor compara A* e Dijkstra em 1.250 pares (25×25×2), valida BFS, condição da heurística, restrições direcionais, cobertura, métricas, seleção gulosa e casos de erro/rota vazia. A API é testada por HTTP real em porta efêmera: ambos os cenários, concordância com o motor, arquivos estáticos, isolamento de arquivos, origem externa, concorrência e tratamento de falhas. Os novos testes conferem os 25 nomes vindos do CSV e comparam hashes do modelo e das rotas completas, registrados antes da inclusão dos nomes. Alterar um nome não altera a otimização. Os testes não dependem de JSON anterior.

O teste de navegador também passou em Google Chrome headless via Playwright: seleção das estratégias, nomes dos 25 nós fornecidos pela API, central, distinção de entrega/trânsito, modos operacional/técnico, 79 arcos com pesos, planos por entregador, gráficos, filtro de rotas, reprodução, bloqueio, restauração, exportação e tela móvel de 390 px. Foram observadas três execuções HTTP reais e nenhum erro JavaScript. Para reproduzir essa verificação opcional, com Node.js e Google Chrome instalados e o servidor em execução:

```bash
npm ci
npm run test:ui
```

O Playwright é dependência exclusiva de desenvolvimento. Esse teste regenera as capturas de página completa em `docs/screenshots/`, as telas Full HD em `evidencias/` e o registro em `outputs/interface-testes.txt`. As larguras verificadas são 390, 768, 1024, 1366 e 1920 px. A captura de terminal em `evidencias/08-terminal-testes.png` registra uma execução real do unittest no console do Windows.

Veja [registro dos testes](outputs/testes.txt), [execuções completas](outputs/execucoes.txt) e [relatório de validação](docs/validacao.md). Não foi medida porcentagem de cobertura de linhas.

O [GitHub Actions](.github/workflows/tests.yml) executa Python 3.11 e 3.13 em Linux, com instalação, `pip check`, testes e ambos os cenários. Um segundo job instala Chromium, inicia o servidor, executa o teste de navegador e disponibiliza as capturas como artefato. Localmente, o padrão é Chrome; para usar o Chromium instalado pelo Playwright, defina `ROTA_BROWSER_CHANNEL=chromium`. Os três jobs foram aprovados; consulte o [registro remoto](outputs/validacao-remota.json). O job de navegador fixa Ubuntu 24.04 por compatibilidade com Playwright 1.58.2.

## 8. Estrutura

```text
.github/workflows/tests.yml
.gitignore
README.md
VALIDACAO_FINAL.md
DEMONSTRACAO_PITCH.md
requirements.txt
requirements-lock.txt
data/
  nodes.csv
  edges.csv
  orders.csv
src/
  main.py
  web.py
web/
  index.html
  app.js
  styles.css
tests/
  test_routes.py
  test_api.py
  test_locations.py
  test_dashboard.cjs
  fixtures/model_integrity.json
docs/
  modelo.md
  validacao.md
  arquitetura.md
  screenshots/
evidencias/
  README.md
  *.png
  graficos/
scripts/
  package.py
package.json
package-lock.json
outputs/
  results.json
  metrics.csv
  grafo_dirigido.png
  grafo.png
  comparacao.png
  testes.txt
  execucoes.txt
  interface-testes.txt
  api-original.json
  api-bloqueio.json
  publicacao-inventario.txt
  bloqueio/
    results.json
    metrics.csv
    grafo_dirigido.png
    grafo.png
    comparacao.png
```

Para gerar o pacote completo sem ambiente virtual, caches, credenciais ou metadados Git, execute `python scripts/package.py`. O ZIP definitivo será criado em `dist/PROJETO_ROTA_INTELIGENTE_FINAL.zip`, junto ao arquivo `.sha256`. Contém também os relatórios finais, roteiro e evidências. A pasta `dist/` não é versionada. Extraia o ZIP, entre na pasta `rota-inteligente`, crie um novo ambiente virtual e siga as instruções de instalação acima.

## 9. Limitações e melhorias futuras

A cidade e os pedidos são sintéticos. Não há capacidade de veículos, janelas de entrega, trânsito, demanda dinâmica, prioridade de pedidos nem custos fixos. K-Means não considera sentidos das ruas ou equilíbrio de trabalho. Seus rótulos não representam identidades permanentes de entregadores e podem variar entre ambientes.

As buscas armazenam caminhos completos na fila e a seleção gulosa repete buscas, crescendo aproximadamente de forma quadrática no número de pedidos por grupo. A* pode explorar todo o grafo no pior caso. O carregador pressupõe CSVs no esquema documentado; alterações de dados exigem nova validação. O protótipo não é um serviço de produção.

Melhorias: cache de distâncias, reconstrução de caminhos por predecessores, validação formal dos CSVs, comparação com uma implementação independente de caminhos mínimos, 2-opt, solucionador VRP com restrições, análise de sensibilidade e validação com mapas reais e dados anonimizados.

## 10. Referências técnicas

- [Python — heapq](https://docs.python.org/3/library/heapq.html): fila de prioridade.
- [Python — deque](https://docs.python.org/3/library/collections.html#collections.deque): fila FIFO.
- [NetworkX — A* shortest path](https://networkx.org/documentation/stable/reference/algorithms/generated/networkx.algorithms.shortest_paths.astar.astar_path.html): referência conceitual; o projeto implementa sua própria busca.
- [Scikit-learn — KMeans](https://scikit-learn.org/stable/modules/generated/sklearn.cluster.KMeans.html): algoritmo e parâmetros de agrupamento.
- [Google OR-Tools — Vehicle Routing](https://developers.google.com/optimization/routing): contexto e extensões para VRP.
- UniFECAF: orientações da disciplina Artificial Intelligence Fundamentals fornecidas ao estudante; o documento institucional não integra este pacote.

## 11. Apresentação acadêmica

O [modelo de dados e roteiro](docs/modelo.md) orienta a demonstração. Os indicadores originais foram preservados. A apresentação deve mencionar os locais fictícios, os dois modos de leitura, a comparação com bloqueio, os 16 testes Python e o QA de navegador, a arquitetura interface/API/motor e a separação entre cálculo e exportação. Não foram fornecidos relatório acadêmico externo ou slides para edição; confira esses materiais antes da entrega. O link do vídeo será incluído pelo estudante após sua publicação.
