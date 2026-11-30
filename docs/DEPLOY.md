# Deploy do CTI Insights

Como o sistema foi publicado: **front na Vercel**, **Java e Python no Render**
e **banco no Neon**. Segue o guia de deploy da disciplina (Render + Vercel),
com os ajustes que o nosso projeto exige (tabela no fim).

| Peça | Endereço publicado (29/11/2026) |
|---|---|
| Site (Vercel) | https://cti-insights-gamma.vercel.app |
| Java (Render) | https://cti-insights-api-e2e2.onrender.com/api/health |
| Python (Render) | https://cti-insights-python.onrender.com/saude |
| Banco | Neon, projeto `cti-insights` (São Paulo) |

```
Navegador ──► Vercel (Vue)
                 │  /api/...  (a Vercel repassa para o Java)
                 ▼
              Render: Java (Spring Boot) ──► Render: Python (ETL) ──► Neon
                 └─────────────────────────────────────────────────► Neon
```

**Por que a Vercel repassa o `/api`:** o login usa cookie de sessão. Se o
site chamasse o Java direto em outro domínio (`onrender.com`), o navegador
bloquearia o cookie e o login não funcionaria. Com o repasse, o navegador só
conversa com a Vercel.

**Nenhuma senha vai para o GitHub.** Os valores dos `.env` são digitados nas
telas de variáveis de cada serviço.

## Ordem

1. Python no Render → testar `/saude`
2. Java no Render → testar `/api/health`
3. Conferir o endereço do Java no `frontend-vue/vercel.json`
4. Front na Vercel
5. Colocar o endereço da Vercel no CORS do Java
6. Testar tudo

## 1. Python no Render

[dashboard.render.com](https://dashboard.render.com) → **+ New** → **Web Service** → repositório `cti-insights`.

| Campo | Valor |
|---|---|
| Name | `cti-insights-python` |
| Language · Branch | Python 3 · `main` |
| Region | Virginia (US East), a mesma para os dois serviços |
| Root Directory | `analytics-python` |
| Build Command | `pip install -r requirements.txt` |
| Start Command | `uvicorn api:app --host 0.0.0.0 --port $PORT` |
| Instance Type | Free |

**Variáveis de ambiente** (Neon → projeto `cti-insights` → **Connect**):

| Variável | Valor |
|---|---|
| `DB_HOST` | o endereço depois do `@` (termina em `.neon.tech`) |
| `DB_PORT` | `5432` |
| `DB_NAME` | `neondb` |
| `DB_USER` | o usuário antes dos `:` |
| `DB_PASSWORD` | Connect → Show password |
| `DB_SSLMODE` | `require` |
| `ETL_API_KEY` | uma chave nova de 40 caracteres (comando abaixo); a mesma vai no Java |
| `PYTHON_VERSION` | `3.12.7` |

Para gerar a chave sem que ela apareça na tela (PowerShell; ela vai para o
Ctrl + V):

```powershell
$b = New-Object byte[] 20; [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b); -join ($b | % { $_.ToString('x2') }) | Set-Clipboard
```

**Teste:** `https://cti-insights-python.onrender.com/saude` → `{"status":"ok"}`.
Anote o endereço exato que o Render mostrar no topo da página do serviço.

> O `/saude` só mostra que o Python ligou: ele **não** usa o banco nem a
> chave. Senha do banco ou `ETL_API_KEY` errada só aparecem na importação
> (passo 6, teste 5), no log do Python.

## 2. Java no Render

**+ New** → **Web Service** → mesmo repositório.

| Campo | Valor |
|---|---|
| Name | `cti-insights-api` |
| Language · Branch | **Docker** · `main` |
| Region | a mesma do Python |
| Root Directory | `backend-java` |
| Dockerfile Path | deixe o padrão (`./Dockerfile`) |
| Instance Type | Free |

**Variáveis de ambiente:**

| Variável | Valor |
|---|---|
| `DB_URL` | `jdbc:postgresql://HOST/neondb?sslmode=require` (HOST com `-pooler`, igual ao `backend-java/.env`) |
| `DB_USER` · `DB_PASSWORD` | os mesmos do Python (precisam ser **idênticos** nos dois serviços) |
| `ETL_URL` | endereço do Python, **sem `/etl` e sem `/` no fim**. Ex.: `https://cti-insights-python.onrender.com` |
| `ETL_API_KEY` | a **mesma** do Python |
| `ETL_READ_TIMEOUT` | `120s` (o Python pode estar acordando) |
| `ADMIN_NAME` · `ADMIN_EMAIL` · `ADMIN_PASSWORD` | **opcionais**: só criam o administrador se o banco ainda não tiver um. No Neon do projeto ele já existe; deixe de fora |
| `CORS_ALLOWED_ORIGINS` | deixe para o passo 5 |

O primeiro deploy leva de 5 a 8 minutos.

**Teste:** `https://cti-insights-api-e2e2.onrender.com/api/health` → `{"status":"ok"}`.

## 3. Conferir o `vercel.json`

O arquivo `frontend-vue/vercel.json` repassa `/api` para
`https://cti-insights-api-e2e2.onrender.com`, o endereço que o Render deu ao
Java (ele acrescentou `-e2e2` porque o nome `cti-insights-api` já existia).
Se o serviço for recriado com outro endereço, troque no arquivo, faça commit
e push **antes** do passo 4.

## 4. Front na Vercel

[vercel.com](https://vercel.com) → entrar com o GitHub → **Add New** → **Project** → importar `cti-insights`.

| Campo | Valor |
|---|---|
| Project Name | `cti-insights` |
| Framework Preset | Vite |
| Root Directory | `frontend-vue` |
| Build · Output | `npm run build` · `dist` (já vem) |

**Variáveis de ambiente:**

| Variável | Valor |
|---|---|
| `VITE_USE_MOCK` | `false` (sem isso o site abre em modo demonstração) |
| `VITE_API_URL` | `/api` |

**Deploy** → anote o endereço `https://….vercel.app`.

## 5. CORS no Java

Render → `cti-insights-api` → **Environment** → adicionar:

```
CORS_ALLOWED_ORIGINS=https://SEU-SITE.vercel.app
```

Sem `/` no fim. Para aceitar também o ambiente local, separe por vírgula:
`https://SEU-SITE.vercel.app,http://localhost:5173`. Salvar reinicia o Java.

## 6. Testar, nesta ordem

| # | Abrir | Esperado |
|---|---|---|
| 1 | `…python…onrender.com/saude` | `{"status":"ok"}` |
| 2 | `…api…onrender.com/api/health` | `{"status":"ok"}` |
| 3 | site na Vercel | tela inicial |
| 4 | login com o administrador | entra, sem erro no F12 → Console |
| 5 | Importar → `dados.xlsx` → ir **até a tela verde** | "32 clientes importados" e uma linha nova no Histórico da carteira |
| 6 | Dashboard → F5 | continua na tela, com gráficos e insights |

O teste 5 é o único que passa por todas as peças (site → Java → Python →
banco). Se ele não deixar uma linha nova no histórico, a importação não
chegou ao servidor.

## Problemas que encontramos (e como resolvemos)

| Sintoma | Onde estava a pista | Causa | Correção |
|---|---|---|---|
| Java: `Port scan timeout reached` | Log do Java | No plano gratuito (0,1 de processador) o Spring não ligava a tempo | `Dockerfile` com CDS e compilador C1: liga cerca de 2× mais rápido |
| Java: `HTTP ERROR 502` e, no log, `Driver ... claims to not accept jdbcUrl` | Log do Java | `DB_URL` só com o endereço do servidor | Completar: `jdbc:postgresql://HOST-pooler.../neondb?sslmode=require` |
| Vercel repassaria para um Java inexistente | Endereço no topo do serviço no Render | O Render deu `cti-insights-api-e2e2` (o nome já existia) | `vercel.json` com o endereço real |
| Importação: "Não foi possível concluir o ETL" | Log do **Python**: `POST /etl ... 401 Unauthorized` | `ETL_API_KEY` diferente no Java e no Python | Copiar a chave do Java para o Python |
| O mesmo aviso, com outra causa | Log do **Python**: `password authentication failed for user` | `DB_PASSWORD` errada no Python | Copiar `DB_USER` e `DB_PASSWORD` do Java para o Python |

Dicas:
- O Java não registra o motivo das falhas do ETL: procure no log do Python.
- No log do Python, as linhas `Network is unreachable` com endereços IPv6
  (`2600:...`) são normais no Render. O motivo real está na linha com o
  endereço IPv4 (só números e pontos). Use a busca do log (ex.: `password`).
- Para trocar só uma variável, use **Save and deploy** (religa com a imagem
  pronta, 2 a 5 min). **Save, rebuild, and deploy** monta tudo de novo (~30 min).

## Diferenças em relação ao guia da disciplina

| No guia | No CTI Insights | Por quê |
|---|---|---|
| `frontend/`, `backend/` | `frontend-vue/`, `backend-java/` | nomes das pastas do projeto |
| `VITE_API_URL` = endereço do Java | `VITE_API_URL=/api` + repasse no `vercel.json` | login por cookie de sessão, não por token |
| — | `VITE_USE_MOCK=false` | o front tem modo demonstração |
| `ETL_URL` = Python + `/etl` | `ETL_URL` = só o endereço do Python | o Java já acrescenta `/etl` |
| `ETL_KEY` | `ETL_API_KEY` | nome usado no código |
| `CORS_ORIGINS` | `CORS_ALLOWED_ORIGINS` | nome usado no código |
| `JWT_SECRET` | não existe | login por sessão (ver `docs/RELATORIO-FINAL.md`) |

## Cuidados

- **Serviço dormindo:** no plano gratuito, Java e Python dormem após 15 min
  sem uso e levam cerca de 1 minuto para acordar. Antes de apresentar, abra
  os dois testes (`/saude` e `/api/health`) e faça login uns 5 minutos antes.
- **Mesmo banco do ambiente local:** importar uma planilha no site publicado
  troca a carteira que aparece na máquina de todos, e vice-versa.
- **Não troque a senha do banco no Neon:** isso derruba o deploy e os `.env`
  de toda a equipe ao mesmo tempo.
- O `Dockerfile` limita a memória do Java para caber nos 512 MB do plano
  gratuito, e o `application.properties` lê a porta da variável `PORT`.
