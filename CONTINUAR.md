# Tarefa: continuar a reta final do CTI Insights

> Arquivo de passagem de trabalho entre sessões do Claude Code (atualizado em
> **30/11/2026, fim da tarde**). **Apague este arquivo antes do Pull Request
> final.**
>
> **Para o Claude da próxima sessão:** leia este arquivo inteiro. Comece pela
> seção 3 ("O que falta") e pergunte à Simone por onde ela quer seguir.

## 1. Contexto em 1 minuto

- **Projeto Integrador II** do SENAI "Roberto Mange", grupo **Data Pulse**
  (ADS Turma B). O sistema recebe a planilha da carteira de clientes do
  Provedor CTI, padroniza os dados (Python), grava no PostgreSQL do Neon e
  mostra dashboard, insights e upsell (Vue + Spring Boot).
- Quem conduz o trabalho com o Claude é a **Simone**. Desde 30/11 ela é dona
  de **Gestão, SAGA, QA, DevOps (deploy) e Front-end**: a Thyphanny passou o
  front para ela, porque está sem computador. Não é preciso "avisar a
  Thyphanny" sobre mudanças no front; dê à Simone o necessário para ela mesma
  explicar na apresentação.
- **Prazos:**
  - **Terça, 01/12/2026:** pré-apresentação ao coordenador.
  - **Quinta, 03/12/2026:** entrega final (PR final e tag).
  - **Quinta, 10/12/2026:** apresentação.
  - O **vídeo pitch** ainda precisa ser gravado (até 09/12).
- **Rubrica oficial:** `5.01-FR-97 v.4 - PI2 - 2026 - revisado.pdf`, na pasta
  `material-frontend/`, ao lado do repositório (fora do Git; **não
  commitar**). Nota 10 exige todos os itens críticos e desejáveis; sem todos
  os críticos, a nota é 4.
- **Site publicado:** https://cti-insights-gamma.vercel.app · Java:
  https://cti-insights-api-e2e2.onrender.com · Python:
  https://cti-insights-python.onrender.com (`/saude` para acordar).

## 2. O que foi feito em 30/11 (tudo mesclado na `main` e publicado)

| PR | O que mudou |
|---|---|
| #28 | Gráfico **"Distribuição por nível A/B/C" voltou** (estava em branco no site: faltava registrar `LineController`). **Contratações em linha** (meses sem contrato aparecem com 0). **Qui-quadrado** segmento × nível no Python (`analise.py`, bloco `quiQuadrado`) e nos insights. |
| #29 | Tirou o boxplot por segmento (decisão da Simone). |
| #30 | Frases estatísticas **sem afirmar ausência**: com p ≥ 0,05, "não foi identificada associação/correlação estatisticamente significativa ao nível de 5%… isso não prova que não exista". **Curva ABC como primeiro insight.** |
| #31 | **Importação sem erro falso:** quando a Vercel/Render cortam a espera (5xx sem mensagem do Spring), a tela consulta o histórico e mostra "Concluído" se a importação foi gravada. **Insights com hierarquia:** card "Insight principal" (Curva ABC + recomendação), "Carteira e equipe" e "Análises estatísticas"; texto com largura máxima. |
| #32 | Tabelas com o mesmo tamanho de letra (upsell, prévia e histórico em 14 px). |
| #33 | **"Faturamento de cada cliente"**: boxplot horizontal com um ponto por cliente (strip plot), no formato que a Simone definiu (seção 6). |

Também em 30/11:
- **Teste "como cliente" no site publicado** (público e logado), só leitura.
  Achados corrigidos nos PRs acima.
- A carteira foi **importada de novo** (`dados.xlsx`, 32 clientes) para gravar
  o qui-quadrado e as frases novas. O Dashboard já mostra tudo.
- **Rubrica lida** (seção 5 tem as respostas prontas).
- Novas ferramentas em `testes/ferramentas/` (seção 4): limpeza do histórico e
  servidor local da versão de produção.

## 3. O que falta (por prioridade)

| # | Item | Situação |
|---|---|---|
| 1 | **Limpar o histórico** da tela Importar: 10 tentativas "Com erro" (29 e 30/11). | Script pronto: `testes/ferramentas/limpar_erros_historico.py`. Precisa do `analytics-python/.env` (senha do banco). **Rode primeiro sem `--apagar`, mostre a lista à Simone e só apague com o "pode apagar" dela.** As ~9 importações repetidas com sucesso de 30/11 (15:16 a 15:46) ficam: estão ligadas a clientes e insights. |
| 2 | **Pré-apresentação (01/12):** abrir o site e `https://cti-insights-python.onrender.com/saude` alguns minutos antes (o Render gratuito dorme após 15 min). | — |
| 3 | ~~Atualizar as evidências~~ **Feito em 30/11:** prints 01–21, 24 e 25 refeitos contra o site publicado (18–20 com respostas simuladas) e README atualizado. Os prints 11–13 ainda mostram as tentativas "Com erro" no histórico (item 1). | Para refazer: `testes/navegador/evidencias.mjs` com o servidor da seção 4 na porta 5173. |
| 4 | **Revisar `docs/RELATORIO-FINAL.md` e `README.md`** com o que mudou em 30/11: qui-quadrado (teste estatístico aplicado), gráficos de linha, dispersão e histograma (boxplot trocado por cards), contratações em linha, insights com hierarquia e recomendação, correção da importação. A linha 94 do relatório fala em "4 gráficos": conferir. | — |
| 5 | **Teste `importacao.mjs`**: 1 falha antiga ("alterações manuais identificadas"); espera linhas de inclusão/edição/exclusão no histórico, apagadas em 27/11. Ajustar o teste para não depender delas. | Não é defeito do sistema. |
| 6 | **Contas dos integrantes:** cada um cria a conta em "Criar conta" e a Simone aprova (para mostrar aprovação e papéis ao vivo). Falta o usuário do GitHub do Ryan no Kanban. | — |
| 7 | **Vídeo pitch** (até 09/12). | Todos |
| 8 | **Antes do PR final (03/12):** apagar este arquivo, abrir o PR de `feat/gestao-reta-final` → `main` e criar a tag da entrega. | Simone |
| 9 | (Opcional, depois de 03/12) Java "acorda" o Python antes do ETL e registra o motivo das falhas no log. | — |

## 4. Montar o ambiente numa máquina nova (ex.: faculdade)

1. `git clone` do repositório e `git checkout feat/gestao-reta-final`;
   depois `git pull origin main` (a branch fica atrás da `main` só pelos
   merges).
2. **Node 20.19+**, **Python 3.11+** (3.14 funciona) e **JDK 21** (só se for
   rodar o Java local).
3. **Os `.env` não estão no Git (têm senha).** Crie cada um à mão. Copie por
   pendrive ou gerenciador de senhas, **nunca por chat**.
   - **Cuidado:** grave no **`.env`**, não no **`.env.example`** (este vai
     para o Git). Em 30/11 a senha foi parar no `.env.example` por engano; o
     Claude moveu antes de qualquer commit. Confira com `git status`: o
     `.env.example` não pode aparecer como modificado.
   - `backend-java/.env`: para os testes no navegador bastam `ADMIN_NAME`,
     `ADMIN_EMAIL` e `ADMIN_PASSWORD`. Para rodar o Java: também `DB_URL`
     (JDBC, com `-pooler`), `DB_USER`, `DB_PASSWORD`, `ETL_API_KEY` e
     `SESSION_COOKIE_SECURE=false`.
   - `analytics-python/.env`: `DB_HOST`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`,
     `DB_SSLMODE=require` e a **mesma** `ETL_API_KEY`. Os dados estão no painel
     do Neon (projeto `cti-insights`, região São Paulo) → **Connect**.
   - `frontend-vue/.env`: `VITE_USE_MOCK=false` e `VITE_API_URL=/api`.
4. **Dependências:**
   ```bash
   cd analytics-python && python -m venv .venv && .venv\Scripts\python -m pip install -r requirements.txt
   cd frontend-vue && npm install
   cd testes/navegador && npm install
   ```
5. **Jeito mais rápido de testar o front com os dados reais** (sem ligar Java
   e Python): servir a versão de produção na porta 5173 com a API do Render.
   ```powershell
   cd frontend-vue
   $env:VITE_USE_MOCK='false'; $env:VITE_API_URL='/api'; npm run build
   npx vite preview --config ../testes/ferramentas/vite-preview-render.mjs
   ```
   Em outro terminal: `cd testes/navegador` e `node estatistica.mjs`,
   `node dashboard.mjs`, `node front.mjs` etc. (leem o `backend-java/.env`).
   **O banco é o da apresentação:** não rode `edicao-cliente.mjs` nem
   `usuarios.mjs`, e não confirme importações de teste sem combinar.
6. **Ambiente completo local** (Java + Python + Vue), se precisar:
   ```bash
   cd analytics-python && .venv\Scripts\python -m uvicorn api:app --port 8000
   cd backend-java && .\mvnw.cmd spring-boot:run
   cd frontend-vue && npm run dev
   ```
   Testes: `testes/navegador/README.md`, `.\mvnw.cmd test` e
   `python analytics-python/teste_h01.py` (com a API Python ligada).

## 5. Respostas prontas para a pré-apresentação

- **"Onde estão os resultados do boxplot?"** A professora orientou a não usar
  o gráfico de boxplot. Os mesmos números (menor e maior faturamento, cliente
  típico/mediana, metade do meio entre o 1º e o 3º quartil e os clientes fora
  do padrão) aparecem em 5 cards, no "Resumo do faturamento dos clientes", e
  o histograma mostra a distribuição. O filtro de segmento no topo recalcula
  os cards; com menos de 5 clientes, o card "Fora do padrão" não aponta
  ninguém (poucos dados).
- **"Os gráficos são gerados em Python?"** O Python calcula os números
  (quartis, mediana, correlação, qui-quadrado) e o Chart.js desenha. Os
  quartis dos cards batem com os do Python (conferido em
  `testes/navegador/estatistica.mjs`).
- **"Qual teste estatístico vocês aplicaram?"** Qui-quadrado segmento × nível:
  p = 0,069, então não dá para afirmar que o nível depende do segmento, e a
  amostra é pequena (avisamos na frase). Também a correlação de Pearson entre
  nº de serviços e faturamento: r = 0,785, p < 0,001.
- **"Por que o Java chama o Python por HTTP e não por ProcessBuilder?"** O
  Python roda como serviço separado no Render (microsserviço), com chave
  `ETL_API_KEY`. No deploy, Java e Python ficam em servidores diferentes, e
  o ProcessBuilder só funciona na mesma máquina.
- **"Por que às vezes demora ou aparece erro na importação?"** Plano gratuito:
  os servidores dormem e são lentos. A tela confere o histórico e mostra o
  resultado real.
- A estrutura sugerida na ementa tem `graficos.py` e `output/`; o projeto não
  tem, porque os gráficos são desenhados no front com os números do Python.

## 6. Decisões da Simone (não mudar sem perguntar)

- **Boxplot:** **nenhum gráfico de boxplot** (orientação da professora,
  30/11). Os resultados ficam em **5 cards** ("Resumo do faturamento dos
  clientes"), acompanhando os filtros; sem "Q1", "Q3" ou "IQR" na tela; o card
  "Fora do padrão" em laranja quando há clientes fora do padrão.
- **Insights:** card principal (Curva ABC) com a recomendação ao lado;
  "Carteira e equipe" e "Análises estatísticas" em **grades de cards**. Nos
  estatísticos, número + conclusão curta, e a frase completa do Python em
  "Ver explicação" (30/11).
- **Contratações:** gráfico de **linha**, com os zeros dos meses sem
  contratação (ela viu o zigue-zague com o filtro Nível C e quis manter).
- **Frases estatísticas:** nunca mais conclusivas que os dados (p ≥ 0,05 não
  prova ausência). Recomendação só onde a frase sustenta uma ação (Curva ABC e
  média × mediana).

## 7. Armadilhas conhecidas

- **Importar várias vezes:** cada clique em "Importar" grava uma importação
  nova. Se aparecer erro, olhe o Histórico antes de clicar de novo.
- **Mesclar PR enquanto o Claude ainda envia commits:** um commit que chega
  depois do merge fica de fora (aconteceu no #28 → foi preciso o #29). Mescle
  depois que o Claude disser que terminou.
- **Python no Render atualiza alguns minutos depois do merge.** Importar nesse
  intervalo grava as frases antigas. Confira antes com `/testar` ou espere.
- **Navegador com versão antiga do site:** Ctrl+F5.
- **Porta 5173 ocupada:** o Vite para com "Port 5173 is already in use";
  feche o servidor antigo (o Spring só aceita essa origem no ambiente local).
- **Testes Java no Neon:** o `TEST_DB_URL` precisa do endereço **sem
  `-pooler`**.
- **`ADMIN_*` só vale no primeiro start** do Java. Para trocar a conta, use
  `testes/ferramentas/atualizar_admin.py`.
- **Senha antiga vazada:** uma senha antiga do Neon do Ryan vazou num commit
  público (registrado no documento de LGPD). Nunca a use. Nunca escreva senha
  em `application.properties`, README ou URL.
- **O console web do Neon** dava "Something went wrong" com a tradução
  automática do navegador ligada.

## 8. Como a Simone gosta de trabalhar

- Escreva tudo em **português**, de forma clara e sem jargão.
- **Antes de alterar, explique o que vai mudar** e espere o "pode aplicar".
  Para telas:
  1. analisar "como cliente", testando no Chrome com prints;
  2. mostrar uma tabela de problemas, com o impacto de cada um;
  3. propor a correção e esperar o "pode aplicar";
  4. implementar e testar;
  5. fazer commit e push na branch e abrir o PR (quem mescla é a Simone).
- Quando um pedido parecer contradizer algo que ela disse antes, **confirme
  em uma frase** antes de implementar.
- **Nada que grave no banco da apresentação** sem autorização explícita
  (importar, editar cliente, apagar histórico).
- Nunca mostre senhas na saída. Os scripts leem os `.env` sem imprimir.
