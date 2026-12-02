# Roteiro de demonstração — Rota Inteligente · Sabor Express

Projeto da disciplina Artificial Intelligence Fundamentals, Engenharia da Computação, UniFECAF. **Tempo máximo sugerido: 3 minutos e 10 segundos.** Todos os locais, pedidos e custos são simulados. Os nomes representam uma cidade fictícia.

## Preparação antes de gravar

1. Instale as dependências e deixe o servidor iniciado em `http://localhost:3000/`.
2. No navegador, use uma janela de 1920×1080, cenário original e estratégia K-Means + A* + vizinho mais próximo, no modo operacional.
3. Deixe o editor aberto em `src/main.py`, nas funções `search`, `route` e `compute`. Abra também `src/web.py`, em `simulate`, sem mostrar configurações de conta ou credenciais.
4. Execute os testes e mantenha o resultado disponível em outro terminal. A gravação pode mostrar a repetição do comando, que termina rapidamente no ambiente validado.
5. Tenha as imagens de [evidencias/](evidencias/README.md) disponíveis caso haja uma falha de captura de tela. Identifique imagens de apoio como evidências previamente geradas, sem apresentá-las como uma nova execução ao vivo.

## Pitch com duração de 3:10

| Tempo | Tela e ação | Mensagem recomendada |
|---|---|---|
| 0:00–0:20 | Dashboard principal | “A Sabor Express precisa reduzir o deslocamento das entregas. Desenvolvemos um laboratório de IA com dados sintéticos: 12 pedidos, dois entregadores e uma malha dirigida de 25 locais.” |
| 0:20–0:45 | Rede no modo operacional; foque Bairro Primavera (N11) e a central | “Os nomes facilitam o uso, mas cada local mantém seu ID técnico. Todos os nomes são fictícios e vêm do CSV. Os entregadores saem e retornam à Central Sabor Express, N22; as setas representam sentidos de circulação.” |
| 0:45–1:10 | Alterne manual, A* e K-Means; abra Desempenho | “O plano manual simulado percorre 72,4 km. Com A* e vizinho mais próximo, são 40 km. Com agrupamento K-Means, 28,4 km: redução estimada de 60,77%. A duração da operação é o máximo entre as rotas; o tempo total soma o trabalho dos entregadores.” |
| 1:10–1:35 | Entregadores e modo técnico; expanda arcos/pesos | “Cada entregador atende seis paradas neste conjunto. A sequência distingue entrega de trânsito por um destino. No modo técnico inspecionamos códigos, pesos e caminhos, sem alterar a execução que gerou os resultados.” |
| 1:35–2:00 | Editor em `search`, `route` e `compute` | “A* usa custo acumulado mais distância euclidiana. Dijkstra usa a mesma busca sem heurística; BFS minimiza arcos. O vizinho mais próximo escolhe a próxima parada pelo menor custo dirigido, e K-Means divide as coordenadas em duas zonas.” |
| 2:00–2:25 | Volte ao navegador; ative bloqueio e execute; restaure | “A interdição remove apenas Avenida Central, N12, para Praça do Sol, N13. As rotas manuais mudam de caminho, mas os totais não aumentam porque existem alternativas de igual custo. As rotas otimizadas já evitavam esse arco. A restauração recalcula o cenário original.” |
| 2:25–2:50 | Terminal com unittest; mostre brevemente `simulate` | “Os 16 testes validam motor, API e nomes. A* e Dijkstra concordam em 1.250 pares, considerando os dois cenários. Verificamos cobertura dos 12 pedidos, retorno à base, arcos permitidos e métricas. O frontend recebe resultados calculados pelo Python.” |
| 2:50–3:10 | Dashboard original e evidência de comparação | “O protótipo é reproduzível e preserva a fundamentação dos algoritmos. A* garante o menor caminho por trecho; o planejamento multiparada é heurístico. Evoluções incluem capacidade, janelas de entrega e mapas reais. Os indicadores são estimativas deste experimento, não economia observada no mundo real.” |

Não tente ler arquivos inteiros durante o pitch. Use os resultados de testes e as funções já posicionadas para respeitar o tempo. A navegação deve ser ensaiada; a execução dos algoritmos é curta, mas o tempo de troca entre telas varia.

## Arquivos e funções para demonstrar

| Arquivo/função | O que explicar |
|---|---|
| `data/nodes.csv` | IDs e coordenadas preservados; `name` é metadado fictício. |
| `data/edges.csv` | Cada linha é um arco dirigido, com distância em km. |
| `src/main.py::search` | `heapq`, f=g+h, heurística euclidiana; Dijkstra com h=0 e BFS com fila FIFO. |
| `src/main.py::route` | Vizinho mais próximo por custo A*, desempate pelo ID e retorno à base. |
| `src/main.py::compute` | KMeans com k=2, semente 42 e dez inicializações; três planos comparáveis. |
| `src/web.py::simulate` | Integração com o motor e validação de cobertura, caminhos, base e métricas antes do JSON. |
| `web/app.js::execute` e `render` | Chamada à API e atualização dos indicadores; não há valores de resultados fixos. |
| `tests/test_routes.py` | Os sete testes originais e a comparação A*/Dijkstra. |
| `tests/test_api.py`, `test_locations.py` | HTTP, tratamento de falhas e preservação do modelo matemático. |

## Comandos

Na primeira instalação, com Python 3.11 ou superior disponível:

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m pip check
```

Servidor, em um terminal que ficará aberto:

```powershell
.\.venv\Scripts\python.exe src/web.py
```

Validação e experimento, em outro terminal:

```powershell
.\.venv\Scripts\python.exe -m unittest discover -s tests -v -b
.\.venv\Scripts\python.exe src/main.py
.\.venv\Scripts\python.exe src/main.py --bloqueio
.\.venv\Scripts\python.exe src/main.py
```

No Linux/macOS, substitua o executável por `.venv/bin/python`. Para o QA opcional de navegador, com Node.js e Chrome disponíveis, use `npm ci` e `npm run test:ui`, mantendo o servidor ativo. Ctrl+C encerra o servidor iniciado no terminal.

## Resultados finais para os slides

| Estratégia | Distância | Tempo total de trabalho | Duração da operação | Custo variável |
|---|---:|---:|---:|---:|
| Manual simulado | 72,4 km | 241,2 min | 121,2 min | R$ 32,58 |
| A* + vizinho mais próximo | 40 km | 144 min | 73,2 min | R$ 18,00 |
| K-Means + A* + vizinho mais próximo | 28,4 km | 109,2 min | 56,4 min | R$ 12,78 |

Redução de distância: **60,77%**. Economia variável: **R$ 19,80 por rodada**. O bloqueio mantém os totais deste conjunto. Todos os pedidos são atendidos uma vez no plano de paradas; passar por um nó não implica atender um pedido.

A publicação foi autorizada e verificada. Utilize nos slides o repositório público **[MaGu1990/rota-inteligente](https://github.com/MaGu1990/rota-inteligente)** e a [execução aprovada do GitHub Actions](https://github.com/MaGu1990/rota-inteligente/actions/runs/46944811201), com Python 3.11, Python 3.13 e Chromium. A entrega é identificada pela tag `v1.0.0`; a fonte definitiva dos resultados locais e remotos é [VALIDACAO_FINAL.md](VALIDACAO_FINAL.md).

Na fala sobre qualidade, acrescente: “Além dos 16 testes locais, a mesma suíte passou em Python 3.11 e 3.13 no GitHub, e a navegação foi validada com Chromium.” O CI foi ajustado para Ubuntu 24.04 por compatibilidade com Playwright 1.58.2, sem mudança dos algoritmos ou dos indicadores.
