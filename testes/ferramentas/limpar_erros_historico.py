# Apaga do histórico as tentativas de importação "Com erro" (ERRO_SCHEMA e
# ERRO_ETL) que não têm nenhum dado ligado (clientes, insights ou
# estatísticas). A carteira atual e as importações certas não mudam.
#
# Segurança:
# - sem --apagar, só MOSTRA o que seria apagado (confira com a tela Importar);
# - com --apagar, exige --esperado N, o número que você conferiu na lista;
# - não apaga tentativa que tenha cliente, insight ou estatística ligada;
# - tudo numa transação: se algo falhar, nada muda.
# Lê a conexão do analytics-python/.env sem imprimir a senha.
#
# Como rodar (na raiz do projeto, com o venv do analytics-python):
#   analytics-python\.venv\Scripts\python testes/ferramentas/limpar_erros_historico.py
#   analytics-python\.venv\Scripts\python testes/ferramentas/limpar_erros_historico.py --apagar --esperado 10
import argparse
import sys
from pathlib import Path

import psycopg

RAIZ = Path(__file__).resolve().parents[2]


def ler_env(caminho):
    valores = {}
    for linha in caminho.read_text(encoding="utf-8").splitlines():
        if "=" in linha and not linha.lstrip().startswith("#"):
            chave, valor = linha.split("=", 1)
            valores[chave.strip()] = valor.strip()
    return valores


parser = argparse.ArgumentParser()
parser.add_argument("--apagar", action="store_true", help="apaga de verdade (sem isso, só mostra)")
parser.add_argument("--esperado", type=int, help="quantas tentativas você conferiu na lista (obrigatório com --apagar)")
args = parser.parse_args()
if args.apagar and args.esperado is None:
    sys.exit("Com --apagar, informe --esperado N (o número de tentativas que você conferiu). Nada foi alterado.")

py = ler_env(RAIZ / "analytics-python" / ".env")
with psycopg.connect(host=py["DB_HOST"], port=py.get("DB_PORT", "5432"), dbname=py["DB_NAME"],
                     user=py["DB_USER"], password=py["DB_PASSWORD"], sslmode="require") as conn:
    with conn.cursor() as cur:
        cur.execute("""
            SELECT t.id, t.data_hora AT TIME ZONE 'UTC' AT TIME ZONE 'America/Sao_Paulo', t.status, t.nome_arquivo,
                   (SELECT count(*) FROM cliente c WHERE c.telemetria_id = t.id)
                 + (SELECT count(*) FROM insight i WHERE i.telemetria_id = t.id)
                 + (SELECT count(*) FROM estatistica e WHERE e.telemetria_id = t.id)
              FROM telemetria t
             WHERE t.status IN ('ERRO_SCHEMA', 'ERRO_ETL')
             ORDER BY t.id""")
        erros = cur.fetchall()

        print(f"Tentativas com erro no histórico: {len(erros)}")
        for id_, quando, status, arquivo, ligados in erros:
            print(f"  id {id_} | {quando:%d/%m/%Y %H:%M} | {status} | {arquivo} | registros ligados: {ligados}")

        apagaveis = [linha[0] for linha in erros if not linha[4]]
        if len(apagaveis) != len(erros):
            print(f"{len(erros) - len(apagaveis)} tentativa(s) têm dados ligados e ficam de fora.")
        if not args.apagar:
            print(f"\nSó conferência. Para apagar estas {len(apagaveis)}, rode de novo com --apagar --esperado {len(apagaveis)}.")
            sys.exit(0)
        if len(apagaveis) != args.esperado:
            sys.exit(f"Você conferiu {args.esperado}, mas agora há {len(apagaveis)} para apagar. Nada foi alterado.")

        cur.execute("DELETE FROM telemetria WHERE id = ANY(%s)", (apagaveis,))
        if cur.rowcount != args.esperado:
            conn.rollback()
            sys.exit(f"O banco apagaria {cur.rowcount} linhas, e não {args.esperado}. Desfeito; nada foi alterado.")
        print(f"\nApagadas {cur.rowcount} tentativas com erro.")
