# Limpa o histórico de importação antes da apresentação: apaga as tentativas
# "Com erro" e as importações antigas (versões anteriores da carteira),
# deixando só a carteira atual, a importação NORMALIZADO mais recente, que é
# a que o Dashboard usa (CarteiraService: MAX(id) com status NORMALIZADO).
#
# O que é apagado de cada importação antiga: os clientes daquela versão,
# os contratos e serviços desses clientes, os insights e as estatísticas.
# Nada da carteira atual é tocado. Usuários, consultores e serviços (o
# cadastro) também não.
#
# Segurança:
# - sem --apagar, só MOSTRA o que seria apagado (confira com a tela Importar);
# - com --apagar, exige --esperado N, o número de importações conferido;
# - nunca apaga a carteira atual nem importações mais novas que ela;
# - confere que a carteira atual continua com o mesmo número de clientes;
# - tudo numa transação: se algo falhar ou não bater, nada muda.
# Lê a conexão do analytics-python/.env sem imprimir a senha.
#
# Como rodar (na raiz do projeto):
#   python testes/ferramentas/limpar_historico_importacoes.py
#   python testes/ferramentas/limpar_historico_importacoes.py --apagar --esperado 20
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
parser.add_argument("--esperado", type=int, help="quantas importações você conferiu na lista (obrigatório com --apagar)")
args = parser.parse_args()
if args.apagar and args.esperado is None:
    sys.exit("Com --apagar, informe --esperado N (o número de importações que você conferiu). Nada foi alterado.")

py = ler_env(RAIZ / "analytics-python" / ".env")
with psycopg.connect(host=py["DB_HOST"], port=py.get("DB_PORT", "5432"), dbname=py["DB_NAME"],
                     user=py["DB_USER"], password=py["DB_PASSWORD"], sslmode="require") as conn:
    with conn.cursor() as cur:
        cur.execute("SELECT MAX(id) FROM telemetria WHERE status = 'NORMALIZADO'")
        atual = cur.fetchone()[0]
        if atual is None:
            sys.exit("Não há carteira importada. Nada a limpar.")

        def clientes_da(telemetria_id):
            cur.execute("SELECT count(*) FROM cliente WHERE telemetria_id = %s", (telemetria_id,))
            return cur.fetchone()[0]

        cur.execute("""
            SELECT t.id, t.data_hora AT TIME ZONE 'UTC' AT TIME ZONE 'America/Sao_Paulo', t.status,
                   t.tipo_operacao, t.nome_arquivo,
                   (SELECT count(*) FROM cliente c WHERE c.telemetria_id = t.id)
              FROM telemetria t
             WHERE t.id = %s""", (atual,))
        a = cur.fetchone()
        clientes_atual = a[5]
        print("Fica (carteira atual, usada pelo Dashboard):")
        print(f"  id {a[0]} | {a[1]:%d/%m/%Y %H:%M} | {a[2]} | {a[3]} | {a[4]} | {a[5]} clientes\n")

        cur.execute("""
            SELECT t.id, t.data_hora AT TIME ZONE 'UTC' AT TIME ZONE 'America/Sao_Paulo', t.status,
                   t.tipo_operacao, t.nome_arquivo,
                   (SELECT count(*) FROM cliente c WHERE c.telemetria_id = t.id)
              FROM telemetria t
             WHERE t.id < %s
             ORDER BY t.id""", (atual,))
        antigas = cur.fetchall()
        alvo = [linha[0] for linha in antigas]

        print(f"Seriam apagadas: {len(antigas)} importações")
        for id_, quando, status, tipo, arquivo, clientes in antigas:
            print(f"  id {id_} | {quando:%d/%m/%Y %H:%M} | {status} | {tipo} | {arquivo} | {clientes} clientes")

        cur.execute("""
            SELECT (SELECT count(*) FROM telemetria WHERE id > %s)""", (atual,))
        mais_novas = cur.fetchone()[0]
        if mais_novas:
            print(f"\n{mais_novas} registro(s) mais novo(s) que a carteira atual (ex.: em processamento) ficam de fora.")

        if not args.apagar:
            print(f"\nSó conferência. Para apagar estas {len(alvo)}, rode de novo com --apagar --esperado {len(alvo)}.")
            sys.exit(0)
        if len(alvo) != args.esperado:
            sys.exit(f"Você conferiu {args.esperado}, mas agora há {len(alvo)} para apagar. Nada foi alterado.")
        if atual in alvo:
            sys.exit("A carteira atual apareceu na lista. Nada foi alterado.")

        # Ordem das chaves estrangeiras (schema.sql): serviços do contrato,
        # contrato, insight, cliente, estatística e, por fim, a importação
        cur.execute("""
            DELETE FROM contrato_servico WHERE contrato_id IN (
              SELECT ct.id FROM contrato ct JOIN cliente c ON c.id = ct.cliente_id
               WHERE c.telemetria_id = ANY(%s))""", (alvo,))
        cur.execute("""
            DELETE FROM contrato WHERE cliente_id IN (
              SELECT id FROM cliente WHERE telemetria_id = ANY(%s))""", (alvo,))
        cur.execute("""
            DELETE FROM insight WHERE telemetria_id = ANY(%s)
               OR cliente_id IN (SELECT id FROM cliente WHERE telemetria_id = ANY(%s))""", (alvo, alvo))
        cur.execute("DELETE FROM cliente WHERE telemetria_id = ANY(%s)", (alvo,))
        cur.execute("DELETE FROM estatistica WHERE telemetria_id = ANY(%s)", (alvo,))
        cur.execute("DELETE FROM telemetria WHERE id = ANY(%s)", (alvo,))
        apagadas = cur.rowcount

        if apagadas != args.esperado or clientes_da(atual) != clientes_atual:
            conn.rollback()
            sys.exit("O resultado não bateu com o conferido. Desfeito; nada foi alterado.")
        print(f"\nApagadas {apagadas} importações antigas. A carteira atual continua com {clientes_atual} clientes.")
