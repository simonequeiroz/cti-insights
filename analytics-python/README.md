# Ciência de dados — Python (pandas + FastAPI)

Serviço de **ETL** do CTI Insights. Recebe do back-end (Spring Boot) as linhas
**já validadas**, padroniza os dados, calcula as estatísticas da carteira,
encontra as oportunidades de upsell, escreve os insights em texto e grava tudo
no PostgreSQL do Neon. O dashboard mostra o que este serviço gravou.

O Python **não devolve dados** ao back-end: o `POST /etl` responde só
`{"ok": true, "telemetriaId": ...}`. O back-end lê o resultado no banco.

## Endereços

| | Produção (Render) | Local |
|---|---|---|
| Saúde (health check) | https://cti-insights-python.onrender.com/saude | http://localhost:8000/saude |
| Documentação interativa (Swagger) | https://cti-insights-python.onrender.com/docs | http://localhost:8000/docs |
| Documentação de leitura (ReDoc) | https://cti-insights-python.onrender.com/redoc | http://localhost:8000/redoc |

`/saude` responde `{"status":"ok"}`. O Render gratuito "dorme" após 15 minutos
sem uso: abra `/saude` e espere cerca de 1 minuto antes de importar uma
planilha.

## Stack

| Pacote | Versão mínima | Uso |
|---|---|---|
| FastAPI | 0.115 | API HTTP (`api.py`) |
| Uvicorn | 0.30 | Servidor que mantém a API ligada |
| Pydantic | instalado com o FastAPI | Valida o corpo do `POST /etl` (classe `Pedido`) |
| pandas | 2.2 | Tabelas: limpeza, agrupamentos e medidas |
| NumPy | 1.26 | Cálculo numérico usado pelo pandas e pelo SciPy |
| SciPy | 1.13 | Correlação de Pearson e Spearman e qui-quadrado |
| SQLAlchemy | 2.0 | Conexão e transações com o PostgreSQL |
| psycopg | 3.2 | Driver do PostgreSQL |
| python-dotenv | 1.0 | Lê o arquivo `.env` |

As versões ficam em [`requirements.txt`](requirements.txt).

## Rotas

| Método | Rota | O que faz |
|---|---|---|
| `GET` | `/saude` | Confere se o serviço está no ar |
| `POST` | `/etl` | Processa e **grava** um envio. Chamada só pelo Spring, com a chave no cabeçalho `X-ETL-Key` |
| `POST` | `/testar` | Limpa e calcula uma lista de linhas e devolve os indicadores, **sem gravar** nada |

Respostas do `POST /etl`:

| Código | Quando |
|---|---|
| `200` | Envio processado e gravado: `{"ok": true, "telemetriaId": ...}` |
| `401` | Chave `X-ETL-Key` ausente ou errada (comparada com `hmac.compare_digest`) |
| `422` | Nenhuma linha válida enviada |
| `500` | Falha no processamento: o envio fica com status `ERRO_ETL` |
| `503` | `ETL_API_KEY` não configurada no servidor |

## Pipeline de um envio (lote)

Cada planilha (ou alteração manual da carteira) é um **lote**, registrado pelo
Spring na tabela `telemetria`. O Python só processa um lote que está em
`PROCESSANDO`, e grava tudo **em uma única transação**: ou o lote inteiro é
gravado, ou nada muda.

```mermaid
flowchart TD
    J["Spring Boot<br/>POST /etl + X-ETL-Key"] --> A["api.py<br/>confere a chave e o corpo (Pydantic)"]
    A --> M["main.py<br/>processar_lote()"]
    M --> R["banco.py · reservar_lote()<br/>o envio precisa estar PROCESSANDO"]
    R --> L["limpeza.py · tratar()<br/>limpa, padroniza e descarta linhas inválidas"]
    L --> C["analise.py · calcular()<br/>estatísticas, correlação e qui-quadrado"]
    C --> U["upsell.py<br/>oportunidades de upsell"]
    C --> I["insights.py<br/>frases em português"]
    U --> G["banco.py · gravar_resultado()<br/>uma transação"]
    I --> G
    G --> DB[("PostgreSQL (Neon)<br/>cliente, consultor, servico, contrato,<br/>estatistica, insight")]
    G --> OK["telemetria: NORMALIZADO<br/>resposta 200"]
    L -. "falha" .-> E["banco.py · marcar_erro()<br/>telemetria: ERRO_ETL, resposta 500"]
    C -. "falha" .-> E
    G -. "falha" .-> E
```

| Status do lote | Quem grava | Significado |
|---|---|---|
| `PROCESSANDO` | Spring | O envio foi aceito e aguarda o Python |
| `NORMALIZADO` | Python | Dados gravados; o dashboard já mostra |
| `ERRO_ETL` | Python ou Spring | O processamento falhou; a carteira anterior continua valendo |
| `ERRO_SCHEMA` | Spring | A validação recusou a planilha; o Python nem é chamado |

## Limpeza e padronização (`limpeza.py`)

Exemplos reais, obtidos rodando as funções do `limpeza.py`:

| Dado | Antes | Depois | Regra |
|---|---|---|---|
| Texto (todas as colunas) | `"  Hospital   Vida  "` | `"Hospital Vida"` | Tira espaços nas pontas e repetidos (`limpar_texto`) |
| Consultor | `ANA DE SOUZA` | `Ana de Souza` | Formato de nome próprio (`titulo`) |
| Preposições | `CARLOS DA SILVA` | `Carlos da Silva` | `de`, `da`, `do`, `das`, `dos` e `e` ficam em minúsculo (exceto na 1ª palavra) |
| Segmento (sinônimos) | `IND.`, `industria`, `industrial` | `Indústria` | Compara sem acento, sem pontuação e em minúsculas com o dicionário `SEGMENTOS` |
| Segmento (siglas) | `TI`, `tec` | `Tecnologia` | Idem |
| Segmento (acento) | `Saude` | `Saúde` | Idem |
| Serviços | `internet dedicada; FIREWALL;voip;Firewall` | `Internet Dedicada`, `Firewall`, `VoIP` | Separa por `;`, usa o nome oficial do dicionário `SERVICOS` e remove repetidos |
| Faturamento | `R$ 1.850.000,50` | `1850000.5` | Tira `R$` e espaços; o último símbolo (`,` ou `.`) é o decimal |
| Faturamento | `1.850.000` | `1850000.0` | Ponto no formato de milhar é removido |
| Data | `15/03/2024` | `2024-03-15` | Aceita `dd/mm/aaaa` e `aaaa-mm-dd` |
| Código e nível | `cli-01`, `a` | `CLI-01`, `A` | Maiúsculas |
| UF | `sp` | `SP` | Maiúsculas; fica vazia se não tiver 2 letras |

Sinônimos aceitos por segmento (dicionário `SEGMENTOS`, igual ao `MAPA_SEGMENTOS`
do front):

| Segmento oficial | Também aceita |
|---|---|
| Indústria | `ind`, `industria`, `industrial` |
| Comércio | `com`, `comercio` |
| Serviços | `serv`, `servico`, `servicos` |
| Saúde | `saude` |
| Educação | `edu`, `educacao` |
| Tecnologia | `tec`, `ti`, `tecnologia` |
| Varejo, Agronegócio, Financeiro, Logística | o próprio nome, com ou sem acento |

Um serviço fora do dicionário não é descartado: entra em formato de título
(`servico novo` → `Servico Novo`).

### Regras de descarte

O Spring já validou as linhas, mas o Python confere de novo (proteção extra).
Uma linha é **descartada**, com o motivo registrado, quando:

| Motivo | Exemplo |
|---|---|
| Campo obrigatório vazio ou inválido (as 8 primeiras colunas) | faturamento `abc` → vazio; data `31/02/2024` → vazia |
| Serviços vazios depois da limpeza | `" ; "` |
| Segmento não reconhecido | `Hotelaria` |
| Nível fora de A, B e C | `D` |
| Faturamento negativo | `-500` |
| Código de cliente repetido | o segundo `CLI-01` (vale o primeiro) |

`cidade` e `uf` são opcionais e nunca causam descarte.

## Estatísticas (`analise.py`)

Calculadas sobre o **faturamento anual** dos clientes válidos (bloco `resumo`
do JSON gravado em `estatistica`):

| Medida | Campo | Como é calculada |
|---|---|---|
| Total de clientes e faturamento total | `totalClientes`, `faturamentoTotal` | contagem e soma |
| Média | `media` | `serie.mean()` |
| Mediana | `mediana` | `serie.median()` |
| Desvio padrão (amostral) | `desvioPadrao` | `serie.std(ddof=1)`; precisa de 2 ou mais clientes |
| Mínimo e máximo | `minimo`, `maximo` | `serie.min()` e `serie.max()` |
| **Amplitude** | — | **máximo − mínimo**, obtida dos campos `minimo` e `maximo` (não é gravada à parte) |
| Coeficiente de variação | `coeficienteVariacao` | desvio padrão ÷ média (quanto maior, mais desigual a carteira) |
| Quartis | `q1`, `q3` | `serie.quantile(0.25)` e `serie.quantile(0.75)`; a mediana é o 2º quartil |
| Moda | `segmentoMaisFrequente`, `nivelMaisFrequente`, `servicoMaisContratado` | valor que mais aparece |

Também calcula: totais e médias **por segmento, nível, consultor, serviço e
mês** (`porSegmento`, `porNivel`, `porConsultor`, `porServico`, `porMes`);
**correlação** de Pearson e Spearman entre a quantidade de serviços e o
faturamento (`correlacao`); **qui-quadrado** segmento × nível (`quiQuadrado`,
veja abaixo); **upsell** (`upsell`); os 5 maiores clientes (`topClientes`) e a
**qualidade** da planilha (linhas recebidas, válidas, inválidas e correções).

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
O Dashboard mostra dois gráficos de estatística do faturamento: **dispersão**
e **histograma**. Não há gráfico de boxplot (orientação da professora): os
quartis, a mediana, o mínimo, o máximo e os clientes fora do padrão aparecem
em **cards** ("Resumo do faturamento dos clientes"), com os mesmos números do
bloco `resumo` do Python.
Enquanto o `analise.py` não envia o bloco `graficos`, o front
calcula com a lista de clientes ([`utils/estatistica.js`](../frontend-vue/src/utils/estatistica.js)),
com o mesmo método do pandas e do scipy (conferido: diferença menor que 10⁻¹²).
Com filtro ligado, o front sempre calcula, como no resto da tela.

Para o Python passar a enviar esses números, acrescente ao JSON de
`calcular()` (os valores são números simples, sem formatação):

```json
"graficos": {
  "dispersao": [{ "nome": "Hospital Vida", "servicos": 3, "faturamento": 6900000.0 }],
  "histograma": [{ "de": 0, "ate": 2000000, "clientes": 20 }]
}
```

Regras, iguais às do front:
- **Histograma:** faixas de tamanho "redondo" (1, 2, 2,5 ou 5 × 10ⁿ). O número
  de faixas segue a regra de Sturges (`1 + log₂ n`), entre 3 e 10. Cada faixa
  inclui o início e exclui o fim; a última inclui também o fim.
- **Correlação:** o gráfico usa o bloco `correlacao`, que já existe. Se
  `p ≥ 0,05`, a tela escreve "Sem relação estatisticamente significativa" (sem
  afirmar que a relação não existe).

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
- **p ≥ 0,05:** "Não foi identificada associação estatisticamente
  significativa… ao nível de 5%", com o aviso de que isso não prova que a
  associação não exista.
- **Regra de Cochran:** se mais de 20% das células têm frequência esperada
  menor que 5 (ou alguma menor que 1), a frase avisa que o resultado **deve
  ser lido com cautela**. Com a carteira de 32 clientes e 18 combinações de segmento e
  nível, é o que acontece.

A frase só aparece no Dashboard depois que a planilha é importada de novo,
porque as estatísticas são calculadas e gravadas na importação.

## Deploy
Comando: `uvicorn api:app --host 0.0.0.0 --port $PORT` (rode dentro da pasta `analytics-python`).
Variáveis: `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_SSLMODE=require`, `ETL_API_KEY`.

O `.env` tem a senha do banco e **não vai para o Git**.

## Situação atual
Integrado. O backend chama o `POST /etl` a cada planilha enviada, e o Python grava o resultado nas tabelas do Neon. O fluxo completo, do upload ao dashboard, foi testado de ponta a ponta.
