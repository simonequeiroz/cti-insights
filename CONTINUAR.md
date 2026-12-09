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

- **Slides:** só existe a versão final no Google Drive, com estrela:
  **"✅ CTI Insights — APRESENTAR 10-12 (versão final)"**, id
  `1G3KRt-gMwIvOVg2gfeLeKKd_8hXGWm9Q93sGtP8-328`.
  - Letras maiores e uma frase de contexto em cada slide.
  - Etiqueta "ÁREA · NOME" em cada slide de squad.
  - As anotações do apresentador trazem o roteiro falado e o tempo de cada
    slide, cerca de 12 min no total.

## Pendências (em ordem)

Os testes de 09/12 estão no "Estado", acima. Para rodar de novo:
`clientes.mjs` espera upsell 7 e `dashboard.mjs` espera "Base: dados.xlsx";
se alguém importar outra planilha, os dois falham. O `mvnw test` precisa de
`TEST_DB_URL`, `TEST_DB_USER` e `TEST_DB_PASSWORD` só naquele terminal, com a
URL do Neon **sem** `-pooler`.

### 1. Correções nos slides

1. **Ensaiar com cronômetro,** usando as anotações do apresentador. O alvo
   é 12 minutos; o limite é 13.
2. **Slide 8 (Banco):** o marcador do 3º item ("Histórico") é um quadrado, e
   os outros são bolinhas. Trocar pela bolinha vermelha.
3. **Slide 12:** no card "94%", o texto ficou bem perto da borda de baixo.
   Conferir no modo apresentação.
4. **Slide 11 (demonstração):** o relógio **não aparece** na etapa
   Confirmar. Ele só começa depois do clique em "Importar N clientes"
   (`EtapaConfirmar.vue`). Para mostrar o relógio, seria preciso importar de
   verdade: reimportar a mesma `dados.xlsx` mantém a carteira, mas acrescenta
   uma linha no histórico. Se mudar o roteiro, atualizar as anotações desse
   slide.
5. Conferir no modo apresentação, em tela cheia, se nenhum texto vaza das
   caixas.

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
