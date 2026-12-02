# Back-end Java do CTI Insights

API REST em **Spring Boot** que fica entre o site (Vue) e o serviço de dados
(Python). O Vue envia JSON ao Spring, o Spring confere quem está pedindo e
valida os dados, o FastAPI processa a carteira e o Spring lê o resultado no
PostgreSQL.

**API publicada (Render):** https://cti-insights-api-e2e2.onrender.com ·
saúde em [`/api/health`](https://cti-insights-api-e2e2.onrender.com/api/health).
No site, o front chama a API pelo mesmo endereço da Vercel (`/api/...`), que
encaminha para o Render. As rotas estão na seção [Rotas](#rotas).

> O Render gratuito "dorme" após 15 minutos sem uso: a primeira chamada pode
> levar cerca de 1 minuto.

## Stack

| Item | Tecnologia | Uso |
|---|---|---|
| Linguagem | Java 21 | — |
| Framework | Spring Boot 4.1.1 | Configuração automática e servidor Tomcat embutido |
| Web | Spring Web MVC (`spring-boot-starter-webmvc`) | Controllers REST e JSON (Jackson) |
| Segurança | Spring Security | Sessão por cookie, CSRF, papéis e senha com **BCrypt** |
| Validação | Bean Validation (`spring-boot-starter-validation`) | `@NotBlank`, `@Size`... nos `record` de entrada |
| Banco | Spring JDBC (`JdbcClient`) + driver PostgreSQL | SQL escrito à mão, sem ORM |
| Chamada ao Python | `RestClient` (`spring-boot-starter-restclient`) | `POST /etl` com a chave `X-ETL-Key` |
| Build | Maven, pelo Maven Wrapper (`mvnw`) | Não precisa instalar o Maven |
| Deploy | Docker ([`Dockerfile`](Dockerfile)) no Render | — |

**Diferenças em relação ao roteiro sugerido pela disciplina** (Spring Boot 3.5,
JPA/Hibernate e JJWT):

| Roteiro | Neste projeto | Por quê |
|---|---|---|
| Spring Boot 3.5 | Spring Boot **4.1.1** | Versão adotada pelo projeto. Os recursos usados (Web MVC, Security, Validation, JDBC) são os mesmos nas duas versões |
| Spring Data JPA / Hibernate | **Spring JDBC** (`JdbcClient`) | Quem grava os dados analíticos é o Python. O Java faz poucas consultas, e com SQL explícito fica claro o que cada uma faz. As classes de `model/` são montadas a partir das linhas do banco |
| Token JWT (JJWT) | **Sessão com cookie + CSRF** | Front e API ficam na mesma origem (a Vercel encaminha `/api` ao Render). O cookie `HttpOnly` não pode ser lido por JavaScript, e o token CSRF impede que outro site faça pedidos em nome do usuário. Bloquear alguém vale na hora, porque o papel é conferido no banco a cada requisição |

## O que esta camada faz

| # | Responsabilidade | Como |
|---|---|---|
| 1 | **Autenticação e autorização** | Cadastro (conta nasce pendente), login, logout, troca de senha e senha temporária. Cada rota exige um papel (Consultor, Gestor ou Administrador), definido em `SecurityConfig` |
| 2 | **Validação no servidor** | `ValidadorImportacao` confere cada linha da planilha de novo: campos obrigatórios, tamanhos, nível A/B/C, faturamento, datas, códigos repetidos |
| 3 | **Chamada ao Python** | `ClienteEtl` envia as linhas válidas ao `POST /etl` do FastAPI e espera a resposta |
| 4 | **Leitura para as telas** | `CarteiraService` lê no banco o que o Python gravou (clientes, estatísticas e insights) e entrega ao Vue |

### Regra de ouro: o Java não grava os dados analíticos

O Spring grava **apenas duas tabelas**:

- `usuario`: contas, papéis, situação e senha (com hash BCrypt);
- `telemetria`: o **controle de cada envio**. Registra `ERRO_SCHEMA` quando
  a validação recusa a planilha, cria o registro com `PROCESSANDO` antes de
  chamar o Python e marca `ERRO_ETL` se o Python falhar. Quem marca
  `NORMALIZADO` é o Python, ao terminar de gravar.

Clientes, consultores, serviços, contratos, estatísticas e insights são
gravados **só pelo Python**. Isso vale também para a inclusão, edição e
exclusão de cliente pela tela: o Spring monta a nova versão da carteira e a
envia ao `POST /etl`, como se fosse uma planilha.

### Never trust the client

O front valida a planilha para o usuário ver os erros na hora, mas tudo o que
roda no navegador pode ser alterado, e qualquer pessoa pode chamar a API direto
(pelo Thunder Client, por exemplo). Por isso o Spring **nunca confia no que
chega**:

- revalida cada linha (`ValidadorImportacao` com Bean Validation) e recusa o
  envio com `400` se algo estiver errado;
- confere sessão e papel em **toda** requisição (filtro `IdentidadeDaSessao`
  em `SecurityConfig`), e não só no login;
- exige o token CSRF em toda escrita;
- só aceita origens explícitas no CORS (sem `*`).

## Arquitetura

### Pacotes

Pacote base: `br.com.datapulse.ctiinsights`. Cada camada só chama a de baixo.

| Pacote | Responsabilidade |
|---|---|
| `controller/` | Recebe as requisições HTTP e devolve JSON. Sem regra de negócio |
| `service/` | Regras de negócio: validação, contas, carteira e chamada ao Python |
| `repository/` | Acesso ao banco com `JdbcClient` (registro do envio em `telemetria`) |
| `model/` | Classes de domínio (`Cliente`, `Contrato`, `Telemetria`...), montadas a partir das linhas do banco |
| `exception/` | Erros do domínio e o tratamento centralizado (`ErrosApi`) |
| `config/` | Segurança, CORS e criação do primeiro administrador |

Os **DTOs** (formatos de entrada e saída do JSON) são `record` declarados
dentro do service que os usa, e não num pacote `dto/` separado (veja abaixo).

### Fluxo de um envio de planilha

```mermaid
sequenceDiagram
    participant V as Vue
    participant F as SecurityConfig<br/>(sessão + CSRF + papel)
    participant C as CarteiraController
    participant S as CarteiraService
    participant Val as ValidadorImportacao
    participant R as TelemetriaRepository
    participant E as ClienteEtl
    participant P as Python /etl
    participant DB as PostgreSQL (Neon)
    V->>F: POST /api/uploads (JSON com as linhas válidas)
    F->>C: sessão válida e papel Consultor ou Administrador
    C->>S: importar(pedido, usuário)
    S->>Val: revalida cada linha
    Val-->>S: linhas conferidas (se não: telemetria ERRO_SCHEMA e 400)
    S->>R: grava o envio em telemetria (PROCESSANDO)
    R->>DB: INSERT INTO telemetria
    S->>E: processar(id, linhas)
    E->>P: POST /etl + X-ETL-Key
    P->>DB: grava clientes, estatísticas e insights e marca NORMALIZADO
    P-->>E: {"ok": true}
    E-->>S: ok
    S-->>V: 201 com o envio (ou 502 e ERRO_ETL se o Python falhar)
```

### Decisões de projeto

| Decisão | Como está no código |
|---|---|
| **Injeção de dependência por construtor** | Todo service, controller e repository recebe as dependências no construtor (`CarteiraService(JdbcClient jdbc, ..., ClienteEtl etl)`). Não há `@Autowired` em campo: as dependências ficam `final` e a classe pode ser testada passando outras peças |
| **DTOs com `record`** | Entrada e saída são `record` imutáveis: `UsuarioService.Registration`, `Credentials`, `Account`; `ValidadorImportacao.Upload` e `Input` (com `@NotBlank` e `@Size`); `CarteiraService.Upload`, `Dashboard` e `Client`; `ClienteEtl.Request` e `Result` |
| **Tratamento centralizado de erros** | `ErrosApi` (`@RestControllerAdvice`) transforma qualquer erro em JSON `{"mensagem": "...", "codigo": "..."}` com o código HTTP certo. Os services só lançam `ErrosApi.Failure` (ou as filhas `ExcelInvalidoException`, `ColunaObrigatoriaException`, `ClienteDuplicadoException`) |
| **Senha com hash** | `BCryptPasswordEncoder`: a senha nunca é gravada em texto puro |
| **Sessão conferida a cada pedido** | O filtro `IdentidadeDaSessao` busca o papel no banco em toda requisição. Bloquear ou mudar o papel vale na hora |
| **Herança e polimorfismo no modelo** | `Entidade` é a classe-mãe com `id` e `resumo()`; `Telemetria` tem as filhas `TelemetriaSucesso` e `TelemetriaErro`, que sobrescrevem `resumo()` |

### Mapa de classes

| Classe | Pacote | O que faz |
|---|---|---|
| `CtiInsightsApplication` | raiz | Método `main`: liga o Spring |
| `SecurityConfig` | `config` | Regras de acesso por rota e papel, CORS, CSRF, BCrypt e o filtro `IdentidadeDaSessao` |
| `AdminBootstrap` | `config` | Cria o primeiro administrador a partir de `ADMIN_*` quando ainda não existe nenhum |
| `UsuarioController` | `controller` | `/health`, `/auth/*` (csrf, login, cadastro, senha, logout) e `/usuarios` |
| `CarteiraController` | `controller` | `/uploads`, `/clientes` e `/dashboard` |
| `UsuarioService` | `service` | Cadastro, login, aprovação, papéis, bloqueio, troca de senha e senha temporária. Grava a tabela `usuario` |
| `CarteiraService` | `service` | Importação, alterações na carteira e leitura de clientes, dashboard e histórico |
| `ValidadorImportacao` | `service` | Normaliza e valida cada linha (Bean Validation + regras próprias) |
| `ClienteEtl` | `service` | Chama o `POST /etl` do Python com `RestClient` e a chave `X-ETL-Key` |
| `TelemetriaRepository` | `repository` | Cria o registro do envio em `telemetria` |
| `Entidade`, `Cliente`, `Consultor`, `Contrato`, `Servico`, `Insight` | `model` | Domínio, montado a partir das consultas |
| `Telemetria`, `TelemetriaSucesso`, `TelemetriaErro` | `model` | Registro de cada envio (sucesso ou erro) |
| `ErrosApi` | `exception` | `@RestControllerAdvice`: erro vira JSON com o código HTTP certo |
| `ExcelInvalidoException`, `ColunaObrigatoriaException`, `ClienteDuplicadoException` | `exception` | Erros específicos da importação |

Para seguir o caminho dos dados linha a linha, veja o
[guia de estudo](GUIA-DE-ESTUDO.md).

## Executar localmente

1. Crie um banco PostgreSQL de desenvolvimento e aplique o [esquema inicial](../database/schema.sql) a partir da raiz do projeto.

   ```bash
   createdb cti_insights
   psql -v ON_ERROR_STOP=1 -d cti_insights -f database/schema.sql
   ```

2. Copie os arquivos `.env.example` para `.env` nas pastas [Java](.env.example) e [Python](../analytics-python/.env.example). Use o mesmo banco, esquema e `ETL_API_KEY` nos dois serviços. Para criar o primeiro administrador, configure `ADMIN_NAME`, `ADMIN_EMAIL` e `ADMIN_PASSWORD` no Java. Remova a senha de bootstrap da configuração após a criação da conta.
3. Na pasta `analytics-python`, instale as dependências e inicie o ETL.

   ```bash
   python -m pip install -r requirements.txt
   python -m uvicorn api:app --port 8000
   ```

4. Na pasta `backend-java`, execute `./mvnw spring-boot:run` ou `.\mvnw.cmd spring-boot:run` no Windows. Para HTTP local, configure `SESSION_COOKIE_SECURE=false`. Mantenha o padrão `true` sob HTTPS.
5. Configure o Vue com `VITE_USE_MOCK=false` e `VITE_API_URL=/api`. O proxy do Vite encaminha as chamadas ao Spring na porta 8080. Em ambiente compartilhado, Vue e API devem usar a mesma origem HTTPS, com o FastAPI em endereço privado. No Neon, use `sslmode=require`.

O Spring usa `DB_URL` no formato JDBC e as variáveis `DB_USER` e `DB_PASSWORD`. Para o ETL, use `ETL_URL` e, se necessário, ajuste `ETL_CONNECT_TIMEOUT` (padrão de 3 s) e `ETL_READ_TIMEOUT` (60 s). A configuração do Java também aceita variáveis de ambiente exportadas.

## Rotas

Todas as rotas abaixo usam o prefixo `/api`. Antes de uma escrita, obtenha o token em `GET /auth/csrf` e envie o cabeçalho informado em `headerName`. Preserve o cookie da sessão e obtenha um novo token depois do login.

| Rotas | Permissão e resultado |
|---|---|
| `GET /health`, `GET /auth/csrf` | Públicas. Saúde do processo e token CSRF. |
| `POST /auth/cadastro`, `POST /auth/login` | Públicas. Cadastro pendente ou login de conta aprovada. |
| `POST /auth/logout` | Autenticado. Encerra a sessão. |
| `GET /usuarios`, `PATCH /usuarios/{id}` | Administrador. Lista usuários, aprova, recusa, bloqueia, reativa e troca o papel. Vale na hora, mesmo para quem está logado, porque a sessão é conferida a cada requisição. |
| `POST /usuarios/{id}/senha-temporaria` | Administrador. Gera uma senha temporária (devolvida uma única vez). No próximo login, a resposta traz `trocarSenha: true`. |
| `POST /auth/senha` | Autenticado. Troca a própria senha: `{ senhaAtual, novaSenha }` → `204`. |
| `GET /uploads`, `POST /uploads` | Consultor ou administrador. Histórico e envio de carteira. |
| `GET /clientes`, `GET /clientes/{id}`, `GET /dashboard` | Autenticado. Dados do último envio normalizado. |
| `POST /clientes`, `PUT /clientes/{id}` | Consultor ou administrador. Inclusão e edição. |
| `DELETE /clientes/{id}` | Administrador. Exclusão na carteira atual. |

O upload grava `PROCESSANDO` antes da chamada ao FastAPI e aguarda o resultado. O envio normalizado retorna `201`. Falhas de validação do lote retornam `400`, e falhas do ETL retornam `502`. O FastAPI exige a chave compartilhada em `X-ETL-Key`.

Uma alteração manual gera uma nova revisão. Recarregue a lista de clientes depois de escrever, pois o ID pertence à revisão atual. Escritas concorrentes podem receber `409` e ser tentadas novamente após o processamento. Os exemplos JSON e os formatos estão no [contrato da API](../frontend-vue/API-CONTRATO.md).

## Testar

Rode `./mvnw test` ou `.\mvnw.cmd test`. Para incluir a suíte HTTP com ETL simulado, configure `TEST_DB_URL`, `TEST_DB_USER` e `TEST_DB_PASSWORD` para um PostgreSQL de teste. O usuário precisa poder criar esquemas. A suíte cria e remove um esquema isolado.

> **No Neon, use o endereço direto (sem `-pooler`) no `TEST_DB_URL`.** O pooler
> não mantém o esquema escolhido entre transações: os testes falham com
> `EmptyResultDataAccessException` e podem gravar dados de teste nas tabelas
> reais (`public`). Exemplo: `jdbc:postgresql://ep-xxxx.REGIAO.aws.neon.tech/neondb?sslmode=require`.
> A aplicação em si pode continuar usando o endereço com `-pooler`.

Na validação anterior do PR, também foram executados o fluxo real com Spring, FastAPI e PostgreSQL 17 e o fluxo do Vue em Chromium. Consulte o [guia de estudo](GUIA-DE-ESTUDO.md) para acompanhar o caminho dos dados e preparar a apresentação.
