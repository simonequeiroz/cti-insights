# Fluxo do sistema — CTI Insights

Este documento define **como os dados percorrem o sistema** e **o que cada parte
faz**. Front, Java, Python e banco seguem este fluxo. Quando houver dúvida
sobre onde uma regra deve ficar, a resposta está aqui.

## 1. Para que serve o sistema

A CTI quer conhecer a sua carteira de clientes (**faturamento**, **serviços
contratados** e **tipo de cliente**, ou seja, segmento e nível) para encontrar
**oportunidades de upsell**: clientes que podem contratar mais serviços.

**Fora do escopo:** clientes ativos ou inativos, cancelamentos e churn. A
professora orientou que o projeto não trata isso.

## 2. O fluxo, passo a passo

```
 Planilha (.xlsx/.csv)
   │ 1. Consultor envia na tela Importar
   ▼
 Vue + Pinia ─────────── 2. lê, valida e mostra os erros; o usuário confirma
   │ 3. Axios: POST /api/uploads  (JSON só com as linhas válidas)
   ▼
 Spring Boot ─────────── 4. ValidadorImportacao revalida e confere duplicados
   │                      5. grava o envio na tabela telemetria (PROCESSANDO)
   │ 6. ClienteEtl: POST /etl  { telemetriaId, recebidas, linhas }
   ▼
 Python (FastAPI) ────── 7. limpa (pandas), calcula as estatísticas e o upsell,
   │                         escreve as frases e grava tudo no banco
   ▼
 PostgreSQL (Neon) ───── cliente, consultor, servico, contrato, estatistica, insight
   ▲
   │ 8. GET /api/dashboard  (Spring lê o que o Python gravou)
 Vue ─────────────────── 9. Dashboard e Clientes só desenham os números e frases
```

## 3. O que cada parte faz (e o que não faz)

| Parte | Faz | **Não** faz |
|---|---|---|
| **Vue + Pinia** (front) | Lê a planilha, valida cada linha, mostra os erros antes de enviar, envia as linhas válidas, desenha gráficos e tabelas com o que o back-end devolve, mostra a cada papel só as telas e botões que ele pode usar | Não calcula os números oficiais (estatísticas, insights e upsell vêm do Python); com filtro, só recalcula na tela os números da seleção (seção 6); não grava dados; não acessa o banco |
| **Spring Boot** (Java) | Login e papéis, revalida os dados (DTO + Service), grava cada envio, chama o Python, entrega os dados ao front (`/api/...`), aplica as permissões de cada papel em cada rota | Não calcula estatísticas; não confia só na validação do front |
| **Python** (pandas + FastAPI) | Padroniza (ex.: `IND.` → `Indústria`), calcula média, mediana, desvio, agrupamentos e **oportunidades de upsell**, escreve as frases e grava o resultado | Não lê a planilha; não valida campo a campo de novo; não fala com o front |
| **PostgreSQL** (Neon) | Guarda os dados tratados, o histórico de envios e os resultados | Não tem regra de negócio, só as regras de integridade (`CHECK`, chaves) |

**Validação em três níveis**, como ensinado nas aulas:
1. **Pinia:** avisa o usuário na hora e não deixa enviar linha com erro.
2. **Spring:** valida de novo, porque nunca se confia só no navegador.
3. **Python:** só padroniza o texto. A proteção que ele tem é extra.

## 4. Os acordos entre as partes

| De → Para | Rota | O que vai | O que volta |
|---|---|---|---|
| Front → Spring | `POST /api/auth/login` | e-mail e senha | usuário e papel, com cookie de sessão |
| Front → Spring | `POST /api/uploads` | nome do arquivo, total de linhas lidas e as linhas válidas (JSON) | a telemetria após o processamento |
| Spring → Python | `POST /etl` | `{ "telemetriaId", "recebidas", "linhas" }` | `{ "ok": true }` ou erro (o envio vira `ERRO_ETL`) |
| Front → Spring | `GET /api/uploads` | — | histórico de envios com o status |
| Front → Spring | `GET /api/dashboard` | — | estatísticas, gráficos, upsell e frases do envio mais recente |
| Front → Spring | `GET /api/clientes` | — | a carteira do envio mais recente (tela Clientes) |

Detalhes de cada rota: `frontend-vue/API-CONTRATO.md`. Tabelas:
`database/README.md`.

**Cada planilha enviada é a carteira completa naquele momento.** Os clientes
ficam ligados ao envio (`telemetria_id`), e o Dashboard mostra o envio mais
recente com status `NORMALIZADO`. Assim, os números sempre batem com a última
planilha, e os envios anteriores continuam guardados no histórico.

## 5. Situação da integração

**Concluída e publicada.** O Vue está na Vercel, o Spring Boot e o FastAPI no
Render, e o PostgreSQL no Neon; os endereços estão no
[README](../README.md). O GitHub Actions testa Java, Vue e Python a cada Pull
Request, e a Vercel e o Render publicam depois do merge na `main`. A
configuração do banco e dos serviços segue o
[guia do backend](../backend-java/README.md).

## 6. Pontos que a banca pode questionar

1. **"O front calcula estatísticas?"** Os números oficiais (estatísticas,
   insights e upsell) são calculados no Python e gravados no banco. Quando o
   usuário aplica um filtro de segmento, nível ou período, o Dashboard
   recalcula na tela só os números da seleção, pelo mesmo método do Python
   (quartis lineares, regra de 1,5 × a distância entre o 1º e o 3º quartil e
   correlação de Pearson), sem gravar nada. As frases continuam as do Python.
   O cálculo está em `frontend-vue/src/utils/estatistica.js`, e
   `testes/navegador/estatistica.mjs` confere que os números batem.
2. **"Os dados ficam no navegador?"** Não. A carteira passa pelo Spring e fica
   no banco. No navegador ficam só dados de exibição da sessão (e-mail, nome e
   papel). Quem vale é o cookie de sessão `HttpOnly`, conferido pelo Spring a
   cada pedido.
3. **"E o login de demonstração?"** O link "Entrar com a conta de
   demonstração" e os dados no `localStorage` só existem no modo simulado
   (`VITE_USE_MOCK=true`), usado para testar as telas sem servidor. O site
   publicado usa o back-end.
4. **"As permissões são só visuais?"** Não. Além de esconder telas e botões, o
   Spring confere o papel em cada rota (`SecurityConfig.java`): por exemplo,
   só o administrador exclui clientes e aprova acessos.
