# Modelo de dados e demonstração

Para a apresentação final em até 3:10, utilize [DEMONSTRACAO_PITCH.md](../DEMONSTRACAO_PITCH.md). A fonte definitiva dos resultados é [VALIDACAO_FINAL.md](../VALIDACAO_FINAL.md).
- nodes.csv: id único, x/y em quilômetros no plano sintético e `name` com o nome fictício do local. Os 25 nomes são metadados de apresentação; a base N22 recebe o nome Central Sabor Express. Coordenadas e identificadores foram preservados.
- edges.csv: origin/destination referenciam nodes.csv; km positivo e >= distância euclidiana; cada linha é um arco dirigido.
- orders.csv: order identifica pedido, node indica destino. Os destinos são únicos no cenário base; a base é N22.
- results.json: `sequence` são paradas atendidas, `path` são nós de trânsito; km soma pesos dos arcos.
- metrics.csv: km total, total_min (soma dos tempos), max_min (máximo), cost (estimativa variável).

Demonstração:

1. Execute `python src/main.py` e apresente `outputs/grafo_dirigido.png`, explicando a restrição N22→N23.
2. Abra `outputs/grafo.png`, mostre a função `search` e a formação dos grupos em `compute`, depois abra `outputs/metrics.csv`.
3. Execute `python -m unittest discover -s tests -v`: são 16 testes, sete originais do motor, seis da API e três de metadados/integridade, incluindo os dois cenários e a comparação de 1.250 pares A*/Dijkstra.
4. Execute `python src/main.py --bloqueio` e mostre `outputs/bloqueio/grafo_dirigido.png` e `outputs/bloqueio/results.json`. Os totais permanecem iguais, mas as duas rotas manuais mudam de caminho. N12→N13 isoladamente passa de 1 km para 3 km.
5. Execute novamente `python src/main.py` para concluir com o cenário original.

Explique que A* garante ótimo por trecho e que K-Means/vizinho mais próximo não garantem ótimo global. Diferencie tempo total dos entregadores da maior duração individual. Os indicadores originais de 72,4 km, 40 km, 28,4 km e 60,77% foram preservados.

Para demonstrar o sistema integrado, execute `python src/web.py` e abra `http://localhost:3000/`. Apresente o aviso de dados simulados, alterne estratégias, mostre a base e os destinos, filtre por entregador, execute o bloqueio e restaure o original. Diferencie duração da operação e tempo total de trabalho. A reprodução do percurso é ilustrativa, sem representar velocidade real. Mostre a arquitetura em `docs/arquitetura.md` e as capturas em `docs/screenshots/`.

Apresente os nomes fictícios no modo operacional e a Central Sabor Express (N22) como partida e retorno. Alterne para o modo técnico e mostre a tabela de arcos/pesos e os caminhos expandidos, distinguindo atendimento de trânsito. Explique que os nomes são lidos do CSV e não participam do cálculo. Mostre os nomes das duas extremidades de cada restrição e o sentido específico que foi removido.

Relatório acadêmico e slides externos não foram fornecidos. Atualize neles a contagem dos testes (16 Python e QA de navegador), os nomes fictícios, os modos operacional/técnico, a integração interface/API/motor, a referência à formação de grupos (`compute`), a pasta de saída do bloqueio e a explicação de seus efeitos. Não é necessário alterar os indicadores do cenário original. O vídeo de apresentação continua pendente.
