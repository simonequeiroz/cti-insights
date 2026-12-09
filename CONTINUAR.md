# Continuar: slides e apresentação (quarta, 09/12/2026)

Arquivo de retomada para a próxima sessão. Apague na entrega final, como da
outra vez. **Não escreva senhas aqui:** o repositório é público.

## Prazos

| Quando | O quê |
|---|---|
| Quarta, 09/12 | Rodada final de testes (**feita**) e correções nos slides |
| Quinta, 10/12 | Apresentação: no máximo **13 minutos** |

## Estado em 09/12/2026

- **PR #69 já está na `main`.** Os PRs #57 a #69 trouxeram o visual novo do
  Dashboard (KPIs, Top 10, upsell), dos Insights, de Clientes e do Histórico
  da carteira, além de [docs/QUALIDADE-E-TESTES.md](docs/QUALIDADE-E-TESTES.md).
- **Carteira no banco (Neon):** `dados.xlsx`, reimportado em 08/12 às 22:18.
  Ficam 32 clientes, com **upsell = 7** e "Base: dados.xlsx".
- **Planilha da apresentação:** a cópia tem 38 linhas, com 32 prontas e 6 com
  erro (2 de nível "E"). A original do professor tem 4 com erro. A variável
  `PLANILHA_PROFESSOR` aponta para a **original**: confira que vai abrir a
  cópia certa na apresentação.
- **Testes rodados em 09/12 no código do PR #69, todos aprovados:**

  | Teste | Resultado |
  |---|---|
  | Lint e build do front | sem erro |
  | `front` / `login` / `cadastro` | 8/8 · 11/11 · 14/14 |
  | `menu-lateral` | 14/14 |
  | `importacao` / `importacao-resposta-perdida` | 14/14 · 5/5 |
  | `planilha-professor` | 32 prontas, 4 com erro, sem erro de JavaScript |
  | `clientes` | 21/21 (seletor corrigido: as etiquetas de serviço também são `<li>`) |
  | `dashboard` / `estatistica` | 10/10 · 16/16 |
  | `h02-tempo-dashboard` | dashboard em 0,25 a 0,35 s; API em 0,05 s |
  | `modo-demonstracao` | 10/10 |
  | `usuarios` | 31/31 (senha do admin restaurada) |
  | Java (`mvnw test`, com integração) | 11/11 |
  | Python `teste_h01.py` | 94/94 |
  | Site publicado | login, Dashboard, Clientes e etapa Confirmar (sem importar) |

  `edicao-cliente.mjs` **não rodou** de propósito: deixaria 3 linhas
  "Alteração manual" no histórico que aparece na apresentação. Passou em
  07/12 e só mudou o título esperado ("Carteira atual").
  Os números são os mesmos de 07/12: seção 7 do relatório e slide 10 não
  mudam.

- **Slides:** o deck que vale é **"CTI Insights — Apresentação 10 12"**, com
  estrela no Google Drive, id `1Y8cUofxGRh7SQfrYWQTyXeWZlhhjldpGkXZe8EV0c1Q`.
  Ele distribui os slides entre os integrantes, com o nome de quem apresenta
  em cada um. O deck anterior foi renomeado para **"(ANTIGO, não usar) …"** e
  perdeu a estrela.
  - As anotações do apresentador trazem o roteiro falado e o tempo de cada
    slide: somam **12:45**, perto do limite de 13 min.
  - Conferido em 09/12: os 12 slides, sem texto vazando; slide 8 com
    marcadores iguais; card "94%" do slide 12 dentro da caixa; números iguais
    aos testes de hoje.
  - Ajustado em 09/12: subtítulo do slide 1 não encosta mais na forma
    vermelha; anotação do slide 10 com "usuários 31/31"; anotação do slide 11
    diz que a planilha já está no banco (importada em 08/12).

## Pendências (em ordem)

Os testes de 09/12 estão no "Estado", acima. Para rodar de novo:
`clientes.mjs` espera upsell 7 e `dashboard.mjs` espera "Base: dados.xlsx";
se alguém importar outra planilha, os dois falham. O `mvnw test` precisa de
`TEST_DB_URL`, `TEST_DB_USER` e `TEST_DB_PASSWORD` só naquele terminal, com a
URL do Neon **sem** `-pooler`.

### 1. Correções nos slides

1. **Ensaiar com cronômetro,** usando as anotações do apresentador. Os
   tempos somam 12:45 e o limite é 13: cortar uns 45 s, de preferência nos
   slides 2 (1:30) e 11 (1:45).
2. **Slide 11 (demonstração):** o relógio só aparece depois do clique em
   "Importar N clientes" (`EtapaConfirmar.vue`), não na etapa Confirmar. A
   anotação já diz para confirmar só se o servidor respondeu rápido no
   aquecimento; reimportar a mesma `dados.xlsx` mantém a carteira e só
   acrescenta uma linha no histórico.

### 2. Antes de apresentar (quinta, 10/12)

Seguir o checklist de [docs/QUALIDADE-E-TESTES.md](docs/QUALIDADE-E-TESTES.md#checklist-antes-da-apresentação):
acordar o Render uns 5 minutos antes (leva ~40 s), conferir os 3 checks
verdes do último PR e deixar o modo demonstração como plano B.

## Como montar o ambiente (Windows)

- **Variáveis de usuário já configuradas:** `JAVA_HOME` (JDK 21 em
  `%USERPROFILE%\.jdks`) e `PLANILHA_PROFESSOR` (caminho do `dados.xlsx`).
- **Arquivos `.env`:** ficam fora do Git e já estão preenchidos.
  - `backend-java/.env`: `DB_*`, `ETL_URL`, `ETL_API_KEY`, `ADMIN_*` e
    `CORS_ALLOWED_ORIGINS`.
  - `analytics-python/.env`: `DB_*` e a **mesma** `ETL_API_KEY` do Java.
- **Ligar os três serviços, nesta ordem, em terminais separados (PowerShell):**

  ```powershell
  # 1. Python (porta 8000)
  cd analytics-python; .\.venv\Scripts\python.exe -m uvicorn api:app --port 8000
  # 2. Java (porta 8080)
  cd backend-java; .\mvnw.cmd spring-boot:run
  # 3. Front com a API de verdade (porta 5173)
  cd frontend-vue; $env:VITE_USE_MOCK='false'; $env:VITE_API_URL='/api'; npx vite --port 5173 --strictPort
  ```

- **Build do front pelo PowerShell:** no Git Bash, `VITE_API_URL=/api` vira
  um caminho do Windows e o login local quebra.
- **Cuidado:** o banco local é o mesmo do site publicado. Importar uma
  planilha muda a carteira para todos.
