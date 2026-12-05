# Relatório final: Sistema CTI Insights

**Projeto Integrador II** · SENAI "Roberto Mange" · ADS, Turma B (CSTADS126N2)
**Grupo Data Pulse:** Simone Queiroz Batista, Ricardo Justino Jairi Silvestre,
Thyphanny Katherine Silva Franca, Miguel Herculano Viana e Ryan Vinicius da Silva
**Entrega:** 03/12/2026 · **Repositório:** https://github.com/simonequeiroz/cti-insights

**Sistema publicado:** https://cti-insights-gamma.vercel.app (no plano gratuito,
o primeiro acesso depois de 15 minutos sem uso leva cerca de 1 minuto).

## 1. Problema

A carteira de clientes do Provedor CTI é controlada em planilhas Excel, sem
padronização nem centralização. O mesmo segmento aparece como `IND.`,
`Indústria` ou `INDISTIRA`. Com isso, não dá para comparar segmentos, níveis e
consultores, e os clientes com potencial de **upsell** (contratar mais
serviços) ficam invisíveis.

## 2. Solução

O CTI Insights é um sistema web que recebe a planilha da carteira, valida e
padroniza os dados, grava tudo num banco PostgreSQL na nuvem e mostra um
dashboard com indicadores, gráficos e insights em texto.

```
Planilha → Vue 3 (valida) → Spring Boot (revalida e registra) → Python/pandas (padroniza,
calcula e escreve os insights) → PostgreSQL no Neon → Spring Boot → Dashboard em Vue
```

O fluxo completo está em [FLUXO-DO-SISTEMA.md](FLUXO-DO-SISTEMA.md), e as
instruções de execução estão no [README](../README.md).

## 3. Requisitos

Levantados a partir da demanda da CTI e das hipóteses da Sprint 1. A última
coluna aponta onde cada requisito foi verificado (prints e testes em
[`evidencias/entrega-final/`](../evidencias/entrega-final/)).

### 3.1 Requisitos funcionais

| # | Requisito | Quem usa | Evidência |
|---|---|---|---|
| RF01 | Pedir uma conta (cadastro), que só é liberada depois da aprovação de um administrador | Todos | print 07, `cadastro-chrome` |
| RF02 | Entrar e sair do sistema; trocar a própria senha; entrar com senha temporária e definir uma senha nova | Todos | prints 04 e 20, `login-chrome` |
| RF03 | Aprovar ou recusar cadastros, definir o papel, bloquear o acesso e gerar senha temporária | Administrador | prints 17 a 19, `usuarios-chrome` |
| RF04 | Importar a planilha da carteira (`.xlsx`, `.xls` ou `.csv`) em etapas: enviar, revisar, confirmar e concluir | Consultor e administrador | prints 11 a 13, `importacao-chrome` |
| RF05 | Validar a planilha conforme o dicionário de dados (colunas, campos obrigatórios, duplicidade, UF, valores e datas) e mostrar os erros por linha antes de gravar | Consultor e administrador | print 12, `planilha-professor` |
| RF06 | Padronizar automaticamente segmentos, consultores, valores e datas escritos de formas diferentes | Sistema (Python) | `h01-padronizacao` (H01) |
| RF07 | Calcular estatísticas da carteira (média, mediana, desvio padrão, quartis, correlação e qui-quadrado) e a curva ABC | Sistema (Python) | print 24 |
| RF08 | Apontar oportunidades de upsell por segmento e por cliente, com o motivo | Sistema (Python) | print 08, seção 4 (H03) |
| RF09 | Gerar insights em texto a partir dos números calculados | Sistema (Python) | print 08 |
| RF10 | Mostrar o dashboard com KPIs, gráficos e filtros por segmento, nível e período | Todos | prints 08, 09 e 24, `dashboard-chrome` |
| RF11 | Exportar os dados em CSV e o dashboard em PDF | Todos | `dashboard-chrome`, `clientes-chrome` |
| RF12 | Consultar a carteira com busca, filtros e ordenação; incluir, editar e excluir clientes conforme o papel | Todos (ações conforme o papel) | prints 14 a 16, `clientes-chrome`, `edicao-cliente-chrome` |
| RF13 | Guardar o histórico de importações com responsável, data e hora, arquivo e resultado | Consultor e administrador | print 11 |

### 3.2 Requisitos não funcionais

| # | Requisito | Como foi atendido |
|---|---|---|
| RNF01 | **Segurança:** só usuários aprovados acessam, e cada papel faz só as ações permitidas | Senhas com hash BCrypt, sessão com cookie `HttpOnly` e CSRF, papéis conferidos no servidor e senhas só em `.env` (testes de integração do back-end) |
| RNF02 | **Desempenho:** indicadores na tela em até 10 segundos (meta da Sprint 1) | Dashboard em cerca de 0,25 s (`h02-tempo-dashboard`, H02) |
| RNF03 | **Usabilidade e responsividade:** uso no computador e no celular, com mensagens claras | Testado em 1366 px e 390 px (prints 02, 03, 09, 10 e 25; `menu-lateral-chrome`); mensagens amigáveis para servidor fora do ar e sessão expirada (prints 05 e 06) |
| RNF04 | **Confiabilidade dos dados:** dados inválidos não chegam ao banco | Validação no Vue, no Spring e no Python; restrições `CHECK` e valores em `NUMERIC(15,2)` no banco |
| RNF05 | **Disponibilidade em nuvem:** sistema acessível pela internet | Vercel (front), Render (Java e Python) e Neon (PostgreSQL com SSL) |
| RNF06 | **Manutenibilidade:** mudanças revisadas e testadas antes de entrar | Branches com Pull Request, CI no GitHub Actions a cada PR e código do back-end em camadas |
| RNF07 | **Privacidade (LGPD):** nenhum dado real de cliente fora da empresa | Dados fictícios nos testes e regras em [CONFIDENCIALIDADE-E-LGPD.md](CONFIDENCIALIDADE-E-LGPD.md) |

## 4. Hipóteses e resultados

As hipóteses são as da entrega da Sprint 1 (28/08/2026).

### H01: o ETL em Python reduz as inconsistências de grafia

**Teste:** uma planilha com 100 registros e erros propositais, processada pela
rota `/testar` do Python, que não grava no banco. A planilha tinha:
- 15 grafias de segmento (`IND.`, `industria`, `INDÚSTRIA`, `COM`, `serv.`, `TI`…);
- 5 grafias de consultor (`ana souza`, `ANA SOUZA`, `carlos  lima`…);
- faturamento como número ou como texto (`R$ 1.234,56`);
- datas em `dd/mm/aaaa` e em `aaaa-mm-dd`.

**Resultado:**

| Medida | Valor |
|---|---|
| Registros recebidos | 100 |
| Registros padronizados e aceitos | 94 |
| Segmentos corrigidos | 100% das grafias que estão no dicionário (94 de 94), em 6 segmentos oficiais |
| Consultores unificados | 5 grafias viraram 3 nomes (`Ana Souza`, `Carlos Lima`, `Beatriz Reis`) |
| Registros descartados | 6, todos com o erro de digitação `INDISTIRA` |
| Tempo de processamento | cerca de 2,4 s para 100 linhas |

**Conclusão: confirmada, com uma ressalva.** Toda grafia prevista no
dicionário foi padronizada. Um erro de digitação que não está no dicionário
(`INDISTIRA`) não é adivinhado. O sistema descarta a linha e avisa o usuário na
tela antes de importar, para que ele corrija a planilha.

### H02: o dashboard reduz o tempo para ver o faturamento por segmento

**Meta da Sprint 1:** indicadores na tela em até 10 segundos.

**Resultado:** o processamento de 100 linhas leva cerca de 2,4 s no Python, e o
dashboard abre com gráficos e insights prontos em cerca de 0,25 s (média de 5 aberturas; a consulta `GET /api/dashboard` leva 0,07 s). No
Excel, a mesma resposta exige padronizar os segmentos à mão e montar uma
tabela dinâmica.

**Conclusão:** confirmada. A meta de 10 segundos é atendida com folga.

### H03: o cruzamento de dados revela oportunidades de upsell

**Resultado:** o sistema gera dois tipos de oportunidade:
- **Por segmento:** destaca o segmento que concentra muitos serviços e pouco
  faturamento (ex.: "Comércio tem 50% dos serviços contratados, mas só 19% do
  faturamento").
- **Por cliente:** lista quem fatura acima da mediana do segmento com poucos
  serviços (ex.: "Faturamento acima da mediana do segmento, com poucos
  serviços: 1 contra média de 1,5").

Com a planilha de aula do professor (32 clientes fictícios), o sistema apontou
7 clientes com oportunidade, cada um com o motivo. Ex.: "71% do segmento
Indústria tem Firewall; este cliente não tem".

**Conclusão:** confirmada com dados fictícios. A utilidade real depende de
testar com a carteira verdadeira da CTI.

## 5. O que cada disciplina entregou

| Disciplina | Entrega |
|---|---|
| **Frameworks Front-end** | Vue 3, Tailwind e Chart.js. Importação em etapas (validação no navegador, revisão, confirmação e aviso de espera com contador durante o envio). Dashboard com KPIs, 5 gráficos (rosca por segmento, linha das contratações por mês, barras por nível com a curva ABC, dispersão serviços × faturamento e histograma do faturamento), resumo do faturamento em 5 cards (menor, mediana, faixa do meio, maior e clientes fora do padrão), Top 5 serviços, insights em cards e upsell. Tela de clientes com busca, filtros, ordenação, selo de upsell, exportação CSV, inclusão, edição e exclusão. Tela de usuários com aprovação, papéis explicados, bloqueio e senha temporária, com confirmações no visual do sistema. Layout responsivo testado em 1366 px e 390 px. Chamadas à API com axios e mensagens de erro amigáveis. |
| **Desenvolvimento Back-end** | Spring Boot 4 e Java 21. API REST (`/api/uploads`, `/api/clientes` com CRUD, `/api/dashboard`, `/api/usuarios`), login por sessão com CSRF (mais seguro que o token no `localStorage`; ver [decisões do back-end](DECISOES-BACKEND.md#login-sessão-com-cookie-em-vez-de-token-jwt)), três papéis, bloqueio de acesso e troca de papel que valem na hora, senha temporária com troca obrigatória, revalidação das linhas e chamada ao Python por HTTP (no lugar do `ProcessBuilder`, porque o Python roda em outro servidor; ver [decisões do back-end](DECISOES-BACKEND.md)). Código em pacotes por camada (`controller`, `service`, `repository`, `exception`, `config`, `model`), três exceções customizadas tratadas num `@RestControllerAdvice`, e modelo orientado a objetos com encapsulamento (campos privados e regra no construtor), herança (`Entidade`; `Telemetria` → `TelemetriaSucesso` e `TelemetriaErro`) e polimorfismo (`resumo()` com `@Override`). |
| **Ciência de Dados** | pandas e SciPy. Padronização, média, mediana, desvio padrão, quartis e coeficiente de variação por segmento e nível, curva ABC, upsell e insights em texto. Testes estatísticos com valor-p: correlação de Pearson e Spearman entre faturamento e número de serviços (na carteira de 32 clientes, r = 0,785 e p < 0,001), e qui-quadrado de independência entre segmento e nível (p = 0,069: não dá para afirmar que o nível depende do segmento, e a amostra é pequena). As frases nunca são mais conclusivas que os dados: com p ≥ 0,05, dizem que não foi identificada relação significativa e que isso não prova que ela não exista. |
| **Computação em Nuvem** | Banco PostgreSQL no Neon (plano gratuito), conexão com SSL e credenciais em variáveis de ambiente. Front publicado na Vercel; Spring (em contêiner Docker) e Python publicados no Render. A Vercel repassa o `/api` para o Spring, o que mantém o login por cookie de sessão no mesmo domínio. CI/CD: a cada Pull Request, o GitHub Actions compila e testa o Java, faz o lint e o build do Vue e confere o Python; depois do merge na `main`, a Vercel e o Render publicam sozinhos. Passo a passo e problemas resolvidos em [DEPLOY.md](DEPLOY.md). |
| **Automação Industrial** | Comparação entre HTTP/REST e Modbus, planilha como coleta de dados e dashboard como monitoramento, em [AUTOMACAO-INDUSTRIAL.md](AUTOMACAO-INDUSTRIAL.md). Resumo na seção 6. |
| **Relações Humanas e Cidadania** | Divisão de tarefas por área, com prazos e responsáveis (papéis e sprints em [DIVISAO-DE-TAREFAS.md](DIVISAO-DE-TAREFAS.md)), trabalho em branches com Pull Request e registro de confidencialidade e LGPD em [CONFIDENCIALIDADE-E-LGPD.md](CONFIDENCIALIDADE-E-LGPD.md). |

## 6. Automação Industrial: o que se aplica e o que não se aplica

**Aplica-se:**
- **Integração de sistemas:** o Vue, o Spring e o Python trocam dados por
  HTTP/REST. É o mesmo princípio da comunicação entre um CLP e os sistemas de
  TI.
- **Coleta de dados:** a planilha cumpre o papel que, numa fábrica, seria dos
  sensores.
- **Dashboard como painel de monitoramento:** os gráficos se atualizam assim
  que a planilha é processada.

**Não se aplica:** sensores, atuadores, robôs industriais, CLP, PC industrial
e o envio de sinais ao CLP. O projeto trabalha com dados comerciais em
planilha, não com sinais físicos de uma planta industrial. Por isso, o grupo
não forçou uma implementação que não existe.

A comparação completa entre o protocolo do projeto (HTTP/REST) e o Modbus,
com a ponte que ligaria máquinas ao sistema, está em
[AUTOMACAO-INDUSTRIAL.md](AUTOMACAO-INDUSTRIAL.md).

## 7. Testes e evidências

| Teste | Resultado |
|---|---|
| Fluxo completo: login, upload, dashboard e logout, contra o banco real | Aprovado |
| Front no Chrome: servidor fora do ar, senha errada, login, gráficos, celular a 390 px e logout | 8 de 8 |
| Inclusão, edição e exclusão de cliente com recálculo do dashboard | 11 de 11 |
| H01: 100 registros com erros propositais (`analytics-python/teste_h01.py`) | 94 de 94 grafias previstas padronizadas |
| Planilha de aula do professor (`dados.xlsx`, 36 linhas com erros intencionais) | 25 linhas corrigidas sozinhas, os 4 erros intencionais recusados com o motivo, 32 clientes importados |
| Importação: histórico, prévia, aviso de tempo e tela final | 14 de 14 (02/12) |
| Back-end (`mvnw test`): 7 testes de unidade, que também rodam no CI a cada PR, e 4 de integração com a API e o banco, num esquema temporário | 11 de 11 (04/12) |
| CI no GitHub Actions: Java, Vue (lint e build) e Python | 3 de 3 jobs aprovados (01/12) |
| Usuários: bloquear, mudar papel, senha temporária e troca obrigatória | 28 de 28 (26/11, incluindo a troca real de senha, desfeita no fim); depois da tela nova de 01/12, 25 de 25 nas partes simuladas em três rodadas (02/12) |
| Front (`npm run lint` e `npm run build`) | Sem erros |
| Dashboard no site publicado, só leitura (`dashboard.mjs`) | 10 de 10 (01/12) |
| Menu lateral no computador, tablet e celular (`menu-lateral.mjs`) | 14 de 14 (01/12) |
| Importação com a resposta perdida pela nuvem, simulada (`importacao-resposta-perdida.mjs`) | 5 de 5 (01/12) |

Os prints e a saída dos testes estão em [`evidencias/entrega-final/`](../evidencias/entrega-final/).

## 8. Limitações e melhorias futuras

**Limitações dos dados:**
- Os testes usaram dados fictícios. Com a carteira real, os insights podem
  mudar.
- Com poucos clientes, as estatísticas têm pouco valor. Com 2 clientes, por
  exemplo, média e mediana sempre coincidem.
- Erros de digitação fora do dicionário (`INDISTIRA`) são descartados, não
  corrigidos.
- A planilha não tem histórico: cada envio substitui a carteira, então não
  há comparação entre períodos.

**Limitações do sistema:**
- Não há carteira por consultor. Todo usuário aprovado vê os clientes de
  todos os consultores. O papel limita as ações (só o administrador exclui,
  o gestor só consulta), mas não quais clientes cada um vê.

**Limitações dos insights** (encontradas pelo próprio grupo):
- As frases são montadas por regras fixas. Elas não escrevem análises novas,
  só descrevem os números calculados.
- **Corrigido em 27/11:** a correlação só é chamada de "fraca", "moderada" ou
  "forte" com valor-p < 0,05; acima disso, a frase diz "sem relação clara".
  A frase do consultor ficou neutra (não supõe o gênero pelo nome), os
  empates aparecem com todos os nomes e "VoIP" não vira mais "Voip".
- **Corrigido em 30/11:** com p ≥ 0,05, as frases da correlação e do
  qui-quadrado dizem "não foi identificada relação/associação
  estatisticamente significativa ao nível de 5%" e avisam que isso não prova
  que ela não exista. Não afirmam mais a ausência de relação. A Curva ABC
  passou a ser o primeiro insight, por ser o achado mais importante para a
  gestão comercial.

**Melhorias futuras realistas:**
1. Sugerir a correção de erros de digitação próximos de um segmento conhecido
   (ex.: `INDISTIRA` → "Você quis dizer Indústria?").
2. Guardar o histórico das carteiras e comparar períodos (crescimento por
   segmento e por consultor).
3. Importar direto do sistema de faturamento da CTI, sem depender da planilha.
4. Enviar a lista de oportunidades de upsell para cada consultor.
5. Ligar cada conta de login ao seu consultor, para que cada um veja só a
   própria carteira e apenas o gestor e o administrador vejam tudo.

## 9. Contribuição dos integrantes

| Integrante | Área | Principais contribuições |
|---|---|---|
| Simone Queiroz Batista | Scrum Master e líder do projeto; DevOps e QA | Organização do repositório e das sprints, revisão e integração dos Pull Requests, publicação na nuvem (deploy) e integração contínua (CI), telas de importação e cadastro no Vue, ajustes de experiência nas telas na reta final, testes de ponta a ponta, documentação e entrega final. |
| Ricardo Justino Jairi Silvestre | Back-end | API Spring Boot, autenticação e papéis, CRUD de clientes, integração JDBC com o banco e chamada ao ETL em Python. |
| Thyphanny Katherine Silva Franca | Front-end | Criação do projeto Vue, Home, dashboard e identidade visual. |
| Miguel Herculano Viana | Ciência de Dados | ETL em pandas, planilha de correção, linhas rejeitadas e testes do tratamento. |
| Ryan Vinicius da Silva | Banco e nuvem | Projeto PostgreSQL no Neon e configuração da conexão. |

**Nota sobre o histórico do Git:** os commits com os nomes "Daniel Morais" e
"giovanineves02" foram feitos por integrantes do grupo em computadores
compartilhados, onde o Git estava configurado com a conta de outra pessoa.
Essas pessoas não participaram do projeto.

O histórico completo está nos
[Pull Requests](https://github.com/simonequeiroz/cti-insights/pulls?q=is%3Apr) e nos
[commits](https://github.com/simonequeiroz/cti-insights/commits/main) do repositório.

## 10. Conclusão

O CTI Insights atende à demanda da CTI: a carteira, antes espalhada em
planilhas escritas de jeitos diferentes, passa a ser validada, padronizada e
guardada num banco PostgreSQL na nuvem, e o resultado aparece num dashboard
com indicadores, gráficos, insights em texto e oportunidades de upsell.

**Resultados alcançados:**
- **As três hipóteses da Sprint 1 foram confirmadas.** H01: 94 de 94 grafias
  previstas padronizadas. H02: indicadores em cerca de 0,25 s, contra a meta de
  10 s. H03: 7 clientes com oportunidade de upsell na planilha de aula, cada um
  com o motivo.
- **O sistema funciona integrado, de ponta a ponta:** planilha → Vue → Spring
  Boot → Python → PostgreSQL → dashboard, publicado na Vercel, no Render e no
  Neon.
- **Os requisitos da seção 3 foram atendidos e verificados** por testes
  automatizados (back-end, navegador e Python) e por prints das telas.
- **Para a empresa**, o gestor deixa de montar tabelas dinâmicas à mão: vê o
  faturamento por segmento, a concentração da carteira (curva ABC) e quais
  clientes abordar para vender mais serviços.

**Limitações:** os testes usaram dados fictícios, então a utilidade real dos
insights depende da carteira verdadeira da CTI. Cada planilha substitui a
anterior, sem comparação entre períodos, e não há carteira por consultor
(detalhes na seção 8).

**Próximos passos:** guardar o histórico das carteiras para comparar
períodos, ligar cada conta ao seu consultor e importar direto do sistema de
faturamento da CTI (lista completa na seção 8).
