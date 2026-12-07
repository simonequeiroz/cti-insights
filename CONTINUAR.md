# Continuar: testes e slides (quarta, 09/12/2026)

Arquivo de retomada para a próxima sessão. Apague na entrega final, como da
outra vez. **Não escreva senhas aqui:** o repositório é público.

## Prazos

| Quando | O quê |
|---|---|
| Quarta, 09/12 | Rodada final de testes e correções nos slides |
| Quinta, 10/12 | Apresentação: no máximo **13 minutos** |

## Estado em 07/12/2026

- **PR #58 já está na `main`:** a tela Importar ficou mais larga, a prévia
  não rola no computador e a importação mostra relógio e etapas. O CI passou
  nos 3 jobs e a Vercel publicou.
- **Carteira no banco (Neon):** `dados.xlsx`, reimportado em 07/12 às 16:22.
  Ficam 32 clientes, com **upsell = 7** e "Base: dados.xlsx".
- **Testes rodados em 07/12, todos aprovados:**

  | Teste | Resultado |
  |---|---|
  | Lint e build do front | sem erro |
  | `importacao.mjs` | 14/14 |
  | `importacao-resposta-perdida.mjs` | 5/5 |
  | `clientes.mjs` | 21/21 |
  | `dashboard.mjs` | 10/10 |
  | Java (`mvnw test`) | 11/11 |

- **Slides:** só existe a versão final no Google Drive, com estrela:
  **"✅ CTI Insights — APRESENTAR 10-12 (versão final)"**, id
  `1G3KRt-gMwIvOVg2gfeLeKKd_8hXGWm9Q93sGtP8-328`.
  - Letras maiores e uma frase de contexto em cada slide.
  - Etiqueta "ÁREA · NOME" em cada slide de squad.
  - As anotações do apresentador trazem o roteiro falado e o tempo de cada
    slide, cerca de 12 min no total.

## Pendências para quarta (em ordem)

### 1. Testes

1. Subir o ambiente local (veja "Como montar o ambiente", abaixo).
2. Rodar os testes de navegador em `testes/navegador/`:
   - `front.mjs`, `login.mjs` e `cadastro.mjs`;
   - `importacao.mjs`, `importacao-resposta-perdida.mjs` e
     `planilha-professor.mjs`;
   - `clientes.mjs`, `edicao-cliente.mjs`, `dashboard.mjs` e
     `estatistica.mjs`;
   - `h02-tempo-dashboard.mjs`, `usuarios.mjs`, `menu-lateral.mjs` e
     `modo-demonstracao.mjs`.

   Antes de rodar, abra cada arquivo e veja se ele grava no banco.
   `importacao.mjs` e `importacao-resposta-perdida.mjs` simulam o servidor,
   então não gravam.
   - `clientes.mjs` espera upsell 7.
   - `dashboard.mjs` espera "Base: dados.xlsx".
   - Se alguém importar outra planilha, esses dois falham.
3. Rodar `.\mvnw.cmd test` em `backend-java`. É preciso definir
   `TEST_DB_URL`, `TEST_DB_USER` e `TEST_DB_PASSWORD` antes, só para aquele
   terminal. Use a URL do Neon **sem** `-pooler`.
4. Rodar `python teste_h01.py` em `analytics-python`, com o Python ligado na
   porta 8000. O esperado é 94/94.
5. Testar o site publicado (<https://cti-insights-gamma.vercel.app>):
   1. Acordar o Render (`/saude` do Python e `/api/health` do Java).
   2. Fazer login.
   3. Abrir o Dashboard e Clientes.
   4. Ir até a etapa Confirmar da importação **sem confirmar**, para ver o
      relógio.
6. Se algum número mudar, atualizar a seção 7 de `docs/RELATORIO-FINAL.md`
   e o slide 10.

### 2. Correções nos slides

1. **Ensaiar com cronômetro,** usando as anotações do apresentador. O alvo
   é 12 minutos; o limite é 13.
2. **Slide 8 (Banco):** o marcador do 3º item ("Histórico") é um quadrado, e
   os outros são bolinhas. Trocar pela bolinha vermelha.
3. **Slide 12:** no card "94%", o texto ficou bem perto da borda de baixo.
   Conferir no modo apresentação.
4. **Slide 11 (demonstração):** pensar em mostrar o relógio novo na etapa
   Confirmar, sem confirmar a importação. Se mudar o roteiro, atualizar as
   anotações desse slide.
5. Conferir no modo apresentação, em tela cheia, se nenhum texto vaza das
   caixas.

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
