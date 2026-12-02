# Relatório de revisão e validação

Validação local em 2 de dezembro de 2026, Windows, Python 3.13.3.

Este documento mantém o histórico da revisão. A consolidação definitiva, com evidências Full HD, terminal, testes repetidos, inventário de publicação e pendências remotas, está em [VALIDACAO_FINAL.md](../VALIDACAO_FINAL.md). O roteiro final está em [DEMONSTRACAO_PITCH.md](../DEMONSTRACAO_PITCH.md).

## Escopo e achados

Todos os arquivos originais foram inspecionados: código, testes, três CSVs, documentação, requisitos, regras do Git e saídas JSON/CSV/texto/imagens. A arquitetura de módulo único é suficiente para o porte acadêmico; cálculo e exportação foram separados para melhorar a testabilidade sem introduzir uma estrutura desnecessária.

A*, BFS e Dijkstra estão coerentes com o grafo fornecido. A heurística euclidiana respeita a condição de consistência porque os pesos dos arcos são pelo menos as distâncias entre seus extremos. Dijkstra compartilha a implementação de prioridade de A*, portanto não constitui uma implementação de referência completamente independente. K-Means usa dois grupos, semente 42 e dez inicializações. Vizinho mais próximo usa custos de caminho dirigido, com desempate pelo nó. Os algoritmos e a ordem dos dados não foram ajustados para alcançar indicadores predefinidos.

O problema principal dos testes originais era a dependência de um JSON anterior: a cobertura podia representar uma execução diferente da atual e falhava em uma cópia sem saídas. Agora os testes calculam os planos de ambos os cenários diretamente. O bloqueio também sobrescrevia resultados originais; agora suas saídas ficam em `outputs/bloqueio/`.

## Alterações para revisão

- Código formatado, imports organizados e funções documentadas.
- Função `compute` sem efeitos de arquivo, separada de `run`.
- Erro explícito para método de busca desconhecido e nós inexistentes.
- Sete testes do motor preservados e seis novos da API, com validação dos custos, métricas, paradas e restrições; QA de navegador adicional.
- Novo diagrama com setas para mostrar a direção das ruas.
- README acadêmico ampliado e roteiro de apresentação atualizado.
- Dependências transitivas registradas em `requirements-lock.txt`, para Python 3.13; requisitos diretos originais mantidos.
- GitHub Actions preparado para Python 3.11 e 3.13; `.gitignore` ampliado.
- Git inicializado com branch `main`, sem commit, push ou publicação antecipados.

## Ambiente e execução

Ambiente virtual criado em `.venv/`, excluído do Git. Dependências diretas instaladas: NumPy 2.3.5, Matplotlib 3.10.8 e scikit-learn 1.8.0. `pip check` terminou com código 0. O formatador foi usado apenas como ferramenta local e não integra os requisitos de execução ou o lock.

A sequência exigida foi executada com o Python do ambiente virtual: cenário original, unittest, bloqueio e cenário original novamente. Todos os comandos terminaram com código 0 na validação final. Consulte `outputs/execucoes.txt` e `outputs/testes.txt`.

Uma tentativa preliminar ocorreu antes de terminar a instalação de dependências e falhou por ausência temporária de scikit-learn. A instalação foi concluída e toda a sequência foi repetida com sucesso; essa falha não foi tratada como um resultado aprovado.

## Resultados

| Estratégia | km | Tempo total (min) | Maior duração (min) | Custo (R$) |
|---|---:|---:|---:|---:|
| Manual | 72,4 | 241,2 | 121,2 | 32,58 |
| A* + vizinho mais próximo | 40,0 | 144,0 | 73,2 | 18,00 |
| K-Means + A* + vizinho mais próximo | 28,4 | 109,2 | 56,4 | 12,78 |

Redução estimada da distância: **60,77%**, sem divergência dos valores esperados. Os 12 pedidos foram cobertos uma vez no plano de atendimento em cada estratégia, nos dois cenários. Rotas partem e retornam a N22, usam somente arcos disponíveis e apresentam distância igual à soma de seus pesos. Tempos e custos foram recalculados nos testes.

Com bloqueio, os indicadores da tabela permanecem iguais. As duas rotas manuais mudam de caminho por alternativas de mesmo custo nos trechos planejados. As rotas otimizadas não mudam. O trecho isolado N12→N13 passa de 1 km para 3 km, demonstrando que a interdição foi aplicada efetivamente.

## Qualidade e limites da evidência

Os gráficos foram regenerados e inspecionados visualmente. As imagens são PNGs locais com caminhos relativos no README, compatíveis com a renderização do GitHub. Não foi possível verificar a página remota antes da publicação. Links técnicos de A*, KMeans e OR-Tools foram abertos e responderam com documentação oficial.

A revisão dos arquivos destinados ao repositório não identificou credenciais, tokens ou dados pessoais. O conjunto é sintético. Credenciais do GitHub CLI ficam fora do projeto. A verificação não representa uma auditoria de segurança exaustiva.

Na revisão atual, **16 testes Python passaram**: os sete do motor, preservados, seis da API e três novos de metadados e integridade. A comparação A*/Dijkstra continua cobrindo 1.250 pares. O teste de navegador também passou em Chrome headless com Playwright. Não foi medida cobertura percentual de linhas. O CI Python está configurado, mas seu sucesso remoto só poderá ser confirmado após o push. A compatibilidade local foi exercitada em Python 3.13.3; Python 3.11 depende da matriz remota.

O carregador pressupõe o esquema dos CSVs. Otimização global, janelas de tempo, capacidade, tráfego e calibração real continuam fora do escopo acadêmico. Para evolução, priorizar validação de entrada, cache de distâncias, teste com implementação independente e um solucionador VRP.

## Coerência acadêmica e publicação

### Interface local adicionada

A interface anterior foi substituída por um dashboard logístico em `http://localhost:3000/`. O servidor `src/web.py` chama diretamente `main.compute`, sem subprocesso, e valida as rotas antes de responder. `web/index.html`, `styles.css` e `app.js` formam a apresentação. Não foram alterados o motor, os campos matemáticos dos dados, os sete testes originais ou os indicadores acadêmicos. A coluna `name` foi adicionada posteriormente para melhorar a leitura operacional.

Foram acrescentados: KPIs de pedidos/entregadores, distância, duração, custo variável e economia; grafo SVG com 25 nós, 12 destinos, base, arcos dirigidos, restrições e rotas coloridas; filtro por entregador e reprodução ilustrativa; seleção das três estratégias; bloqueio e restauração; gráficos de distância/tempo/custo, tabela e cartões com as sequências de atendimento e caminhos completos; exportação da execução em JSON. Os números e o mapa vêm da API e não estão fixados no frontend. O tempo principal é a maior duração; o tempo somado aparece separadamente.

Os seis testes novos cobrem HTTP real em servidor isolado, concordância da API com o motor nos dois cenários, arquivos estáticos, cenários inválidos, isolamento de arquivos, origem externa, conflito de execução e tratamento de falha/liberação do lock. A validação também rejeita uma distância propositalmente adulterada no teste. A primeira execução dessa nova suíte identificou uma corrida entre envio da resposta e liberação do lock; o lock agora é liberado antes de enviar a resposta e o teste passou.

O QA de navegador foi executado com Playwright 1.58.2 e Google Chrome headless. Foram verificados seleção das três estratégias e respectivos indicadores, 25 nós, dois cartões de entregadores, três linhas comparativas, filtro de rotas, reprodução, bloqueio, restauração, exportação JSON e ausência de transbordamento horizontal em 390 px. Foram observadas três chamadas reais à API (inicialização, bloqueio e restauração), sem erro JavaScript. O primeiro teste identificou uma sobreposição visual no switch que interceptava o clique; o posicionamento do input foi corrigido e a verificação completa passou sem cliques forçados.

Capturas reais desktop original/bloqueio e móvel foram geradas em `docs/screenshots/` e inspecionadas. O teste é reproduzível com `npm ci` e `npm run test:ui`, tendo o servidor local e o Chrome disponíveis. Node.js/Playwright são opcionais para QA; a aplicação continua exigindo somente o ambiente Python já descrito. Consulte `outputs/interface-testes.txt`. O servidor permanece restrito a 127.0.0.1.

O pacote definitivo é gerado por `python scripts/package.py`, com código, dados, saídas, screenshots, documentação, testes e workflow; exclui ambiente virtual, node_modules, caches, credenciais, metadados Git e o próprio diretório de distribuição. O SHA-256 acompanha o ZIP. A publicação no GitHub ainda depende de aprovação.

O pacote é conferido por extração em diretório temporário e execução da suíte nessa cópia, usando o interpretador do ambiente validado. O CRC e o SHA-256 acompanham a verificação. Essa checagem não equivale a instalar todas as dependências em um segundo sistema operacional. O endpoint `http://localhost:3000/api/health` respondeu 200 OK após a atualização.

Os indicadores originais foram mantidos. Relatório e slides externos não estavam na pasta: o estudante deverá atualizar a quantidade de testes (16 Python e QA de navegador), os nomes fictícios e modos de visualização, a arquitetura interface/API/motor, as capturas, o nome da função de agrupamento, a separação das saídas e a análise do bloqueio, conforme `docs/modelo.md`. O vídeo não foi fornecido.

### Revisão de usabilidade e preservação matemática

Foram acrescentados nomes de locais fictícios aos 25 registros de `data/nodes.csv`. A API transmite `name` junto ao ID técnico e às coordenadas. O frontend não possui um dicionário fixo de bairros ou da central. O modo operacional apresenta o nome com o ID, a Central Sabor Express como partida/retorno e a sequência numerada de entregas. O modo técnico preserva os códigos no grafo, disponibiliza os arcos com pesos e expande os percursos completos.

Os percursos diferenciam atendimento de entrega, trânsito por cruzamento e trânsito sem atendimento por um destino. A classificação considera a ordem de `sequence` em cada ocorrência de `path`, evitando contar uma passagem como nova entrega. As restrições apresentam nomes e IDs das duas extremidades, explicam a direção proibida e distinguem visualmente sentido proibido (vermelho) e interdição simulada (laranja).

Antes da alteração dos dados, foram registrados hashes SHA-256 do modelo canônico (coordenadas, arcos, pesos e pedidos) e dos resultados completos nos dois cenários. Os três novos testes verificam esses hashes, os 25 nomes e o fato de uma mudança de nome não alterar os resultados. Manual = 72,4 km; A* + vizinho = 40 km; K-Means + A* + vizinho = 28,4 km; redução = 60,77%. Nenhum campo de topologia, coordenada, peso, pedido ou regra de otimização foi alterado.

O QA do Chrome foi ampliado para verificar os nomes recebidos da API nos 25 nós, a central no início das rotas, inspeção de destino e cruzamento, restrições com nomes, os dois modos sem novas chamadas à API, 79 arcos no painel técnico, pesos dos trechos e 12 atendimentos nas rotas expandidas. Quatro capturas reais foram atualizadas: operacional original, bloqueio, técnico e móvel. O mapa móvel permite rolagem horizontal interna, sem transbordamento da página. Todos os locais pertencem ao cenário urbano fictício, sem endereços reais.

A publicação pública permanece condicionada à revisão e autorização do usuário. Ainda não existe um link público confirmado, nem um resultado remoto de GitHub Actions. O login pelo navegador foi concluído e a API confirmou a conta `MaGu1990`. A consulta não encontrou um repositório `MaGu1990/rota-inteligente` existente. A verificação da API precisou de execução fora da restrição de rede: no ambiente restrito retornava HTTP 401 mesmo após o login, enquanto a consulta autorizada confirmou a conta. Nenhum token foi salvo no projeto.
