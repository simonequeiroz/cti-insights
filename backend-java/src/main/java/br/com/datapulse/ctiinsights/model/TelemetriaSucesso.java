package br.com.datapulse.ctiinsights.model;

import java.time.Instant;

// Execução concluída: o ETL gravou a carteira (status NORMALIZADO)
public final class TelemetriaSucesso extends Telemetria {
    public TelemetriaSucesso(long id, String tipoOperacao, String nomeArquivo, Instant dataHora, String status,
                             Integer linhasLidas, String mensagem, String enviadoPor, Integer linhasImportadas) {
        super(id, tipoOperacao, nomeArquivo, dataHora, status, linhasLidas, mensagem, enviadoPor, linhasImportadas);
    }

    // Reaproveita o resumo da classe mãe e acrescenta o resultado
    @Override public String resumo() {
        int importados = getLinhasImportadas() == null ? 0 : getLinhasImportadas();
        return super.resumo() + " — " + importados + " cliente(s) importado(s)";
    }
}
