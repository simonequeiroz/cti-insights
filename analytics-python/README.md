# Ciência de dados — Python (pandas + FastAPI)

Recebe do backend (Spring Boot) as linhas **já validadas** e faz o ETL:
- **limpeza.py** padroniza (`ana souza` → `Ana Souza`, `IND.` → `Indústria`, texto → número e data)
- **analise.py** calcula (média, mediana, desvio padrão, quartis, totais por segmento, nível, consultor, serviço e mês, e correlação)
- **insights.py** escreve as frases
- **upsell.py** encontra os clientes com oportunidade de contratar mais serviços e o segmento com potencial
- **banco.py** grava no PostgreSQL do Neon (cliente, consultor, serviço, contrato, o resultado das contas em `estatistica` e as frases em `insight`) e atualiza o status do envio em `telemetria`

O Python **não devolve dados** ao backend: o `POST /etl` responde só `{"ok": true, "telemetriaId": ...}`. O backend lê o resultado no banco.

## Rodar
```
cd analytics-python
python -m venv .venv
.venv\Scripts\activate            (Mac/Linux: source .venv/bin/activate)
pip install -r requirements.txt
copy .env.example .env            (preencha com os dados de Connection Details do painel do Neon)
uvicorn api:app --port 8000
```
Teste: http://localhost:8000/saude → `{"status":"ok"}` e http://localhost:8000/docs (tela de teste; use `/testar` com `amostras/clientes.json`, não grava nada).

Esperado no `/testar` com `amostras/clientes.json`: 2 clientes, média 1135000.0, mediana 1135000.0 e desvio padrão 1011162.7.

Conexão com o banco: `python testar_conexao.py` deve mostrar `Conectou!`.

Hipótese H01 da Sprint 1: `python teste_h01.py` envia 100 registros com erros de grafia ao `/testar` e confere a padronização (não grava nada).

## Arquivos
```
api.py              recebe o POST /etl (e o /testar) e chama o main.py
main.py             coordena: confere o envio, limpa, calcula e grava
limpeza.py          limpa e padroniza
analise.py          faz as contas
insights.py         escreve as frases
upsell.py           encontra as oportunidades de upsell
banco.py            único arquivo que fala com o banco
config.py           lê o .env
testar_conexao.py   confere a conexão com o banco
amostras/           JSON de exemplo para testar sem backend e sem banco
```

## Gráficos de estatística (bloco `graficos`)
O Dashboard mostra três gráficos do faturamento: **dispersão**, **histograma**
e **boxplot por segmento** (segmento × faturamento_anual, como pede a planilha
"Ciência de Dados" da disciplina; desenhado com Chart.js e o plugin
`@sgratzl/chartjs-chart-boxplot`). Enquanto o `analise.py` não envia o bloco `graficos`, o front
calcula com a lista de clientes ([`utils/estatistica.js`](../frontend-vue/src/utils/estatistica.js)),
com o mesmo método do pandas e do scipy (conferido: diferença menor que 10⁻¹²).
Com filtro ligado, o front sempre calcula, como no resto da tela.

Para o Python passar a enviar esses números, acrescente ao JSON de
`calcular()` (os valores são números simples, sem formatação):

```json
"graficos": {
  "dispersao": [{ "nome": "Hospital Vida", "servicos": 3, "faturamento": 6900000.0 }],
  "histograma": [{ "de": 0, "ate": 2000000, "clientes": 20 }],
  "boxplotPorSegmento": [
    {
      "segmento": "Comércio", "clientes": 8,
      "minimo": 450000.0, "q1": 595000.0, "mediana": 695000.0, "q3": 832500.0, "maximo": 3400000.0,
      "limiteInferior": 238750.0, "limiteSuperior": 1188750.0,
      "bigodeInferior": 450000.0, "bigodeSuperior": 990000.0,
      "outliers": [{ "nome": "Supermercado União", "faturamento": 3400000.0 }]
    }
  ]
}
```

(Os números acima mostram só o formato; não são os da carteira atual.)

Regras, iguais às do front:
- **Boxplot:** uma entrada por segmento, em ordem alfabética
  (`df.groupby("segmento")`). Quartis e outliers calculados **dentro de cada
  segmento**.
- **Quartis:** `Series.quantile()` (método linear, o padrão do pandas).
- **Outliers:** abaixo de `Q1 − 1,5 × IQR` ou acima de `Q3 + 1,5 × IQR`. Os
  bigodes vão até o último cliente dentro desses limites.
- **Histograma:** faixas de tamanho "redondo" (1, 2, 2,5 ou 5 × 10ⁿ). O número
  de faixas segue a regra de Sturges (`1 + log₂ n`), entre 3 e 10. Cada faixa
  inclui o início e exclui o fim; a última inclui também o fim.
- **Correlação:** o gráfico usa o bloco `correlacao`, que já existe. Se
  `p ≥ 0,05`, a tela escreve "Sem relação clara".

## Qui-quadrado (bloco `quiQuadrado`)
Testa se o **nível do cliente (A/B/C) depende do segmento**, como pede a
planilha "Ciência de Dados" da disciplina. Usa `scipy.stats.chi2_contingency`
na tabela de contingência `pd.crosstab(segmento, nivel_cliente)`.

```json
"quiQuadrado": {
  "quiQuadrado": 17.275, "p": 0.068502, "grausLiberdade": 10, "n": 32,
  "vCramer": 0.52, "celulasPoucoEsperadas": 100.0, "confiavel": false,
  "tabela": [{ "segmento": "Comércio", "A": 1, "B": 3, "C": 4 }],
  "interpretacao": "Sem associação clara entre o segmento e o nível do cliente (...)"
}
```

Como a frase é escrita (vai para os insights):
- **p < 0,05:** "Há associação (fraca, moderada ou forte)". A força vem do
  **V de Cramér**: forte ≥ 0,5; moderada ≥ 0,3.
- **p ≥ 0,05:** "Sem associação clara".
- **Regra de Cochran:** se mais de 20% das células têm frequência esperada
  menor que 5 (ou alguma menor que 1), a frase avisa que o resultado é **só
  indicativo**. Com a carteira de 32 clientes e 18 combinações de segmento e
  nível, é o que acontece.

A frase só aparece no Dashboard depois que a planilha é importada de novo,
porque as estatísticas são calculadas e gravadas na importação.

## Deploy
Comando: `uvicorn api:app --host 0.0.0.0 --port $PORT` (rode dentro da pasta `analytics-python`).
Variáveis: `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_SSLMODE=require`, `ETL_API_KEY`.

O `.env` tem a senha do banco e **não vai para o Git**.

## Situação atual
Integrado. O backend chama o `POST /etl` a cada planilha enviada, e o Python grava o resultado nas tabelas do Neon. O fluxo completo, do upload ao dashboard, foi testado de ponta a ponta.
