# Qualidade e testes do CTI Insights

Como garantimos que o sistema funciona: **o que testamos, onde cada teste roda
e o que os testes já pegaram**. Os resultados de cada teste estão na
[seção 7 do relatório final](RELATORIO-FINAL.md#7-testes-e-evidências), e os
prints em [`evidencias/entrega-final/`](../evidencias/entrega-final/).

## Estratégia: quatro camadas

| Camada | O que confere | Ferramenta | Quantidade |
|---|---|---|---|
| 1. Unidade (Java) | Regras do domínio e da validação da planilha: nível só A, B ou C, dinheiro negativo, data inexistente, linha duplicada, coluna faltando | JUnit (`mvnw test`) | 7 testes |
| 2. Integração (Java + banco) | A API de verdade num esquema temporário do Neon: login, aprovação e papéis, carteira só com dados normalizados, histórico preservado quando o upload falha, CORS | JUnit + Spring Boot Test | 4 testes |
| 3. Dados (Python) | As hipóteses do projeto: H01 (100 registros com erros de grafia) e H02 (tempo para abrir o dashboard) | `teste_h01.py` e `h02-tempo-dashboard.mjs` | 2 hipóteses |
| 4. Ponta a ponta (navegador) | O caminho do usuário no Chrome, como uma pessoa usaria: login, importação, dashboard, clientes, usuários, celular e modo demonstração | Playwright | 15 roteiros ([lista](../testes/navegador/README.md#rodar)) |

Além das camadas, o **lint e o build do Vue** pegam erros de código antes de
qualquer teste rodar.

## O que roda no CI e o que roda na máquina

| Onde | O que roda | Por quê |
|---|---|---|
| **CI (GitHub Actions), a cada Pull Request** | Testes de unidade do Java, lint e build do Vue, e checagem de sintaxe do Python ([`ci.yml`](../.github/workflows/ci.yml)) | Não precisam de senha nem de banco, então rodam no GitHub sem expor nada |
| **Na máquina, antes de cada entrega** | Integração do Java, hipóteses do Python e os 15 roteiros do navegador | Precisam do banco no Neon e da senha do administrador. O repositório é público, e essas senhas ficam só no `.env` local |

**O CI é uma trava, não um aviso.** A regra da `main` no GitHub exige Pull
Request e os 3 checks do CI verdes para liberar o merge. A regra vale para
todos, inclusive para a administradora do repositório.

## Dados de teste

- **Todos os dados são fictícios** ([LGPD](CONFIDENCIALIDADE-E-LGPD.md)).
  Nenhum dado real de cliente da CTI foi usado.
- A planilha principal é a de aula do professor (`dados.xlsx`), que fica
  fora do repositório. Ela existe em duas versões:
  - original: 36 linhas, 4 com erro de propósito;
  - cópia da apresentação: 38 linhas, com 2 linhas a mais de nível "E", que
    não existe, então 6 com erro.

  As 32 linhas prontas são as mesmas nas duas, e o
  `modo-demonstracao.mjs` aceita as duas versões.
- Arquivos de erro em [`testes/navegador/arquivos/`](../testes/navegador/arquivos/):
  colunas erradas, só cabeçalho e arquivo que não é planilha.
- Os testes que gravam no banco estão marcados na
  [tabela dos roteiros](../testes/navegador/README.md#rodar). Os outros simulam
  a resposta do servidor ou só leem.

## O que os testes pegaram (e como corrigimos)

| Sintoma | Como foi encontrado | Causa | Correção |
|---|---|---|---|
| A administradora via "cadastro aguardando aprovação" ao entrar | Teste de login | O Vite subiu na porta 5174 e o Java recusou por CORS. A tela tratava qualquer recusa como cadastro pendente | A tela só mostra "aguardando aprovação" quando o servidor diz isso, e o Vite fica preso à porta 5173 |
| Importação dava erro, mas os dados estavam gravados; um novo clique importava de novo | Teste com a resposta perdida, simulada | A Vercel e o Render cortam a espera enquanto o Java e o Python ainda terminam | A tela consulta o histórico e mostra o resultado real (`importacao-resposta-perdida.mjs`) |
| A pessoa saía da revisão achando que já tinha importado | Teste como cliente no site publicado | Quadro verde "Prontas para importar: 32" parecia conclusão | Aviso "Ainda não importado", botão "Continuar para confirmar" e pedido de confirmação ao sair |
| Mensagens do Java com acentos quebrados ("AutenticaÃ§Ã£o") | Teste de integração | Arquivo salvo com a codificação errada | Arquivo corrigido; o teste agora confere o texto exato da resposta |
| Teste de usuários falhava às vezes, sem erro no sistema | Três rodadas seguidas do mesmo teste | Esperas fixas de 600 ms, curtas quando o Render demora | Troca por "esperar até acontecer" (até 5 s): 25 de 25 em três rodadas |
| Erro de digitação `INDISTIRA` | Hipótese H01 | Não está no dicionário de segmentos | Limitação registrada: a linha é descartada e o usuário é avisado antes de importar |

## Checklist antes da apresentação

1. Rodar os roteiros do navegador contra o sistema ligado e conferir que
   todos passam.
2. Rodar `.\mvnw.cmd test` no `backend-java` (com `TEST_DB_URL`, para incluir a integração).
3. Conferir que o último Pull Request está com os 3 checks verdes.
4. Importar a `dados.xlsx` da apresentação (32 prontas, 6 com erro) e
   conferir o dashboard.
5. Acordar os serviços uns 5 minutos antes (ver [DEPLOY.md](DEPLOY.md#cuidados)).
6. Plano B: se a internet ou o Render falharem, usar o **modo demonstração**,
   que roda só no navegador, sem servidor.

## Limitações

- Os roteiros do navegador não rodam no CI, porque precisam do banco e de
  senha. Um próximo passo seria um banco de teste só para o CI.
- Os testes usaram dados fictícios e uma carteira pequena (32 clientes).
- Não houve teste de carga com muitos usuários ao mesmo tempo.
